import { materialGroup } from "./dsn-groups.js";
import { lookInside, withFixed } from "./die-space.js";
import { ROSE, seen } from "./february-looks.js";
import { DARK_GLASS, FLAKES, FLAKE_START, NEW_MOONS, nightParts } from "./flake-material.js";
import { ledChunk } from "./led-material.js";
import { RIFT, RIFT_START } from "./rift-material.js";
import { surfaceDiceMaterial } from "./surface-material.js";

/**
 * The damage types and the Hero Die sets as Dice So Nice materials, for 3D Dice Settings. Dicer draws those sets with
 * its own insides (swirl, fire, storm), which are gone without it: these are our own, close to them.
 * Players save the material ids in their looks (`dicey.<key>`), so they must not change.
 */

const rgb = (hex) => `vec3( ${[1, 3, 5].map((i) => ((parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2).toFixed(4)).join(", ")} )`;

const NOISE = /* glsl */ `
float diceyMist( vec3 p ) {
	vec3 i = floor( p ), f = p - i;
	f = f * f * ( 3.0 - 2.0 * f );
	float n = 0.0;
	for ( int k = 0; k < 8; k ++ ) {
		vec3 c = vec3( k & 1, ( k >> 1 ) & 1, k >> 2 ), w = mix( 1.0 - f, f, c );
		n += w.x * w.y * w.z * diceyHash3( i + c ).x;
	}
	return n;
}
// up the screen, in the die's own space
vec3 diceyHigh() { return normalize( transpose( vDiceyToView ) * vec3( 0.0, 1.0, 0.0 ) ); }
`;

/** Clouds wound round the middle of the die, turning slowly. `cover`: 0..1, how much of it they fill. */
const swirl = ({ first, second, deep, cover = 0.5 }) => /* glsl */ `
vec3 diceySwirl( vec3 from, vec3 ray, float span ) {
	vec3 seen = vec3( 0.0 );
	float through = 1.0;
	for ( int i = 0; i < 9; i ++ ) {
		vec3 p = from + ray * span * ( float( i ) + 0.5 ) / 9.0;
		float a = 3.2 * ( 1.0 - length( p ) ) + diceyTime * 0.22, s = sin( a ), c = cos( a );
		p = vec3( p.x * c - p.z * s, p.y, p.x * s + p.z * c );
		float n = diceyMist( p * vec3( 3.0, 4.2, 3.0 ) + vec3( 0.0, diceyTime * 0.1, 7.0 ) );
		float d = smoothstep( ${(0.72 - 0.4 * cover).toFixed(3)}, ${(0.86 - 0.4 * cover).toFixed(3)}, n ) * 0.5;
		if ( d < 0.01 ) continue;
		vec3 colour = mix( ${rgb(first)}, ${rgb(second)}, smoothstep( 0.3, 0.7, diceyMist( p * 2.3 + 31.0 ) ) );
		seen += through * d * colour * ( 1.15 - 0.6 * float( i ) / 9.0 );
		through *= 1.0 - d;
	}
	return seen + through * ${rgb(deep)};
}
`;
const inside = (call) => `vec3 diceyInside( vec3 from, vec3 ray, float span ) { ${call} }\n`;

