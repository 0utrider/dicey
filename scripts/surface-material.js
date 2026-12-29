import { materialGroup } from "./dsn-groups.js";
import { DRAGONS } from "./dragons.js";
import { FEBRUARY_SURFACES } from "./february-looks.js";
import { givePlanes, lookInside, shadeInside } from "./die-space.js";

/**
 * Painted surfaces for sets whose pattern Dicer has no body for: cloth stripes, flags, a silk scarf, a paper
 * lantern, embers under a black crust. The pattern is drawn in the die's own space, so it runs on across the edges.
 *
 * A pack entry asks for one with `surface`: a key of SURFACES. The numbers keep the set's own colour; the
 * ring around them belongs to the surface (`ring`, and `wide`: how far it reaches, 0 to 1).
 */

const colour = (hex) => `vec3( ${[1, 3, 5].map((i) => ((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join(", ")} )`;

const NOISE = /* glsl */ `
float diceyAt( vec3 i, int x, int y, int z ) { return diceyHash3( i + vec3( float( x ), float( y ), float( z ) ) ).x; }
float diceyNoise( vec3 p ) {
	vec3 i = floor( p ), f = p - i;
	f = f * f * ( 3.0 - 2.0 * f );
	return mix(
		mix( mix( diceyAt( i, 0, 0, 0 ), diceyAt( i, 1, 0, 0 ), f.x ), mix( diceyAt( i, 0, 1, 0 ), diceyAt( i, 1, 1, 0 ), f.x ), f.y ),
		mix( mix( diceyAt( i, 0, 0, 1 ), diceyAt( i, 1, 0, 1 ), f.x ), mix( diceyAt( i, 0, 1, 1 ), diceyAt( i, 1, 1, 1 ), f.x ), f.y ), f.z );
}
// fine threads, gone where the die is too small on screen to show them
float diceyWeave( vec3 p, float px ) {
	float fine = 1.0 - smoothstep( 0.004, 0.012, px );
	return 1.0 + 0.09 * fine * sin( dot( p, vec3( 91.0, 37.0, 60.0 ) ) ) * sin( dot( p, vec3( -48.0, 83.0, 70.0 ) ) );
}
`;

/** GLSL for a row of colours, by whole number, going round. */
const palette = (list) => `
vec3 diceyBand( float i ) {
	i = mod( i, ${list.length}.0 );
	${list.slice(0, -1).map((c, i) => `if ( i < ${i}.5 ) return ${colour(c)};`).join("\n\t")}
	return ${colour(list.at(-1))};
}
// band s with a soft edge to the next
vec3 diceyBands( float s, float px ) {
	float i = floor( s ), f = s - i, w = clamp( px, 0.002, 0.4 );
	return mix( mix( diceyBand( i - 1.0 ), diceyBand( i ), smoothstep( - w, w, f ) ), diceyBand( i + 1.0 ), smoothstep( 1.0 - w, 1.0 + w, f ) );
}
`;

/**
 * Each has `paint`: vec3 diceySurface( p on the die, px one pixel there, out light of its own ). With `relief` it has
 * two more: out metal (0 to 1) and out bump, added to the face's direction there.
 */
