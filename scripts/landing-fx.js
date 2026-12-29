import { DATA_ID, PACKAGE_ID } from "./constants.js";

/**
 * Landing effects of our own: what the table round a die does once the die has come to rest. A pack entry asks for one
 * with `landing`: a key of LANDINGS. Dicer's rules only play Dicer's effects, so ours hang on the Dice So Nice material
 * Dicer draws the set with, and answer for the dice that carry the set's own surface.
 *
 * They lie flat on the table under the die and never cover its number. Darkness does most of the work, so they show on
 * pale maps, and a thin violet carries them on dark ones. The map itself cannot be bent: the dice are drawn over it.
 */

const FAR = 2.9; // half the width of the drawn square, in die radii
const LANDINGS = {
  undertow: { seconds: 2.2, body: "voidUndertow" },
};

const VERTEX = /* glsl */ `
varying vec2 vTable;
#include <common>
#include <logdepthbuf_pars_vertex>
void main() {
	vTable = vec2( position.x, -position.z );
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
	#include <logdepthbuf_vertex>
}
`;

// p: place on the table in die radii, the die in the middle. t: 0 to 1. Colours are display colours, premultiplied.
const FRAGMENT = /* glsl */ `
uniform float uT;
uniform float uSeed;
varying vec2 vTable;
#include <common>
#include <logdepthbuf_pars_fragment>

const vec3 VOID_VIOLET = vec3( 0.427, 0.122, 1.0 );
const vec3 VOID_PALE = vec3( 0.66, 0.55, 0.95 );

float voidHash( vec3 p ) {
	uvec3 q = uvec3( ivec3( floor( p + 0.5 ) ) + 4096 ) * 1664525u + 1013904223u;
	q.x += q.y * q.z; q.y += q.z * q.x; q.z += q.x * q.y;
	q ^= q >> 16u;
	q.x += q.y * q.z; q.y += q.z * q.x;
	return float( ( q.x ^ q.y ) >> 8u ) / 16777216.0;
}
float voidNoise( vec3 p ) {
	vec3 i = floor( p ), f = p - i;
	f = f * f * ( 3.0 - 2.0 * f );
	float n = 0.0;
	for ( int k = 0; k < 8; k ++ ) {
		vec3 c = vec3( k & 1, ( k >> 1 ) & 1, k >> 2 ), w = mix( 1.0 - f, f, c );
		n += w.x * w.y * w.z * voidHash( i + c );
	}
	return n;
}
float voidCloud( vec3 p ) { return 0.6 * voidNoise( p ) + 0.27 * voidNoise( p * 2.1 + 7.0 ) + 0.13 * voidNoise( p * 4.3 + 3.0 ); }
// a pattern in these coordinates runs inward along a spiral, without a seam
vec3 voidFlow( vec2 p, float twist, float go, float around, float along ) {
	float l = log( max( length( p ), 0.2 ) ), a = atan( p.y, p.x ) + twist * l;
	return vec3( cos( a ) * around, sin( a ) * around, ( l + go ) * along );
}
vec4 voidOver( vec4 top, vec4 under ) { return top + under * ( 1.0 - top.a ); }
vec4 voidLight( vec3 c, float a ) { a = clamp( a, 0.0, 1.0 ); return vec4( c * a, a * 0.85 ); }
vec4 voidDark( float a ) { a = clamp( a, 0.0, 1.0 ); return vec4( vec3( 0.012, 0.004, 0.03 ) * a, a ); }

// thin streaks of shadow drain in along a spiral, faster and faster, until the last of it slips under the die
vec4 voidUndertow( vec2 p, float t, float seed ) {
	float r = length( p ), reach = mix( 2.7, 0.72, pow( t, 2.4 ) ), go = t + 0.9 * t * t * t;
	float m = smoothstep( 0.0, 0.2, t ) * smoothstep( 1.0, 0.92, t ) * ( 1.0 - smoothstep( reach * 0.35, reach, r ) );
	if ( m < 0.002 ) return vec4( 0.0 );
	float dark = smoothstep( 0.48, 0.74, voidCloud( voidFlow( p, 1.5, go * 1.5, 5.5, 1.2 ) + seed ) );
	float lit = smoothstep( 0.6, 0.84, voidCloud( voidFlow( p, 1.5, go * 1.8, 8.0, 1.0 ) + seed + 40.0 ) );
	float near = exp( -1.9 * max( r - 0.85, 0.0 ) );
	return voidOver( voidLight( mix( VOID_PALE, VOID_VIOLET, smoothstep( 2.2, 1.0, r ) ), m * lit * 0.6 ), voidDark( m * ( 0.42 * near + 0.55 * dark ) ) );
}

void main() {
	#include <logdepthbuf_fragment>
	vec4 c = LANDING( vTable, uT, uSeed );
	if ( c.a < 0.002 ) discard;
	gl_FragColor = vec4( pow( min( c.rgb / c.a, 1.0 ), vec3( 2.2 ) ), min( c.a, 1.0 ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	gl_FragColor.rgb *= gl_FragColor.a;
}
`;

