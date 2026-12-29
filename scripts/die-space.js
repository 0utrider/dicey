import { axeheadGeometry } from "./axehead-mesh.js";

/**
 * Shared by our own Dice So Nice materials: what a shader needs to look inside a die.
 *
 * Everything is in the die's own space, scaled so the die fits a ball of radius 1. The flat faces of the die
 * are read once from its model and handed over as planes, so a ray leaves the die where its real back face
 * is: thin tips are thin, and the back faces show as facets.
 */

const MAX_PLANES = 30;

/**
 * The flat faces of a geometry as [x, y, z, distance] in units of `size`. Rounded edges and corners are left out:
 * faces smaller than `least` of the largest. `rim` on the list is how far the flat part of a face stops short of the
 * planes next to it: next to nothing on sharp dice, more on rounded ones.
 */
export function facePlanes(geometry, size, least = 0.3) {
  const at = geometry.getAttribute("position");
  const index = geometry.getIndex();
  const count = index ? index.count : at.count;
  const point = (i) => {
    const k = index ? index.getX(i) : i;
    return [at.getX(k), at.getY(k), at.getZ(k)];
  };
  const groups = [];
  const flats = [];
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = [point(i), point(i + 1), point(i + 2)];
    const u = b.map((v, k) => v - a[k]);
    const w = c.map((v, k) => v - a[k]);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const area = Math.hypot(...n);
    if (area < 1e-9) continue;
    const unit = n.map((v) => v / area);
    flats.push({ unit, area, points: [a, b, c] });
    const far = Math.max(...[a, b, c].map((p) => p[0] * unit[0] + p[1] * unit[1] + p[2] * unit[2]));
    const group = groups.find((g) => g.unit[0] * unit[0] + g.unit[1] * unit[1] + g.unit[2] * unit[2] > 0.996);
    if (!group) groups.push({ unit, area, far, best: area });
    else {
      group.area += area;
      group.far = Math.max(group.far, far);
      if (area > group.best) [group.unit, group.best] = [unit, area];
    }
  }
  const largest = Math.max(0, ...groups.map((g) => g.area));
  const planes = groups
    .filter((g) => g.area > largest * least)
    .sort((a, b) => b.area - a.area)
    .slice(0, MAX_PLANES)
    .map((g) => [...g.unit, g.far / size]);
  const along = (p, v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2];
  let rim = 9;
  for (const { unit, area, points } of flats) {
    const own = planes.find((p) => along(p, unit) > 0.99995);
    if (!own || area < largest * 0.02) continue;
    for (const point of points) for (const p of planes) if (p !== own && along(p, unit) < 0.99) rim = Math.min(rim, p[3] - along(p, point) / size);
  }
  planes.rim = Math.min(Math.max(rim, 0), 0.25);
  return planes;
}

/** Hands planes to a material. Without them (an unknown shape) the shader takes the die for a ball. */
function setPlanes(material, planes) {
  const uniforms = (material.userData.uniforms ??= {});
  const flat = new Float32Array(MAX_PLANES * 4);
  if (planes.length < 4) planes = [];
  planes.forEach((p, i) => flat.set(p, i * 4));
  uniforms.diceyPlanes = { value: flat };
  uniforms.diceyPlaneCount = { value: planes.length };
  uniforms.diceyRim = { value: planes.rim ?? 0 };
}

/** The planes of one of our own models. Its small faces count too (the cut tips of a d4), and it has no die size of its own. */
export function modelPlanes(material, geometry) {
  if (!geometry) return setPlanes(material, []);
  geometry.computeBoundingSphere();
  const size = geometry.boundingSphere.radius;
  setPlanes(material, facePlanes(geometry, size, 0.05));
  material.userData.uniforms.dsnDieSize = { value: size };
}

/** The planes of a die Dice So Nice draws itself, ours without a model included: `appearance.mesh` names the drawn mesh where it is known. */
export function givePlanes(type, material, appearance) {
  let planes = [];
  try {
    const factory = game.dice3d.DiceFactory;
    const shape = factory.resolvePreset(type, appearance).shape;
    // sharp and rounded dice are models of their own: with the wrong one, what is inside gets cut off at the edges
    const keys = Object.keys(factory.geometries).filter((k) => k.startsWith(shape) && !/^\d/.test(k.slice(shape.length)));
    const mesh = factory.resolveMesh?.(shape, appearance)?.name;
    const key = keys.find((k) => mesh && k.startsWith(shape + mesh)) ?? keys[0];
    const geometry = axeheadGeometry(appearance?.mesh) ?? factory.geometries[key];
    geometry.computeBoundingSphere();
    planes = facePlanes(geometry, geometry.boundingSphere.radius);
  } catch (err) {
    console.debug("dicey | no planes for", type, err);
  }
  setPlanes(material, planes);
}