const SURFACES = {
  ...FEBRUARY_SURFACES,
  // the striped silk of a child's hanbok sleeve
  saekdong: {
    ring: "#161c3a",
    wide: 0.5,
    look: { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.3 },
    paint: `${palette(["#c81e2e", "#f6c21c", "#1f8a4c", "#f4efe4", "#1c4fa8", "#ee7fa6"])}
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	light = vec3( 0.0 );
	float s = dot( p, normalize( vec3( 0.27, 1.0, 0.84 ) ) ) * 3.7 + 0.35;
	float f = fract( s );
	// each strip is sewn to the next: a little darker at the seam, padded between
	float seam = smoothstep( 0.0, 0.09, min( f, 1.0 - f ) );
	return diceyBands( s, px * 3.7 ) * mix( 0.62, 1.0, seam ) * ( 0.94 + 0.24 * f * ( 1.0 - f ) ) * diceyWeave( p, px );
}`,
  },
  // the five colours of prayer flags, in their order, moving as cloth in the wind. Colours only: no script, no picture
  "wind-horse": {
    ring: "#10131f",
    wide: 0.5,
    look: { roughness: 0.6, clearcoat: 0.1, clearcoatRoughness: 0.5 },
    paint: `${palette(["#1b57b8", "#f3f1ea", "#c9202b", "#1d8a47", "#f5bd1f"])}
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	light = vec3( 0.0 );
	float along = dot( p, normalize( vec3( -0.7, 0.35, 0.62 ) ) );
	float a = along * 4.6 + diceyTime * 1.3, b = along * 8.3 - diceyTime * 0.9 + p.y * 2.0;
	float s = dot( p, normalize( vec3( 0.84, 1.0, 0.27 ) ) ) * 2.7 + 0.5 + 0.16 * sin( a ) + 0.05 * sin( b );
	float f = fract( s );
	float hem = smoothstep( 0.0, 0.07, min( f, 1.0 - f ) );
	float fold = 0.87 + 0.15 * cos( a ) + 0.07 * cos( b );
	return diceyBands( s, px * 2.7 ) * fold * mix( 0.7, 1.0, hem ) * diceyWeave( p, px );
}`,
  },
  // milk white, with a sky blue silk scarf wound round it
  "white-month": {
    ring: "#f7f8f6",
    wide: 0.55,
    look: { roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.12 },
    paint: `
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	light = vec3( 0.0 );
	float cloud = diceyNoise( p * 2.6 + 3.0 );
	vec3 milk = mix( ${colour("#dfe3e6")}, ${colour("#fdfbf3")}, cloud );
	float along = dot( p, normalize( vec3( 0.8, 0.1, 0.6 ) ) );
	float sway = 0.17 * sin( along * 3.1 + diceyTime * 0.7 ) + 0.05 * sin( along * 6.7 - diceyTime * 0.5 );
	float d = dot( p, normalize( vec3( -0.3, 1.0, 0.36 ) ) ) + sway;
	float on = 1.0 - smoothstep( 0.27 - px, 0.27 + px, abs( d ) );
	float fold = 0.5 + 0.5 * sin( d * 26.0 + 2.4 * sin( along * 2.3 + diceyTime * 0.4 ) );
	vec3 silk = mix( ${colour("#2277c4")}, ${colour("#8fd0f6")}, 0.2 + 0.7 * fold );
	silk = mix( silk, ${colour("#c8e8fb")}, smoothstep( 0.235, 0.25, abs( d ) ) );
	float shade = 1.0 - 0.28 * smoothstep( 0.36, 0.27, abs( d ) ) * ( 1.0 - on );
	return mix( milk * shade, silk, on );
}`,
  },
  // oiled paper on bamboo hoops, a candle inside
  lantern: {
    ring: "#3a0a04",
    wide: 0.45,
    look: { roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4 },
    paint: `
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	float up = dot( p, normalize( vec3( -0.27, 1.0, 0.8 ) ) );
	float r = abs( fract( up * 4.2 ) - 0.5 );
	float hoop = 1.0 - smoothstep( 0.035, 0.035 + max( px * 4.2, 0.03 ), r );
	float paper = 0.82 + 0.3 * diceyNoise( p * vec3( 9.0, 22.0, 9.0 ) );
	float flicker = 0.86 + 0.14 * sin( diceyTime * 7.0 + 2.0 * sin( diceyTime * 3.1 ) ) * diceyNoise( vec3( diceyTime * 2.0, 1.0, 5.0 ) );
	float near = exp( - 2.6 * ( up + 0.12 ) * ( up + 0.12 ) );
	vec3 body = mix( ${colour("#c22a10")}, ${colour("#f0711c")}, near ) * paper;
	float cap = smoothstep( 0.8 - px, 0.8 + px, abs( up ) );
	light = mix( ${colour("#d8380c")}, ${colour("#ffb648")}, near ) * near * paper * flicker * 0.62 * ( 1.0 - 0.7 * hoop ) * ( 1.0 - cap );
	return mix( mix( body, ${colour("#6e1a08")}, 0.65 * hoop ), ${colour("#d9a02c")}, cap );
}`,
  },
  // a dragon's hide: jade scales with gold rims, and a wave of gold and red running down them as it dances
  "dragon-scales": {
    ring: "#04231a",
    wide: 0.55,
    look: { roughness: 0.28, clearcoat: 0.9, clearcoatRoughness: 0.15 },
    paint: `
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	// scales lie flat on the face they are on
	vec3 up = normalize( vDiceyNormal );
	float nearest = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float d = diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, p );
		if ( d < nearest ) { nearest = d; up = diceyPlanes[ i ].xyz; }
	}
	vec3 u = normalize( cross( abs( up.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), up ) );
	vec3 v = cross( up, u );
	vec2 q = vec2( dot( p, u ), dot( p, v ) ) * 4.4 + 20.0;
	// the row above lies over the row below, so the first scale found from the top is the one seen
	float top = floor( q.y * 2.0 ) + 2.0, d = 0.5;
	vec2 c = q;
	for ( int j = 0; j < 4; j ++ ) {
		float row = top - float( j );
		float shift = 0.5 * mod( row, 2.0 );
		vec2 at = vec2( floor( q.x - shift + 0.5 ) + shift, row * 0.5 );
		float r = length( q - at );
		if ( r < 0.56 ) { d = r; c = at; break; }
	}
	vec3 h = diceyHash3( vec3( c * 2.0, floor( dot( up, vec3( 13.0, 29.0, 47.0 ) ) ) ) );
	vec2 mid = ( c - 20.0 ) / 4.4;
	vec3 where = u * mid.x + v * mid.y + up * dot( p, up );
	float wave = pow( 0.5 + 0.5 * sin( dot( where, vec3( 1.7, 2.6, 1.2 ) ) - diceyTime * 1.5 + 0.7 * h.y ), 5.0 );
	float soft = max( px * 4.4, 0.02 );
	float rim = smoothstep( 0.43 - soft, 0.43 + soft, d );
	float root = clamp( 0.5 + ( q.y - c.y ) * 0.9, 0.0, 1.0 );
	vec3 jade = mix( ${colour("#0f8f68")}, ${colour("#0a5a6a")}, h.x ) * ( 1.15 - 0.6 * root );
	vec3 lit = mix( ${colour("#e2401c")}, ${colour("#ffb61e")}, smoothstep( 0.35, 0.9, wave ) );
	vec3 scale = mix( jade, lit, smoothstep( 0.12, 0.6, wave ) );
	light = lit * wave * 0.25 * ( 1.0 - 0.6 * root ) * ( 1.0 - rim );
	return mix( scale, mix( ${colour("#f0bd3c")}, ${colour("#8c1c08")}, smoothstep( 0.1, 0.5, wave ) ), rim );
}`,
  },
  // a black hide, cracked, with embers under it
  nian: {
    ring: "#050202",
    wide: 0.55,
    look: { roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.25 },
    paint: `
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	vec3 q = p * 3.1 + 0.35 * vec3( diceyNoise( p * 5.0 ), diceyNoise( p * 5.0 + 9.0 ), diceyNoise( p * 5.0 + 21.0 ) );
	vec3 cell = floor( q );
	float one = 9.0, two = 9.0, who = 0.0;
	for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int z = -1; z <= 1; z ++ ) {
		vec3 c = cell + vec3( float( x ), float( y ), float( z ) );
		vec3 h = diceyHash3( c + 40.0 );
		float d = length( q - c - 0.15 - 0.7 * h );
		if ( d < one ) { two = one; one = d; who = h.z; } else two = min( two, d );
	}
	float gap = two - one;
	float breath = 0.55 + 0.45 * sin( diceyTime * 1.4 + 5.0 * diceyNoise( p * 1.7 ) );
	float crack = 1.0 - smoothstep( 0.015, 0.07 + px * 3.0, gap );
	float heat = exp( - 9.0 * gap );
	light = ( mix( ${colour("#c81608")}, ${colour("#ffb030")}, crack * breath ) * crack * 1.5 + ${colour("#b01006")} * heat * 0.55 ) * ( 0.35 + 0.65 * breath );
	return mix( ${colour("#0c090a")}, ${colour("#2a1516")}, who * 0.8 ) * ( 0.8 + 0.4 * diceyNoise( p * 24.0 ) );
}`,
  },
};