const wearing = new Map(); // key of a set's own surface -> its landing
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The landing of the set a die wears, or undefined. */
const landingOf = (dicemesh) => wearing.get(dicemesh.material?.userData?.materialData?.materialSettings?.addon);

function landingClass(DiceSFX, three, name) {
  const { seconds, body } = LANDINGS[name];
  const { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } = three;
  let geometry;
  let material;
  return class extends DiceSFX {
    static id = `${DATA_ID}.${name}`;
    static specialEffectName = `DICEY.Landing.${name}`;
    static picture = `modules/${PACKAGE_ID}/assets/icons/landing-${name}.webp`;

    static async init() {
      geometry = new PlaneGeometry(2 * FAR, 2 * FAR).rotateX(-Math.PI / 2);
      material = new ShaderMaterial({
        uniforms: { uT: { value: 0 }, uSeed: { value: 0 } },
        defines: { LANDING: body },
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        transparent: true,
        premultipliedAlpha: true,
        depthWrite: false,
      });
    }

    async play() {
      const die = this.dicemesh;
      // as a reaction it is asked for every die of that material; only the sets with this landing get it
      if (calm() || !die.parent || (this.options.ofSet && landingOf(die) !== name)) {
        this.destroyed = true;
        return false;
      }
      die.geometry.boundingSphere ?? die.geometry.computeBoundingSphere();
      const size = die.geometry.boundingSphere.radius * die.getWorldScale(new Vector3()).x;
      const at = die.parent.getWorldPosition(new Vector3());
      const seed = Math.random() * 60;
      this.table = new Mesh(geometry, material);
      this.table.position.set(at.x, 0.003 * size, at.z);
      this.table.scale.setScalar(size);
      // dice that land together share the material: each sets its own values just before it is drawn
      this.table.onBeforeRender = () => {
        material.uniforms.uT.value = this.t;
        material.uniforms.uSeed.value = seed;
        material.uniformsNeedUpdate = true;
      };
      this.t = 0;
      this.start = performance.now();
      this.box.scene.add(this.table);
      return true;
    }

    render() {
      this.t = (performance.now() - this.start) / 1000 / seconds;
      if (this.t >= 1) this.destroy();
    }

    destroy() {
      this.table?.removeFromParent();
      this.table = null;
      this.destroyed = true;
    }
  };
}

const classes = new Map(); // landing -> promise of its effect class
const hung = new Set(); // "material|landing" done so far

function effectClass(name) {
  if (!classes.has(name)) {
    classes.set(name, (async () => {
      const route = foundry.utils.getRoute("modules/dice-so-nice");
      const [{ DiceSFX }, three] = await Promise.all([import(`${route}/api.js`), import(`${route}/libs/three.module.min.js`)]);
      const effect = landingClass(DiceSFX, three, name);
      game.dice3d.addSFXMode(effect);
      return effect;
    })());
  }
  return classes.get(name);
}

/** A set whose own surface goes by `key`, on Dicer's `body` material, lands with `name` from now on. */
export async function useLanding(name, key, body) {
  if (!LANDINGS[name]) return;
  wearing.set(key, name);
  const id = `dicer.body-${body}`; // Dicer names its materials this way
  if (hung.has(`${id}|${name}`)) return;
  hung.add(`${id}|${name}`);
  try {
    const specialEffect = await effectClass(name);
    const material = game.dice3d.exports.DiceMaterial.materials.get(id);
    if (!material) throw new Error(`no material "${id}"`);
    material.addReaction({ formula: "d*", specialEffect, options: { ofSet: true } });
  } catch (err) {
    console.warn(`${PACKAGE_ID} | landing effect "${name}" not available`, err);
  }
}
