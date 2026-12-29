/**
 * Void: a black die, and now and then hairline cracks open under the glass, along a front that passes, and close
 * again. What shows through is violet, the cracks themselves a cold green. Between two of them the die is plain black.
 *
 * Two layers of cracks, one just under the glass and a fainter one deeper. Time runs in slots, and in some of them
 * a crack opens at a new place: `often` is the share of slots, `strength` how bright it gets.
 */

const HEAD = /* glsl */ `
uniform vec3 diceyRiftGlow;
uniform vec3 diceyRiftCore;
uniform float diceyRiftStrength;
uniform float diceyRiftOften;

float diceyRiftNoise( vec3 p ) {
	vec3 i = floor( p ), f = p - i;
	f = f * f * ( 3.0 - 2.0 * f );
	float n = 0.0;
	for ( int x = 0; x < 2; x ++ ) for ( int y = 0; y < 2; y ++ ) for ( int z = 0; z < 2; z ++ ) {
		vec3 c = vec3( x, y, z );
		vec3 w = mix( 1.0 - f, f, c );
		n += w.x * w.y * w.z * diceyHash3( i + c ).x;
	}
	return n;
}
vec3 diceyRift( vec3 from, vec3 ray, float span ) {
	vec3 seen = vec3( 0.0 );
	float size = diceyDepth( vec3( 0.0 ) );
	for ( int l = 0; l < 2; l ++ ) {
		float layer = float( l ), seed = 8.0 + layer;
		float t = diceyTime / ( 4.2 + 1.7 * layer ) + seed * 0.37, slot = floor( t );
		if ( diceyHash3( vec3( slot, seed, 3.0 ) ).x > diceyRiftOften ) continue;
		float awake = pow( max( sin( 3.14159 * ( t - slot ) ), 0.0 ), 1.6 );
		vec3 p = from + ray * min( 0.05 + 0.11 * layer, span );
		vec3 centre = normalize( diceyHash3( vec3( slot, seed, 11.0 ) ) - 0.5 ) * size;
		float open = awake * smoothstep( 0.62, 0.1, length( p - centre ) );
		if ( open < 0.004 ) continue;
		// the borders between scattered cells, bent a little
		vec3 q = p * 2.7 + 0.35 * ( vec3( diceyRiftNoise( p * 6.0 ), diceyRiftNoise( p * 6.0 + 9.0 ), diceyRiftNoise( p * 6.0 + 21.0 ) ) - 0.5 ) + 13.0 * layer;
		vec3 cell = floor( q ), f = q - cell;
		float first = 9.0, second = 9.0;
		for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int z = -1; z <= 1; z ++ ) {
			vec3 c = vec3( x, y, z );
			vec3 g = c + diceyHash3( cell + c + 77.0 ) - f;
			float d = dot( g, g );
			if ( d < first ) { second = first; first = d; } else second = min( second, d );
		}
		float border = sqrt( second ) - sqrt( first );
		float core = 1.0 - smoothstep( 0.0, 0.012 + 0.03 * open, border );
		seen += open * ( diceyRiftCore * core * 1.1 + diceyRiftGlow * exp( -13.0 * border ) * 0.5 ) * ( l == 0 ? 1.0 : 0.45 );
	}
	return seen * smoothstep( 0.0, 0.06, span );
}
`;

const BODY = /* glsl */ `
{
	float numbers = smoothstep( -0.06, 0.06, diceLabelOutline() );
	vec3 face = normalize( vDiceyNormal );
	vec3 look = normalize( vDiceyPos - vDiceyCam );
	vec3 ray = refract( look, face, 0.72 );
	if ( dot( ray, ray ) < 1e-4 ) ray = look;
	ray = normalize( ray );
	vec3 from = vDiceyPos - face * 0.002;
	totalEmissiveRadiance += ( 1.0 - numbers ) * diceyRift( from, ray, diceyExit( from, ray ).w ) * diceyRiftStrength;
	// black whatever the dice colour
	diffuseColor.rgb = mix( vec3( 0.0012, 0.0008, 0.002 ), diffuseColor.rgb, numbers );
}
`;

export const RIFT_START = { glow: "#6d1fff", core: "#2bff5e", strength: 0.55, often: 0.6 };

/** The shader code, for die-space.js. */
export const RIFT = { head: HEAD, body: BODY, uniforms: { glow: "diceyRiftGlow", core: "diceyRiftCore", strength: "diceyRiftStrength", often: "diceyRiftOften" } };