/** How each family's scales are cut: `n` of the distance used (1 a diamond, 2 round), how many to a die, the finish. */
const HIDES = {
  chromatic: { n: 1.45, count: 3.9, metal: 0, look: { roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 } },
  metallic: { n: 2, count: 3.5, metal: 0.72, look: { roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.1 } },
  crystal: { n: 1, count: 2.3, slim: 1.75, metal: 0, look: { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.04 } },
};

/** What a family does with one scale: `f` runs from its middle, `h` is its own random, `wave` the light passing over. */
const SCALES = {
  chromatic: `
	float keel = 1.0 - smoothstep( 0.0, 0.05 + soft, abs( f.x ) );
	vec3 scale = mix( A, B, h.x ) * ( 1.2 - 0.75 * root ) * ( 1.0 - 0.28 * smoothstep( 0.0, 0.42, abs( f.x ) ) );
	scale += B * 0.35 * keel * ( 1.0 - rim );
	vec3 lit = mix( LIT, HOT, smoothstep( 0.55, 1.0, wave ) );
	light = lit * wave * ( 0.12 + 0.75 * smoothstep( 0.24, 0.44, d ) ) * 0.8;
	return mix( mix( scale, RIM, rim ), lit, 0.75 * wave * smoothstep( 0.2, 0.44, d ) );`,
  metallic: `
	vec3 scale = mix( A, B, h.x ) * ( 1.25 - 0.7 * root );
	float bevel = smoothstep( 0.3, 0.42, d ) * ( 1.0 - rim );
	scale = mix( scale, LIT, 0.45 * bevel * step( f.y, 0.0 ) );
	// the gleam is narrow, and strongest where a plate bulges
	float gleam = smoothstep( 0.35, 1.0, wave ) * ( 1.0 - 0.7 * smoothstep( 0.0, 0.42, length( f + vec2( 0.0, 0.16 ) ) ) );
	light = ( LIT * LIT * gleam * 0.55 + B * B * 0.12 ) * ( 1.0 - rim );
	return mix( mix( scale, LIT, 0.55 * gleam ), RIM, rim );`,
  crystal: `
	// four facets round a flat table
	float turn = f.x > 0.0 ? ( f.y > 0.0 ? 0.0 : 1.0 ) : ( f.y > 0.0 ? 3.0 : 2.0 );
	float facet = 0.3 + 0.95 * fract( turn * 0.37 + h.x );
	float table = 1.0 - smoothstep( 0.2, 0.2 + soft, d );
	float edge = 1.0 - smoothstep( 0.0, 0.025 + soft, min( abs( d - 0.2 ), d < 0.2 ? 9.0 : min( abs( f.x ), abs( f.y ) ) ) );
	vec3 stone = mix( A, B, clamp( 0.5 * h.y + 0.5 * facet, 0.0, 1.0 ) );
	stone = mix( stone * facet, stone * ( 0.75 + 0.35 * h.z ), table );
	stone = mix( stone, LIT, 0.3 * edge * ( 1.0 - rim ) );
	float glint = pow( 0.5 + 0.5 * sin( diceyTime * ( 0.7 + 0.6 * h.z ) + 6.283 * h.y + turn * 1.3 ), 14.0 );
	float on = clamp( glint + 0.6 * wave, 0.0, 1.0 ) * ( 1.0 - rim );
	light = ( LIT * 0.5 * on + B * B * 0.16 * facet ) * ( 1.0 - rim );
	return mix( mix( stone, HOT, 0.45 * on ), mix( RIM, LIT, 0.3 * wave ), 0.75 * rim );`,
};

