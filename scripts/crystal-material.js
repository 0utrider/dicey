import { materialGroup } from "./dsn-groups.js";
import { lookInside } from "./die-space.js";

/**
 * Raw crystal: a cracked, faceted surface over a glowing heart, with veins of light running out from it.
 * A Dice So Nice material of our own, so it fits every die, font and number ink. The dice colour is the
 * crystal's own colour; the glow has two, for the middle and for the ends of the veins.
 */

const HEAD = /* glsl */ `
uniform vec3 diceyCore;
uniform vec3 diceyVein;
uniform float diceyGlowAmount;
uniform float diceyCracks;
uniform float diceyFacets;
uniform float diceyPulse;

float diceyNoise( vec3 p ) {
	vec3 i = floor( p ), f = p - i;
	f = f * f * ( 3.0 - 2.0 * f );
	vec3 a = vec3( diceyHash3( i ).x, diceyHash3( i + vec3( 1, 0, 0 ) ).x, 0.0 );
	vec4 near = vec4( a.xy, diceyHash3( i + vec3( 0, 1, 0 ) ).x, diceyHash3( i + vec3( 1, 1, 0 ) ).x );
	vec4 far = vec4( diceyHash3( i + vec3( 0, 0, 1 ) ).x, diceyHash3( i + vec3( 1, 0, 1 ) ).x, diceyHash3( i + vec3( 0, 1, 1 ) ).x, diceyHash3( i + vec3( 1, 1, 1 ) ).x );
	vec4 m = mix( near, far, f.z );
	vec2 n = mix( m.xy, m.zw, f.y );
	return mix( n.x, n.y, f.x );
}
// the piece of crystal a point belongs to: xyz its own random tilt, w how far the nearest crack is
vec4 diceyShard( vec3 p ) {
	vec3 cell = floor( p );
	float first = 9.0;
	vec3 mine = vec3( 0.0 ), tilt = vec3( 0.0 );
	vec3 sites[ 27 ];
	int k = 0;
	for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int z = -1; z <= 1; z ++ ) {
		vec3 c = cell + vec3( x, y, z );
		vec3 h = diceyHash3( c );
		vec3 s = c + 0.1 + 0.8 * h - p;
		sites[ k ++ ] = s;
		float d = dot( s, s );
		if ( d < first ) { first = d; mine = s; tilt = h.zxy * 2.0 - 1.0; }
	}
	float crack = 9.0;
	for ( int i = 0; i < 27; i ++ ) {
		vec3 across = sites[ i ] - mine;
		float l = dot( across, across );
		if ( l > 1e-6 ) crack = min( crack, dot( 0.5 * ( mine + sites[ i ] ), across ) / sqrt( l ) );
	}
	return vec4( tilt, crack );
}
`;

