import { metalMaterial } from "./metal-material.js";

/**
 * Forged steel for our own dice models: hammered faces in the dice colour, with a honed band along every edge in
 * the edge colour. The band follows the die's own faces (die-space.js), so it fits any shape. Numbers are painted.
 */

const HEAD = /* glsl */ `
uniform vec3 diceyEdgeColour;
uniform float diceyHammer;
uniform float diceyHone;

float diceySoft( vec3 p ) {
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
// how far a point of a face is from the nearest edge of that face
float diceyToEdge( vec3 p, vec3 face ) {
	float near = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float turn = dot( face, diceyPlanes[ i ].xyz );
		if ( turn < 0.99 ) near = min( near, ( diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, p ) ) / sqrt( max( 1.0 - turn * turn, 0.01 ) ) );
	}
	return near;
}
// hammer marks: the lean of the shallow dent a point lies in
vec3 diceyDent( vec3 p ) {
	vec3 cell = floor( p );
	vec3 lean = vec3( 0.0 );
	float all = 0.0;
	for ( int x = -1; x <= 1; x ++ ) for ( int y = -1; y <= 1; y ++ ) for ( int z = -1; z <= 1; z ++ ) {
		vec3 c = cell + vec3( x, y, z );
		vec3 away = p - c - 0.1 - 0.8 * diceyHash3( c );
		float w = exp( - 9.0 * dot( away, away ) );
		lean += w * away;
		all += w;
	}
	return lean / max( all, 1e-4 );
}
`;

const BODY = /* glsl */ `
{
	float numbers = smoothstep( -0.06, 0.06, diceLabelOutline() );
	vec3 face = normalize( vDiceyNormal );
	float pixel = max( length( fwidth( vDiceyPos ) ), 1e-4 );
	float wear = diceySoft( vDiceyPos * 9.0 );
	float wide = diceyHone * ( 0.8 + 0.4 * wear );
	float honed = 1.0 - smoothstep( wide - pixel, wide + pixel, diceyToEdge( vDiceyPos, face ) );
	honed *= step( 0.001, diceyHone );
	honed *= 1.0 - numbers;
	float forged = ( 1.0 - honed ) * ( 1.0 - numbers );
	// dark scale left by the fire, thinner in places
	float scale = diceySoft( vDiceyPos * 5.0 + 17.0 ) * 0.6 + diceySoft( vDiceyPos * 19.0 ) * 0.4;
	vec3 steel = diffuseColor.rgb * mix( 0.72, 1.3, scale );
	diffuseColor.rgb = mix( diffuseColor.rgb, steel, forged );
	diffuseColor.rgb = mix( diffuseColor.rgb, diceyEdgeColour * mix( 0.9, 1.05, wear ), honed );
	roughnessFactor = mix( mix( 0.3 + 0.22 * scale, 0.16, honed ), 0.5, numbers );
	metalnessFactor = 1.0 - numbers;
	vec3 dent = diceyDent( vDiceyPos * 4.6 + 3.0 );
	dent -= face * dot( dent, face );
	// a model is drawn scaled, and the matrix with it
	normal = normalize( normal + vDiceyToView * dent / length( vDiceyToView * face ) * 0.75 * diceyHammer * forged );
}
`;

export function addForgedSettings(owner, showIf, { hone = 0.05 } = {}) {
  owner.addSettingRange({ id: "hammer", name: "DICEY.Shape.Hammer", defaultValue: 1, min: 0, max: 2, step: 0.1, uniform: "diceyHammer", showIf });
  owner.addSettingRange({ id: "hone", name: "DICEY.Shape.Hone", defaultValue: hone, min: 0, max: 0.15, step: 0.01, uniform: "diceyHone", showIf });
}

const steel = metalMaterial("dicey-forged", { gain: 1.15, contrast: 0.45, edge: 0.7 });

/** The shader code, for die-space.js; `after` is run on the shader once it is in. */
export const FORGED = { head: HEAD, body: BODY, after: steel.beforeShaderCompile };