/** A dragon's hide: scales lying flat on the face they are on, and light running over them. See dragons.js. */
function hide({ family, a, b, rim, lit, hot, ring, jag = 0 }) {
  const { n, count, slim = 1, metal, look } = HIDES[family];
  const k = count.toFixed(1);
  const edge = n === 1 ? "0.485" : "0.44";
  const constants = Object.entries({ A: a, B: b, RIM: rim, LIT: lit, HOT: hot }).map(([name, hex]) => `const vec3 ${name} = ${colour(hex)};`).join("\n");
  const reach = n === 2 ? "length( f )" : n === 1 ? "( abs( f.x ) + abs( f.y ) )" : `pow( pow( abs( f.x ), ${n} ) + pow( abs( f.y ), ${n} ), ${(1 / n).toFixed(4)} )`;
  return {
    ring,
    wide: 0.74,
    metal,
    look,
    paint: `${constants}
vec3 diceySurface( vec3 p, float px, out vec3 light ) {
	vec3 up = normalize( vDiceyNormal );
	float nearest = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float far = diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, p );
		if ( far < nearest ) { nearest = far; up = diceyPlanes[ i ].xyz; }
	}
	vec3 u = normalize( cross( abs( up.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), up ) );
	vec3 v = cross( up, u );
	vec2 q = vec2( dot( p, u ) * ${slim.toFixed(2)}, dot( p, v ) ) * ${k} + 20.0;
	// the row above lies over the row below, so the first scale found from the top is the one seen
	float top = floor( q.y * 2.0 ) + 2.0, d = 0.5;
	vec2 c = q, f = vec2( 0.0 );
	for ( int j = 0; j < 4; j ++ ) {
		float row = top - float( j );
		float shift = 0.5 * mod( row, 2.0 );
		vec2 at = vec2( floor( q.x - shift + 0.5 ) + shift, row * 0.5 );
		f = q - at;
		float r = ${reach};
		if ( r < ${n === 1 ? "0.505" : "0.56"} ) { d = r; c = at; break; }
	}
	vec3 h = diceyHash3( vec3( c * 2.0, floor( dot( up, vec3( 13.0, 29.0, 47.0 ) ) ) ) );
	vec2 mid = ( c - 20.0 ) / ${k};
	vec3 where = u * mid.x / ${slim.toFixed(2)} + v * mid.y + up * dot( p, up );
	float wave = pow( 0.5 + 0.5 * sin( dot( where, vec3( 1.7, 2.6, 1.2 ) ) - diceyTime * 1.3 + 0.7 * h.y + ${jag.toFixed(1)} * diceyNoise( where * 3.0 + diceyTime * 0.6 ) ), 6.0 );
	float soft = max( px * ${k}, 0.02 );
	float rim = smoothstep( ${edge} - soft, ${edge} + soft, d );
	float root = clamp( 0.5 + ( q.y - c.y ) * 0.9, 0.0, 1.0 );
${SCALES[family]}
}`,
  };
}