const HEADS = {
  swirl: (o) => `${NOISE}${swirl(o)}${inside("return diceySwirl( from, ray, span );")}`,
  // the swirl, with bubbles that rise through it
  bubbles: (o) => /* glsl */ `${NOISE}${swirl(o)}
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	vec3 col = diceySwirl( from, ray, span ), high = diceyHigh(), side = normalize( cross( high, vDiceyCam ) ), front = cross( side, high );
	for ( int i = 0; i < 8; i ++ ) {
		vec3 h = diceyHash3( vec3( float( i ), 9.0, 4.0 ) );
		float up = fract( diceyTime * ( 0.08 + 0.09 * h.x ) + h.y ), a = 6.2832 * h.z;
		vec3 c = high * ( 1.3 * up - 0.65 ) + ( side * cos( a ) + front * sin( a ) ) * 0.42 * h.x;
		float r = ( 0.035 + 0.05 * h.y ) * smoothstep( 0.0, 0.2, up ) * smoothstep( 0.0, 0.12, diceyDepth( c ) );
		vec3 off = c - from;
		float along = dot( off, ray ), d = length( off - ray * along ) / max( r, 1e-3 );
		if ( along < 0.0 || along > span || d > 1.0 ) continue;
		col += ${rgb(o.bubble)} * ( 0.1 + 0.4 * smoothstep( 0.5, 0.95, d ) * smoothstep( 1.0, 0.95, d ) );
	}
	return col;
}`,
  // flames that climb up the screen, however the die lies
  fire: ({ first, second, deep }) => /* glsl */ `${NOISE}
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	vec3 high = diceyHigh(), seen = vec3( 0.0 );
	float through = 1.0;
	for ( int i = 0; i < 10; i ++ ) {
		vec3 p = from + ray * span * ( float( i ) + 0.5 ) / 10.0;
		float h = dot( p, high ), wide = length( p - high * h );
		vec3 q = p * 3.0 - high * ( h * 1.1 + diceyTime * 1.5 );
		float n = 0.65 * diceyMist( q ) + 0.35 * diceyMist( q * 2.3 + 5.0 );
		float d = n - 0.02 - 0.72 * wide - 0.55 * max( h + 0.2, 0.0 ) - 0.9 * max( -h - 0.55, 0.0 );
		float a = smoothstep( 0.2, 0.42, d ) * 0.42;
		vec3 colour = mix( ${rgb(first)}, ${rgb(second)}, smoothstep( 0.22, 0.42, d ) );
		colour = mix( colour, vec3( 1.0, 0.62, 0.12 ), smoothstep( 0.42, 0.62, d ) );
		seen += through * a * colour * 1.25;
		through *= 1.0 - a;
	}
	return seen + through * ${rgb(deep)};
}`,
  // dim clouds, and lightning that strikes at a new place each time
  storm: (o) => /* glsl */ `${NOISE}${swirl(o)}
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	vec3 col = diceySwirl( from, ray, span );
	for ( int l = 0; l < 2; l ++ ) {
		float layer = float( l ), t = diceyTime * ( 0.75 - 0.2 * layer ) + 0.4 * layer, slot = floor( t ), f = t - slot;
		vec3 h = diceyHash3( vec3( slot, layer, 3.0 ) );
		// a strike, a flicker, and dark again
		float lit = exp( -7.0 * f ) + 0.7 * exp( -60.0 * ( f - 0.18 ) * ( f - 0.18 ) );
		vec3 p = from + ray * min( 0.1 + 0.25 * layer, 0.6 * span ), q = p * 2.2 + 17.0 * h;
		float ridge = abs( 0.7 * diceyMist( q ) + 0.3 * diceyMist( q * 3.1 ) - 0.5 );
		float near = smoothstep( 1.0, 0.25, length( p - ( h - 0.5 ) * 0.9 ) );
		col += lit * near * ( vec3( 0.95, 0.9, 1.0 ) * smoothstep( 0.014, 0.002, ridge ) + ${rgb(o.bolt)} * ( 0.55 * exp( -ridge * 24.0 ) + 0.06 ) );
	}
	return col;
}`,
  // thick and slow, darker towards the top
  blood: ({ first, second, deep }) => /* glsl */ `${NOISE}
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	vec3 high = diceyHigh(), p = from + ray * min( 0.35, 0.5 * span );
	float n = 0.7 * diceyMist( p * 2.1 + vec3( 0.0, diceyTime * 0.12, 4.0 ) ) + 0.3 * diceyMist( p * 4.6 - diceyTime * 0.1 );
	float level = 0.38 + 0.16 * sin( 5.0 * p.x + diceyTime * 0.8 ) * sin( 4.0 * p.z + diceyTime * 0.6 ) + 0.35 * ( n - 0.5 );
	float full = smoothstep( 0.06, -0.06, dot( p, high ) - level ), rim = exp( -260.0 * pow( dot( p, high ) - level, 2.0 ) );
	vec3 col = mix( ${rgb(second)}, ${rgb(first)}, smoothstep( 0.3, 0.68, n ) );
	return mix( ${rgb(deep)}, col, full ) + ${rgb(first)} * 0.45 * rim;
}`,
  // stone: nothing moves, and it is all at the surface
  marble: ({ first, deep }) => /* glsl */ `${NOISE}
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	vec3 q = from * 2.2 + 0.9 * vec3( diceyMist( from * 2.6 ), diceyMist( from * 2.6 + 9.0 ), diceyMist( from * 2.6 + 21.0 ) );
	float cloud = smoothstep( 0.4, 0.75, 0.65 * diceyMist( q * 1.3 + 3.0 ) + 0.35 * diceyMist( q * 4.0 ) );
	float wide = abs( diceyMist( q * 1.7 + 40.0 ) - 0.5 ), fine = abs( diceyMist( q * 3.6 + 60.0 ) - 0.5 );
	float vein = smoothstep( 0.03, 0.004, wide ) + 0.45 * smoothstep( 0.03, 0.0, fine );
	return mix( ${rgb(deep)}, ${rgb(first)} * 0.22, cloud ) + ${rgb(first)} * min( vein, 1.0 ) * 0.85;
}`,
};
const glass = (kind, options) => ({
  parts: { head: HEADS[kind](options), body: seen("0.72", `${rgb(options.deep)} * 0.35`, "0.85", `${rgb(options.deep)} * 0.4`) },
  base: DARK_GLASS,
});

/** Pearl: the dice colour, going over to a film of other colours where a face turns away. */
const pearl = ({ film, amount }) => ({
  parts: {
    head: "",
    body: /* glsl */ `
{
	float numbers = smoothstep( -0.06, 0.06, diceLabelOutline() );
	float away = 1.0 - abs( dot( normalize( vDiceyNormal ), normalize( vDiceyCam - vDiceyPos ) ) );
	vec3 hue = 0.5 + 0.5 * cos( 6.2832 * ( vec3( 0.0, 0.33, 0.67 ) + 1.5 * away + 0.35 * vDiceyPos.y ) );
	vec3 sheen = mix( ${rgb(film)}, hue, 0.45 );
	diffuseColor.rgb = mix( mix( diffuseColor.rgb, sheen, ${amount.toFixed(2)} * smoothstep( 0.04, 0.6, away ) ), diffuseColor.rgb, numbers );
}
`,
  },
  base: { roughness: 0.25, clearcoat: 0.7, clearcoatRoughness: 0.15 },
});