const VERTEX_HEAD = /* glsl */ `
varying vec3 vDiceyPos;
varying vec3 vDiceyCam;
varying vec3 vDiceyNormal;
varying mat3 vDiceyToView;
`;

const VERTEX_BODY = /* glsl */ `
	vDiceyPos = position / diceSize();
	vDiceyCam = ( inverse( modelMatrix ) * vec4( cameraPosition, 1.0 ) ).xyz / diceSize();
	vDiceyNormal = objectNormal;
	vDiceyToView = normalMatrix;
`;

const FRAGMENT_HEAD = /* glsl */ `
uniform float diceyTime;
uniform vec4 diceyPlanes[ ${MAX_PLANES} ];
uniform int diceyPlaneCount;
uniform float diceyRim;
varying vec3 vDiceyPos;
varying vec3 vDiceyCam;
varying vec3 vDiceyNormal;
varying mat3 vDiceyToView;

vec3 diceyHash3( vec3 p ) {
	uvec3 q = uvec3( ivec3( floor( p + 0.5 ) ) + 4096 );
	q = q * 1664525u + 1013904223u;
	q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
	q ^= q >> 16u;
	q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
	return vec3( q >> 8u ) / 16777216.0;
}
// where a ray from inside leaves the die: xyz the face it leaves through, w how far away that is
vec4 diceyExit( vec3 from, vec3 ray ) {
	if ( diceyPlaneCount == 0 ) {
		float b = dot( from, ray );
		float t = - b + sqrt( max( b * b - dot( from, from ) + 0.81, 0.0 ) );
		return vec4( normalize( from + ray * t ), t );
	}
	vec4 best = vec4( ray, 4.0 );
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float toward = dot( diceyPlanes[ i ].xyz, ray );
		if ( toward > 1e-4 ) {
			float t = max( ( diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, from ) ) / toward, 0.0 );
			if ( t < best.w ) best = vec4( diceyPlanes[ i ].xyz, t );
		}
	}
	return best;
}
// how deep a point lies under the nearest face
float diceyDepth( vec3 p ) {
	if ( diceyPlaneCount == 0 ) return 0.9 - length( p );
	float depth = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) depth = min( depth, diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, p ) );
	return depth;
}
// how much of the ring round a number is here, from lo (outside) to hi. Dice So Nice adds the width of the outline
// to its mask, on a d4 so much that bare face reads as ring: the ring starts above what bare face reads
float diceyRing( float edge, float lo, float hi ) {
	float up = max( diceLabelOutline() - diceLabel() - 0.94 - lo, 0.0 );
	return smoothstep( lo + up, hi + up, edge );
}
// the light of the room in a direction, as the viewer sees it: bright up and to the left
float diceyRoom( vec3 dir ) {
	vec3 v = normalize( vDiceyToView * dir );
	return 0.5 + 0.5 * dot( v, vec3( -0.48, 0.64, 0.6 ) );
}
`;

/**
 * Adds the shared code and `head` before main, and `body` just before the die is lit. On a model Dice So Nice does
 * not know where the numbers are: `labels` names the uniform with our own mask of them.
 */
export function shadeInside(shader, { head, body }, { labels = null } = {}) {
  const place = "#include <lights_physical_fragment>";
  if (!shader.fragmentShader.includes(place)) return;
  shader.uniforms.diceyTime = game.dice3d.uniforms.time;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`)
    .replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX_BODY}`);
  const mask = labels ? `uniform sampler2D ${labels};\nfloat diceyLabelOutline() { return texture2D( ${labels}, vMapUv ).r * 2.0 - 1.0; }` : "";
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <clipping_planes_pars_fragment>", `#include <clipping_planes_pars_fragment>\n${FRAGMENT_HEAD}\n${mask}\n${head}`)
    .replace(place, `${labels ? body.replaceAll("diceLabelOutline()", "diceyLabelOutline()") : body}\n${place}`);
}

/** Shader parts with their settings written in as constants: `values` by setting id, `parts.uniforms` names the uniform of each. */
export function withFixed(parts, values) {
  const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  let { head } = parts;
  for (const [id, name] of Object.entries(parts.uniforms)) {
    const value = String(values[id]).startsWith("#") ? linear(values[id]) : [Number(values[id])];
    head = head.replace(new RegExp(`uniform (\\w+) ${name};`), (all, type) => `const ${type} ${name} = ${type}( ${value.map((v) => v.toFixed(4)).join(", ")} );`);
  }
  return { ...parts, head };
}

/** Makes one of our Dice So Nice materials look inside the die. */
export function lookInside(material, parts) {
  material.registerProcessMaterialCallback(givePlanes);
  material.registerBeforeShaderCompileCallback((shader) => shadeInside(shader, parts));
  return material;
}