for (const [key, dragon] of Object.entries(DRAGONS)) SURFACES[`dragon-${key}`] = hide(dragon);

const parts = ({ paint, ring, wide, metal = 0, relief = false }) => ({
  head: `${NOISE}${paint}`,
  body: /* glsl */ `
{
	float edge = diceLabelOutline();
	float numbers = smoothstep( -0.06, 0.06, edge );
	float ring = diceyRing( edge, ${(-wide - 0.08).toFixed(2)}, ${(-wide + 0.08).toFixed(2)} );
	float px = 0.5 * max( length( dFdx( vDiceyPos ) ) + length( dFdy( vDiceyPos ) ), 2e-4 );
	vec3 light;
${relief ? "	float metal;\n	vec3 bump;\n" : ""}	vec3 surface = mix( diceySurface( vDiceyPos, px, light${relief ? ", metal, bump" : ""} ), ${colour(ring)}, ring );
	light *= 1.0 - ring;
${relief ? `	metalnessFactor = metal * ( 1.0 - ring ) * ( 1.0 - numbers );
	normal = normalize( normal + vDiceyToView * bump * ( 1.0 - ring ) * ( 1.0 - numbers ) );
` : ""}${metal ? `	metalnessFactor = ${metal} * ( 1.0 - ring ) * ( 1.0 - numbers );\n` : ""}	diffuseColor.rgb = mix( surface, diffuseColor.rgb, numbers );
	totalEmissiveRadiance = mix( light, totalEmissiveRadiance, numbers );
	diceGlow += light * 0.1;
}
`,
});

/** A surface's shader parts and base settings, or null for an unknown name. */
export function surfaceParts(name) {
  const found = SURFACES[name];
  return found ? { parts: parts(found), look: found.look } : null;
}

/** A surface as a Dice So Nice material. `DiceMaterial` is Dice So Nice's class, from its api.js. */
export function surfaceDiceMaterial(DiceMaterial, id, label, name) {
  const { parts: code, look } = surfaceParts(name);
  const material = new DiceMaterial(id, label, materialGroup(id))
    .setBase("physical", { metalness: 0, ...look })
    .setFallback("plastic")
    .setAnimated()
    .setGlow()
    .setWeight(3);
  return lookInside(material, code);
}

/** A Dicer material (`{ cacheKey, beforeShaderCompile }`), or null for an unknown name. */
export function surfaceMaterial(cacheKey, name) {
  const found = surfaceParts(name);
  if (!found) return null;
  return {
    cacheKey,
    beforeShaderCompile(shader, material, { dieType }) {
      shadeInside(shader, found.parts);
      const own = { userData: {} };
      givePlanes(dieType, own, { system: "rounded", mesh: material.userData?.materialData?.mesh });
      Object.assign(shader.uniforms, own.userData.uniforms);
      Object.assign(material, found.look);
    },
  };
}