/** Small lights that blink, on top of another look. */
const lit = ({ parts, base }, leds) => ({
  parts: {
    head: `${parts.head}\n${ledChunk(leds).replaceAll("uTime", "diceyTime")}`,
    body: `${parts.body}\ntotalEmissiveRadiance += ( 1.0 - diceyRing( diceLabelOutline(), -0.80, -0.64 ) ) * diceyLeds( vDiceyPos );\n`,
  },
  base,
});
/** Flecks of foil in glass of the dice colour, with a dark ring round the numbers. */
const foil = (first, second, more = {}) => {
  const { head, body } = withFixed(FLAKES, { ...FLAKE_START, shape: "4", first, second, size: 0.32, amount: 0.07, dust: 0.35, speed: 0.4, ...more });
  const from = "( 0.85 + 0.12 * diceyMurk ) * plate";
  return { parts: { head, body: body.replace("body * 0.4, " + from, "body * 0.05, diceyRing( diceLabelOutline(), -0.70, -0.52 )") }, base: { clearcoat: 1, clearcoatRoughness: 0.03 } };
};

/** key -> `{ name, parts, base }`; `surface` for one of surface-material.js. */
const DAMAGE_LOOKS = {
  acid: glass("swirl", { first: "#065b3a", second: "#20ee9f", deep: "#010a06", cover: 0.34 }),
  bleed: glass("blood", { first: "#980d18", second: "#3a0306", deep: "#0c0102" }),
  cold: pearl({ film: "#8fd4ff", amount: 0.55 }),
  electricity: glass("storm", { first: "#1a0838", second: "#3a1080", deep: "#05020a", bolt: "#9b4dff", cover: 0.3 }),
  fire: glass("fire", { first: "#b8260a", second: "#ff6a1a", deep: "#0e0301" }),
  force: glass("swirl", { first: "#714abf", second: "#ae95df", deep: "#0a0420", cover: 0.34 }),
  mental: glass("swirl", { first: "#a81f78", second: "#5a1fae", deep: "#170412", cover: 0.34 }),
  poison: glass("bubbles", { first: "#4a6a12", second: "#5a1f7a", deep: "#1c0730", cover: 0.3, bubble: "#9bd12a" }),
  precision: glass("marble", { first: "#e31c1c", deep: "#050101" }),
  sonic: pearl({ film: "#3fd3c8", amount: 0.95 }),
  spirit: glass("swirl", { first: "#2d9ab9", second: "#26826a", deep: "#03121a", cover: 0.34 }),
  vitality: pearl({ film: "#ffb3d9", amount: 0.5 }),
  void: { parts: withFixed(RIFT, RIFT_START), base: DARK_GLASS },
};
const HERO_LOOKS = {
  "golden-hour": lit(foil("#c98a10", "#ffd75e"), { colors: ["#ffffff", "#ffd23f"], density: 0.3, size: 0.2, strength: 2.4 }),
  "first-light": lit(glass("swirl", { first: "#a8506e", second: "#3f6fc8", deep: "#070d30", cover: 0.34 }), { colors: ["#ffffff", "#9fd8ff", "#ffb0d0"], density: 0.35, size: 0.14, strength: 2, scale: 5 }),
  "new-moon": { parts: nightParts(NEW_MOONS), base: DARK_GLASS },
  nian: { surface: "nian" },
  "rose-under-glass": { parts: ROSE, base: DARK_GLASS },
  jester: { surface: "jester" },
  "tree-topper": lit(foil("#d9a520", "#ffe38a", { shape: "2", size: 0.55, amount: 0.12 }), { colors: ["#ffffff", "#ffd23f"], density: 0.3, size: 0.2, strength: 2.4 }),
  nutcracker: lit(foil("#e8b030", "#fff1b0", { amount: 0.045, dust: 0.25 }), { colors: ["#ffd23f", "#fff1a8"], density: 0.2, size: 0.15, strength: 1.6 }),
};

/** @param {typeof DiceMaterial} DiceMaterial  Dice So Nice's class, from its api.js */
export function setMaterials(DiceMaterial, scope) {
  return Object.entries({ ...DAMAGE_LOOKS, ...HERO_LOOKS }).map(([key, { surface, parts, base }]) => {
    const id = `${scope}.${key}`;
    const name = `DICEY.Look.${key}`;
    if (surface) return surfaceDiceMaterial(DiceMaterial, id, name, surface);
    const material = new DiceMaterial(id, name, materialGroup(id))
      .setBase("physical", { metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, ...base })
      .setFallback("glass")
      .setAnimated()
      .setGlow()
      .setWeight(2);
    return lookInside(material, parts);
  });
}