const BODY = /* glsl */ `
{
	float numbers = smoothstep( -0.06, 0.06, diceLabelOutline() );
	float plate = smoothstep( -0.95, -0.1, diceLabelOutline() );
	vec3 tint = diffuseColor.rgb;
	vec3 face = normalize( vDiceyNormal );
	vec3 look = normalize( vDiceyPos - vDiceyCam );
	float footprint = max( length( fwidth( vDiceyPos ) ), 1e-4 );
	bool glowing = diceyGlowPass();
	if ( numbers < 0.999 ) {
		// the surface: flat chips, each leaning its own way, with cracks between them
		// long splinters, not round cells
		const mat3 SPLINTER = mat3( 1.9, -1.5, 0.5, 1.1, 1.2, -1.9, 0.25, 0.5, 0.45 );
		const float CHIPS = 2.3;
		vec4 chip = diceyShard( SPLINTER * vDiceyPos + 11.0 );
		vec3 chipped = normalize( face + chip.xyz * 0.42 * diceyFacets * ( 1.0 - 0.8 * plate ) );
		float crack = 1.0 - smoothstep( 0.0, 0.022 + footprint * CHIPS, chip.w );
		// only some cracks run deep enough to carry light
		float deep = smoothstep( 0.42, 0.72, diceyNoise( vDiceyPos * 2.3 + 23.0 ) );

		vec3 ray = refract( look, chipped, 0.66 );
		if ( dot( ray, ray ) < 1e-4 ) ray = look;
		ray = normalize( ray );
		vec4 out1 = diceyExit( vDiceyPos - face * 0.002, ray );
		vec3 back = vDiceyPos + ray * out1.w;

		// the body: what the far side throws back, darker the more crystal the light has crossed
		vec3 body = vec3( 0.0 );
		if ( ! glowing ) {
			vec4 far = diceyShard( SPLINTER * back * 0.9 + 31.0 );
			vec3 inner = normalize( out1.xyz + far.xyz * 0.8 * diceyFacets );
			vec3 bounce = reflect( ray, - inner );
			float light = pow( diceyRoom( bounce ), 3.4 ) * 2.1 + 0.03;
			light *= 1.0 - 0.45 * ( 1.0 - smoothstep( 0.0, 0.07, far.w ) );
			vec3 clear = pow( max( tint, vec3( 0.004 ) ), vec3( 0.3 + 0.95 * out1.w ) );
			body = clear * light * environmentLight;
		}

		// the heart of the crystal, and the veins: thin sheets of light, seen where the ray crosses them
		float beat = 0.86 + 0.14 * sin( diceyTime * 1.7 * diceyPulse );
		float along = clamp( - dot( vDiceyPos, ray ), 0.0, out1.w );
		vec3 nearest = vDiceyPos + ray * along;
		float wobble = diceyNoise( nearest * 4.0 + 3.0 );
		float reach = length( nearest ) * ( 0.75 + 0.6 * wobble );
		float heart = exp( - reach * reach * 17.0 ) * beat;
		float halo = exp( - reach * 3.6 ) * 0.2 * beat;

		const int STEPS = 12;
		int count = glowing ? 6 : STEPS;
		float stride = out1.w / float( count );
		float veins = 0.0, middle = 0.0;
		float before = 0.0;
		for ( int i = 0; i <= count; i ++ ) {
			vec3 p = vDiceyPos + ray * stride * float( i );
			float r = length( p );
			float field = diceyNoise( p * 2.6 + 7.0 ) + 0.35 * diceyNoise( p * 6.3 + 1.0 ) - 0.675;
			// the ray crosses a sheet where the field changes sign
			if ( i > 0 && field * before < 0.0 ) {
				float slope = abs( field - before ) / stride;
				float sheet = min( 0.3 / ( 0.15 + slope ), 0.9 );
				float wave = 0.55 + 0.45 * sin( r * 9.0 - diceyTime * 2.2 * diceyPulse );
				float lit = sheet * wave * exp( - r * 1.5 );
				veins += lit;
				middle += lit * exp( - r * 4.0 );
			}
			before = field;
		}

		vec3 hot = mix( diceyCore, vec3( 1.0 ), 0.55 * heart );
		vec3 light = hot * heart * 1.5 + diceyCore * halo + mix( diceyVein, diceyCore, saturate( middle * 2.0 ) ) * veins * 1.25;
		// cracks carry the light up to the surface
		float seam = crack * diceyCracks * ( 0.08 + 1.5 * deep ) * ( 0.35 + 0.65 * diceyNoise( vDiceyPos * 3.0 + diceyTime * 0.15 * diceyPulse ) );
		light += diceyVein * seam * 0.85;
		light *= diceyGlowAmount * ( 1.0 - 0.72 * plate );

		float keep = 1.0 - numbers;
		totalEmissiveRadiance += keep * ( body * ( 1.0 - 0.35 * plate ) + light );
		diceGlow += keep * light * 0.1;
		diffuseColor.rgb = mix( tint * 0.06, diffuseColor.rgb, numbers );

		vec3 shown = normalize( vDiceyToView * chipped );
		normal = normalize( mix( normal, shown, keep ) );
		#ifdef USE_CLEARCOAT
			clearcoatNormal = normal;
		#endif
	}
}
`.replaceAll("diceyGlowPass()", "diceGlowPass()");

export const CRYSTAL_START = { core: "#7dffd0", vein: "#16c8ff", light: 1, cracks: 0.6, facets: 1, pulse: 1 };

/** The crystal settings, for a material or a dice pack (`showIf`: only list them there for this choice). */
export function addCrystalSettings(owner, showIf) {
  owner.addSettingColor({ id: "core", name: "DICEY.Material.Core", defaultValue: CRYSTAL_START.core, uniform: "diceyCore", showIf });
  owner.addSettingColor({ id: "vein", name: "DICEY.Material.Vein", defaultValue: CRYSTAL_START.vein, uniform: "diceyVein", showIf });
  owner.addSettingRange({ id: "light", name: "DICEY.Material.Light", defaultValue: CRYSTAL_START.light, min: 0, max: 2, step: 0.1, uniform: "diceyGlowAmount", showIf });
  owner.addSettingRange({ id: "cracks", name: "DICEY.Material.Cracks", defaultValue: CRYSTAL_START.cracks, min: 0, max: 1, step: 0.05, uniform: "diceyCracks", showIf });
  owner.addSettingRange({ id: "facets", name: "DICEY.Material.Facets", defaultValue: CRYSTAL_START.facets, min: 0, max: 2, step: 0.1, uniform: "diceyFacets", showIf });
  owner.addSettingRange({ id: "pulse", name: "DICEY.Material.Pulse", defaultValue: CRYSTAL_START.pulse, min: 0, max: 3, step: 0.1, uniform: "diceyPulse", showIf });
}

/** The shader code, for die-space.js. */
export const CRYSTAL = { head: HEAD, body: BODY, uniforms: { core: "diceyCore", vein: "diceyVein", light: "diceyGlowAmount", cracks: "diceyCracks", facets: "diceyFacets", pulse: "diceyPulse" } };

/** @param {typeof DiceMaterial} DiceMaterial  Dice So Nice's class, from its api.js */
export function crystalMaterial(DiceMaterial, id) {
  const material = new DiceMaterial(id, "DICEY.Material.Crystal", materialGroup(id))
    .setBase("physical", { metalness: 0, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 })
    .setFallback("glass")
    .setAnimated()
    .setGlow()
    .setWeight(2);
  addCrystalSettings(material);
  return lookInside(material, CRYSTAL);
}
