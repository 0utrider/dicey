import { materialGroup } from "./dsn-groups.js";
import { lookInside, withFixed } from "./die-space.js";

/**
 * Flakes of a shape: glitter hearts (or snowflakes, stars, clovers, coins) that drift and turn inside a clear
 * die, with fine glitter dust between them. The dice colour tints the clear body.
 *
 * The die is split into cells with at most one flake each, and every pixel walks the cells its ray passes.
 * A flake stays inside its cell, so one look at each cell is enough.
 *
 * With murk the body turns to black glass: what lies deep in it is lost in the dark, and further flakes rise to
 * the faces now and then, rest there a moment, clear and flat like the answer in a magic 8 ball, and sink again.
 */

export const FLAKE_SHAPES = ["heart", "snowflake", "star", "clover", "coin", "skull", "blossom", "moon", "cash"];

const HEAD = /* glsl */ `
uniform float diceyShape;
uniform vec3 diceyFlakeA;
uniform vec3 diceyFlakeB;
uniform float diceySize;
uniform float diceyAmount;
uniform float diceyDust;
uniform float diceySpeed;
uniform float diceyMurk;
uniform vec3 diceyHalo;

// each shape fits a circle of radius 1; below 0 is inside
float diceyHeart( vec2 p ) {
	p.y += 0.12;
	// a square standing on its corner, with a circle on each upper side
	vec2 q = vec2( abs( p.x ), p.y );
	float square = ( abs( q.x ) + abs( q.y + 0.08 ) ) * 0.7071 - 0.53;
	float lobe = length( q - vec2( 0.375, 0.295 ) ) - 0.53;
	return min( square, lobe );
}
vec2 diceyFold( vec2 p, float parts ) {
	float slice = 6.2831853 / parts;
	float a = atan( p.x, p.y );
	a = abs( mod( a + 0.5 * slice, slice ) - 0.5 * slice );
	return length( p ) * vec2( sin( a ), cos( a ) );
}
float diceyStar( vec2 p ) {
	vec2 q = diceyFold( p, 5.0 );
	vec2 inner = 0.46 * vec2( sin( 0.6283185 ), cos( 0.6283185 ) );
	vec2 side = inner - vec2( 0.0, 1.0 );
	return dot( q - vec2( 0.0, 1.0 ), normalize( vec2( - side.y, side.x ) ) );
}
float diceyBar( vec2 p, vec2 a, vec2 b, float w ) {
	vec2 d = b - a;
	return length( p - a - d * saturate( dot( p - a, d ) / dot( d, d ) ) ) - w;
}
float diceySnow( vec2 p ) {
	vec2 q = diceyFold( p, 6.0 );
	float d = diceyBar( q, vec2( 0.0 ), vec2( 0.0, 0.92 ), 0.075 );
	d = min( d, diceyBar( q, vec2( 0.0, 0.5 ), vec2( 0.25, 0.76 ), 0.065 ) );
	return min( d, diceyBar( q, vec2( 0.0, 0.24 ), vec2( 0.15, 0.4 ), 0.065 ) );
}
float diceyClover( vec2 p ) {
	vec2 q = diceyFold( vec2( p.x, p.y ) * mat2( 0.7071, -0.7071, 0.7071, 0.7071 ), 4.0 );
	float leaf = length( q - vec2( 0.2, 0.62 ) ) - 0.3;
	leaf = min( leaf, max( q.x - 0.72 * q.y, q.y - 0.62 ) * 0.8 );
	return min( leaf, diceyBar( p, vec2( 0.0 ), vec2( 0.14, -0.94 ), 0.05 ) );
}
float diceySkull( vec2 p ) {
	vec2 q = vec2( abs( p.x ), p.y );
	float head = length( ( q - vec2( 0.0, 0.24 ) ) * vec2( 1.0, 1.06 ) ) - 0.74;
	vec2 b = abs( q - vec2( 0.0, -0.58 ) ) - vec2( 0.3, 0.26 );
	float jaw = length( max( b, 0.0 ) ) + min( max( b.x, b.y ), 0.0 ) - 0.1;
	float d = min( head, jaw );
	d = max( d, 0.23 - length( ( q - vec2( 0.32, 0.1 ) ) * vec2( 1.0, 0.92 ) ) );
	d = max( d, 0.1 - length( ( q - vec2( 0.0, -0.26 ) ) * vec2( 1.2, 0.8 ) ) );
	// the gaps between the teeth
	return max( d, min( 0.05 - abs( q.x - 0.16 ), -0.6 - q.y ) );
}
// five round petals, notched at the tip, with a ring round the heart of the flower
float diceyBlossom( vec2 p ) {
	vec2 q = diceyFold( p, 5.0 );
	float d = length( ( q - vec2( 0.0, 0.58 ) ) * vec2( 1.08, 1.0 ) ) - 0.4;
	d = max( d, 0.1 - length( q - vec2( 0.0, 1.0 ) ) );
	return min( max( d, 0.27 - length( p ) ), length( p ) - 0.17 );
}
float diceyMoon( vec2 p ) {
	return max( length( p ) - 0.94, 0.8 - length( p - vec2( 0.4, 0.14 ) ) );
}
// a round coin with a square hole, a groove inside its rim
float diceyCash( vec2 p ) {
	float r = length( p );
	float d = max( r - 0.9, 0.24 - max( abs( p.x ), abs( p.y ) ) );
	return max( d, 0.035 - abs( r - 0.72 ) );
}
float diceyFlakeShape( vec2 p ) {
	if ( diceyShape < 0.5 ) return diceyHeart( p );
	if ( diceyShape < 1.5 ) return diceySnow( p );
	if ( diceyShape < 2.5 ) return diceyStar( p );
	if ( diceyShape < 3.5 ) return diceyClover( p );
	if ( diceyShape < 4.5 ) return length( p ) - 0.86;
	if ( diceyShape < 5.5 ) return diceySkull( p );
	if ( diceyShape < 6.5 ) return diceyBlossom( p );
	return diceyShape < 7.5 ? diceyMoon( p ) : diceyCash( p );
}
mat3 diceyTurn( vec3 axis, float a ) {
	float s = sin( a ), c = cos( a ), k = 1.0 - c;
	return mat3(
		k * axis.x * axis.x + c, k * axis.x * axis.y + axis.z * s, k * axis.z * axis.x - axis.y * s,
		k * axis.x * axis.y - axis.z * s, k * axis.y * axis.y + c, k * axis.y * axis.z + axis.x * s,
		k * axis.z * axis.x + axis.y * s, k * axis.y * axis.z - axis.x * s, k * axis.z * axis.z + c );
}
// One layer of flakes. The whole layer turns as one, so rays stay straight. Returns light, and what still gets through.
vec4 diceyFlakes( vec3 from, vec3 ray, float span, float pixel, float cells, float radius, float share, float seed, mat3 turn, bool fine, vec3 toEye, vec3 toLamp, out vec3 shine ) {
	vec3 q = turn * from * cells, d = turn * ray;
	d = mix( d, vec3( 1e-5 ), lessThan( abs( d ), vec3( 1e-5 ) ) );
	vec3 eye = turn * toEye, lamp = turn * toLamp;
	vec3 halfway = normalize( eye + lamp );
	vec3 cell = floor( q ), side = sign( d ), across = 1.0 / abs( d );
	vec3 next = ( side * ( cell - q + 0.5 ) + 0.5 ) * across;
	float end = span * cells;
	vec3 seen = vec3( 0.0 );
	shine = vec3( 0.0 );
	float through = 1.0;
	for ( int i = 0; i < 22; i ++ ) {
		vec3 h = diceyHash3( cell + seed );
		if ( h.x < share ) {
			vec3 g = diceyHash3( cell + seed + 57.0 );
			float t = diceyTime * diceySpeed * ( 0.35 + 0.5 * g.x );
			float r = radius * ( 0.75 + 0.25 * g.y );
			vec3 centre = cell + 0.5 + ( 0.49 - r ) * sin( vec3( t, t * 0.83, t * 1.13 ) + 6.2831853 * h.yzx );
			// flakes shrink away near a face, so none is cut off by it
			r *= smoothstep( 0.0, 1.0, diceyDepth( ( centre * turn ) / cells ) * cells / r );
			// in black glass only the rising ones come near a face
			if ( diceyMurk > 0.01 && ! fine ) r *= mix( 1.0, smoothstep( 0.12, 0.3, diceyDepth( ( centre * turn ) / cells ) ), diceyMurk );
			if ( r > 0.01 ) {
				// each tumbles, but leans to the viewer so its shape reads
				vec3 loose = sin( vec3( t * 1.3, t * 1.7, t * 1.1 ) + 6.2831853 * g );
				vec3 n = normalize( eye * ( fine ? 0.35 : 2.1 ) + loose );
				float slant = dot( d, n );
				float at = dot( centre - q, n ) / ( abs( slant ) < 0.02 ? 0.02 : slant );
				vec3 hit = q + d * at - centre;
				if ( at > 0.0 && at < end && dot( hit, hit ) < r * r * 1.2 ) {
					vec3 u = normalize( cross( abs( n.y ) < 0.9 ? vec3( 0, 1, 0 ) : vec3( 1, 0, 0 ), n ) );
					float roll = 6.2831853 * h.z + 0.5 * sin( t * 0.7 );
					vec3 v = cross( n, u );
					vec2 p = vec2( dot( hit, u ), dot( hit, v ) ) / r;
					p = mat2( cos( roll ), sin( roll ), - sin( roll ), cos( roll ) ) * p;
					float soft = pixel * cells / r;
					float shape = fine ? length( p ) - 0.8 : diceyFlakeShape( p );
					float cover = 1.0 - smoothstep( - soft, soft, shape );
					if ( cover > 0.004 ) {
						vec3 colour = mix( diceyFlakeA, diceyFlakeB, smoothstep( 0.35, 0.65, g.z ) );
						float flat1 = abs( dot( n, halfway ) );
						// specks: each grain of glitter leans its own way and flashes when it faces the lamp
						vec3 grain = diceyHash3( vec3( floor( p * 7.0 ), h.y * 900.0 ) ) - 0.5;
						float speck = fine ? 0.0 : pow( abs( dot( normalize( n + grain * 1.1 ), halfway ) ), 60.0 );
						float gleam = pow( flat1, fine ? 14.0 : 24.0 );
						float rim = fine ? 0.0 : smoothstep( -0.2, -0.05, shape );
						vec3 lit = colour * ( 0.62 + 0.55 * abs( dot( n, lamp ) ) + 0.35 * rim ) * environmentLight;
						vec3 flash = mix( colour, vec3( 1.0 ), 0.6 ) * ( gleam * ( fine ? 1.6 : 0.5 ) + speck * 1.8 );
						float fade = exp( - mix( 0.45, 7.0, diceyMurk ) * at / cells );
						if ( ! fine ) { lit *= 1.0 - 0.45 * diceyMurk; flash *= 1.0 - diceyMurk; }
						seen += through * cover * ( lit + flash ) * fade;
						shine += through * cover * flash * fade;
						through *= 1.0 - cover * ( fine ? 0.8 : 0.96 );
						if ( through < 0.03 ) break;
					}
				}
			}
		}
		vec3 m = step( next.xyz, next.yzx ) * step( next.xyz, next.zxy );
		if ( dot( next, m ) > end ) break;
		cell += m * side;
		next += m * across;
	}
	return vec4( seen, through );
}
// The flakes that rise through the murk to the face this pixel is on. Each belongs to that face alone and stays
// within its edges, so none is cut off or jumps between two faces.
vec4 diceyRising( vec3 from, vec3 ray, float span, float pixel, vec3 toLamp ) {
	if ( diceyPlaneCount == 0 ) return vec4( 0.0, 0.0, 0.0, 1.0 );
	int own = 0;
	float nearest = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float d = diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, from );
		if ( d < nearest ) { nearest = d; own = i; }
	}
	vec3 up = diceyPlanes[ own ].xyz;
	float top = diceyPlanes[ own ].w;
	vec3 u = normalize( cross( abs( up.y ) < 0.9 ? vec3( 0, 1, 0 ) : vec3( 1, 0, 0 ), up ) );
	vec3 v = cross( up, u );
	// how far the middle of the face is from its nearest edge, and which way that edge lies
	float room = 9.0, edge = 0.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float c = dot( diceyPlanes[ i ].xyz, up );
		if ( i == own || abs( c ) > 0.99 ) continue;
		float d = ( diceyPlanes[ i ].w - top * c - diceyRim ) / sqrt( 1.0 - c * c );
		if ( d < room ) { room = d; edge = atan( dot( diceyPlanes[ i ].xyz, v ), dot( diceyPlanes[ i ].xyz, u ) ); }
	}
	// about how far its corners are
	float reach = sqrt( max( 1.0 - top * top, 0.04 ) );
	float r = min( 0.2 * reach * diceySize, room * 0.36 );
	vec3 seen = vec3( 0.0 );
	float through = 1.0;
	for ( int i = 0; i < 3; i ++ ) {
		float key = float( own * 7 + i );
		vec3 g = diceyHash3( vec3( key, 31.0, 5.0 ) );
		float turn = diceyTime * diceySpeed * ( 0.13 + 0.06 * g.x ) + g.y;
		float p = fract( turn );
		// a new place each time round
		vec3 h = diceyHash3( vec3( key, floor( turn ), 91.0 ) );
		if ( h.x > diceyAmount * 1.75 ) continue;
		float rise = smoothstep( 0.0, 0.32, p ) * ( 1.0 - smoothstep( 0.66, 1.0, p ) );
		float deep = mix( min( 0.5, top ), 0.03, rise );
		// each has a third of the face to itself, so they do not run into one blot; on a triangle that is a corner,
		// clear of the number
		float a = edge + 3.1415927 + 2.0943951 * float( i ) + ( h.y - 0.5 ) * min( 2.0 * room, 1.0 ) + 0.3 * ( p - 0.5 );
		vec3 middle = up * ( top - deep );
		vec3 out1 = ( u * cos( a ) + v * sin( a ) ) * reach * mix( 0.6, 0.9, h.z );
		// pulled in until it fits between the planes around the face
		float keep = 1.0;
		for ( int k = 0; k < diceyPlaneCount; k ++ ) {
			if ( k == own ) continue;
			float c = dot( diceyPlanes[ k ].xyz, up );
			float free = diceyPlanes[ k ].w - dot( diceyPlanes[ k ].xyz, middle ) - diceyRim - r * 1.08 * sqrt( max( 1.0 - c * c, 0.0 ) );
			float lean = dot( diceyPlanes[ k ].xyz, out1 );
			if ( lean > 1e-4 ) keep = min( keep, max( free, 0.0 ) / lean );
		}
		vec3 centre = middle + out1 * keep;
		// it tumbles in the deep and lies flat against the face at the top
		vec3 loose = sin( vec3( p * 5.0, p * 7.0, p * 6.0 ) + 6.2831853 * h );
		vec3 n = normalize( up + 0.8 * ( 1.0 - rise ) * loose );
		float slant = dot( ray, n );
		if ( abs( slant ) < 0.02 ) continue;
		float at = dot( centre - from, n ) / slant;
		vec3 hit = from + ray * at - centre;
		if ( at < 0.0 || at > span || dot( hit, hit ) > r * r * 2.5 ) continue;
		vec3 x = normalize( cross( v, n ) );
		vec3 y = cross( n, x );
		float roll = 6.2831853 * fract( h.x * 17.0 ) + 0.6 * ( p - 0.5 );
		vec2 q = vec2( dot( hit, x ), dot( hit, y ) ) / r;
		q = mat2( cos( roll ), sin( roll ), - sin( roll ), cos( roll ) ) * q;
		// a slimmer heart: seen at a slant, a square tip looks cut off
		if ( diceyShape < 0.5 ) q *= vec2( 1.1, 0.88 );
		// a blur in the deep, sharp at the top
		float soft = pixel / r + 0.4 * ( 1.0 - rise );
		float cover = 1.0 - smoothstep( - soft, soft, diceyFlakeShape( q ) );
		if ( cover < 0.004 ) continue;
		float fade = exp( - 9.0 * diceyMurk * max( at - 0.045, 0.0 ) );
		vec3 colour = mix( diceyFlakeA, diceyFlakeB, step( 0.5, g.z ) );
		vec3 lit = colour * ( 0.85 + 0.2 * abs( dot( n, toLamp ) ) ) * mix( environmentLight, vec3( 1.0 ), 0.3 );
		seen = max( seen, lit * cover * fade );
		through = min( through, 1.0 - cover * fade );
	}
	return vec4( seen, through );
}
`;

const BODY = /* glsl */ `
{
	float numbers = smoothstep( -0.06, 0.06, diceLabelOutline() );
	float plate = diceyRing( diceLabelOutline(), -0.98, -0.35 );
	plate = mix( plate, smoothstep( -0.6, -0.25, diceLabelOutline() ), diceyMurk );
	vec3 tint = diffuseColor.rgb;
	float pixel = 0.5 * max( length( dFdx( vDiceyPos ) ) + length( dFdy( vDiceyPos ) ), 2e-4 );
	if ( numbers < 0.999 ) {
		vec3 face = normalize( vDiceyNormal );
		vec3 look = normalize( vDiceyPos - vDiceyCam );
		vec3 ray = refract( look, face, 0.72 );
		if ( dot( ray, ray ) < 1e-4 ) ray = look;
		ray = normalize( ray );
		vec3 from = vDiceyPos - face * 0.002;
		vec4 leave = diceyExit( from, ray );

		vec3 toEye = normalize( vDiceyCam );
		vec3 toLamp = normalize( transpose( vDiceyToView ) * vec3( -0.42, 0.56, 0.72 ) );
		float t = diceyTime * diceySpeed;
		mat3 slow = diceyTurn( normalize( vec3( 0.3, 1.0, 0.2 ) ), t * 0.22 );
		mat3 other = diceyTurn( normalize( vec3( -0.5, 0.8, 0.4 ) ), - t * 0.15 );

		vec3 shine = vec3( 0.0 ), shine2 = vec3( 0.0 );
		// a thin die (the d4) gets smaller flakes, so they fit, and more of them
		float thin = clamp( 0.62 / diceyDepth( vec3( 0.0 ) ), 1.0, 1.7 );
		float cells = 2.5 / diceySize * thin;
		vec4 flakes = diceyFlakes( from, ray, leave.w, pixel, cells, 0.46, diceyAmount * thin, 13.0, slow, false, toEye, toLamp, shine );
		vec4 dust = vec4( 0.0, 0.0, 0.0, 1.0 );
		if ( diceyDust > 0.01 && ! diceGlowPass() && flakes.w > 0.03 )
			dust = diceyFlakes( from, ray, leave.w, pixel, 7.5, 0.15, diceyDust, 71.0, other, true, toEye, toLamp, shine2 );

		// the clear body: the back faces lit by the room, deeper in colour the more of it the light crosses
		float light = pow( diceyRoom( reflect( ray, - leave.xyz ) ), 1.4 ) * 0.62 + 0.4;
		vec3 body = pow( max( tint, vec3( 0.004 ) ), vec3( 0.35 + 0.75 * leave.w ) ) * light * environmentLight;
		body *= 1.0 - 0.75 * diceyMurk;

		vec3 inside = flakes.rgb + flakes.w * ( dust.rgb + dust.w * body );
		if ( diceyMurk > 0.01 ) {
			vec4 risen = diceyRising( from, ray, leave.w, pixel, toLamp );
			inside = risen.rgb + risen.w * inside;
		}
		float keep = 1.0 - numbers;
		totalEmissiveRadiance += keep * mix( inside, body * 0.4, ( 0.85 + 0.12 * diceyMurk ) * plate );
		diceGlow += keep * shine * 0.22 * ( 1.0 - plate );
		diffuseColor.rgb = mix( tint * 0.05, diffuseColor.rgb, numbers );
	}
	// numbers with a light of their own, and a faint haze of it around them
	if ( dot( diceyHalo, vec3( 1.0 ) ) > 0.01 ) {
		float haze = smoothstep( -0.6, 0.0, diceLabelOutline() );
		totalEmissiveRadiance += ( 1.0 - numbers ) * haze * haze * 0.45 * diceyHalo + numbers * 0.25 * diffuseColor.rgb;
	}
}
`;

export const FLAKE_START = { shape: "0", first: "#ff1f4f", second: "#ff6f9c", size: 1.2, amount: 0.6, dust: 0.15, speed: 1, murk: 0, halo: "#000000" };
/** White hearts in black glass, and the same with skulls. */
export const DARK_HEARTS = { ...FLAKE_START, first: "#ffffff", second: "#e9edf2", amount: 0.4, dust: 0.1, speed: 0.5, murk: 1 };
export const DARK_SKULLS = { ...DARK_HEARTS, shape: String(FLAKE_SHAPES.indexOf("skull")), halo: "#4fa888" };

/** The flake settings, for a material or a dice pack (`showIf`: only list them there for this choice; `start`: other defaults). */
export function addFlakeSettings(owner, showIf, start = {}) {
  const from = { ...FLAKE_START, ...start };
  const shapes = Object.fromEntries(FLAKE_SHAPES.map((s, i) => [i, `DICEY.Material.Shapes.${s[0].toUpperCase()}${s.slice(1)}`]));
  owner.addSettingSelect({ id: "shape", name: "DICEY.Material.Shape", defaultValue: from.shape, options: shapes, uniform: "diceyShape", showIf });
  owner.addSettingColor({ id: "first", name: "DICEY.Material.First", defaultValue: from.first, uniform: "diceyFlakeA", showIf });
  owner.addSettingColor({ id: "second", name: "DICEY.Material.Second", defaultValue: from.second, uniform: "diceyFlakeB", showIf });
  owner.addSettingRange({ id: "size", name: "DICEY.Material.Size", defaultValue: from.size, min: 0.6, max: 1.6, step: 0.1, uniform: "diceySize", showIf });
  owner.addSettingRange({ id: "amount", name: "DICEY.Material.Amount", defaultValue: from.amount, min: 0.1, max: 1, step: 0.05, uniform: "diceyAmount", showIf });
  owner.addSettingRange({ id: "dust", name: "DICEY.Material.Dust", defaultValue: from.dust, min: 0, max: 0.8, step: 0.05, uniform: "diceyDust", showIf });
  owner.addSettingRange({ id: "speed", name: "DICEY.Material.Speed", defaultValue: from.speed, min: 0, max: 3, step: 0.1, uniform: "diceySpeed", showIf });
  owner.addSettingRange({ id: "murk", name: "DICEY.Material.Murk", defaultValue: from.murk, min: 0, max: 1, step: 0.05, uniform: "diceyMurk", showIf });
  owner.addSettingColor({ id: "halo", name: "DICEY.Material.Halo", defaultValue: from.halo, uniform: "diceyHalo", showIf });
}

/** The shader code, for die-space.js. */
export const FLAKES = { head: HEAD, body: BODY, uniforms: { shape: "diceyShape", first: "diceyFlakeA", second: "diceyFlakeB", size: "diceySize", amount: "diceyAmount", dust: "diceyDust", speed: "diceySpeed", murk: "diceyMurk", halo: "diceyHalo" } };

/** A dark look with fixed settings, black whatever the dice colour. */
export const darkParts = (start) => {
  const parts = withFixed(FLAKES, start);
  return { ...parts, body: parts.body.replace("vec3 tint = diffuseColor.rgb;", "vec3 tint = vec3( 0.0015 );") };
};
/** Blossoms adrift in clear glass of the set's own colour: yellow for the south of Vietnam, pink for the north. */
export const APRICOT_BLOSSOMS = { ...FLAKE_START, shape: String(FLAKE_SHAPES.indexOf("blossom")), first: "#ffc400", second: "#ffe04a", size: 1.25, amount: 0.6, dust: 0.12, speed: 0.6 };
export const PEACH_BLOSSOMS = { ...APRICOT_BLOSSOMS, first: "#ff5f95", second: "#ffb3cc" };
/** A handful of old coins, as in a red envelope. */
export const LUCKY_COINS = { ...FLAKE_START, shape: String(FLAKE_SHAPES.indexOf("cash")), first: "#c9820a", second: "#e8a81e", size: 1.15, amount: 0.55, dust: 0.1, speed: 0.6 };

/** Large bright flakes hide a pale number: a dark ring round it, and a little light of its own. */
const ringed = (parts) => ({
  ...parts,
  body: parts.body.replace(
    "totalEmissiveRadiance += keep * mix( inside, body * 0.4, ( 0.85 + 0.12 * diceyMurk ) * plate );",
    "totalEmissiveRadiance += keep * mix( inside, body * 0.1, diceyRing( diceLabelOutline(), -0.58, -0.42 ) ) + numbers * 0.3 * diffuseColor.rgb;",
  ),
});
export const ringedParts = (start) => ringed(withFixed(FLAKES, start));
/** Silver crescents that rise through a midnight sky, with dust for stars. */
export const NEW_MOONS = { ...DARK_HEARTS, shape: String(FLAKE_SHAPES.indexOf("moon")), first: "#f2f6ff", second: "#c3d2ee", size: 1.5, amount: 0.75, dust: 0.45, speed: 0.4, murk: 0.6, halo: "#4c6fb8" };
export const nightParts = (start) => {
  const parts = withFixed(FLAKES, start);
  return { ...parts, body: parts.body.replace("vec3 tint = diffuseColor.rgb;", "vec3 tint = vec3( 0.006, 0.016, 0.075 );") };
};

/** For our dice packs, where two surfaces cannot share a setting. Their numbers have a colour of their own, so no glow. */
export const DARK_SURFACES = { "dark-hearts": darkParts(DARK_HEARTS), "dark-skulls": darkParts({ ...DARK_SKULLS, halo: "#000000" }) };

export const DARK_GLASS = { specularIntensity: 0, clearcoat: 0.8, clearcoatRoughness: 0 };

function make(DiceMaterial, id, name, start, base, parts = FLAKES) {
  const material = new DiceMaterial(id, name, materialGroup(id))
    .setBase("physical", { metalness: 0, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, ...base })
    .setFallback("glass")
    .setAnimated()
    .setGlow()
    .setWeight(2);
  addFlakeSettings(material, undefined, start);
  return lookInside(material, parts);
}

/** @param {typeof DiceMaterial} DiceMaterial  Dice So Nice's class, from its api.js */
export const flakeMaterial = (DiceMaterial, id) => make(DiceMaterial, id, "DICEY.Material.Hearts");

export const coinsMaterial = (DiceMaterial, id) => make(DiceMaterial, id, "DICEY.Material.LuckyCoins", LUCKY_COINS, undefined, ringed(FLAKES));
/** Blossoms, for the two Tết sets. */
export const apricotMaterial = (DiceMaterial, id) => make(DiceMaterial, id, "DICEY.Material.ApricotBlossoms", APRICOT_BLOSSOMS, undefined, ringed(FLAKES));
export const peachMaterial = (DiceMaterial, id) => make(DiceMaterial, id, "DICEY.Material.PeachBlossoms", PEACH_BLOSSOMS, undefined, ringed(FLAKES));

/** The same in black glass. Materials of their own: a theme of Dice So Nice cannot carry material settings. */
export const darkHeartsMaterial = (DiceMaterial, id) => make(DiceMaterial, id, "DICEY.Material.DarkHearts", DARK_HEARTS, DARK_GLASS);
export const darkSkullsMaterial = (DiceMaterial, id) => make(DiceMaterial, id, "DICEY.Material.DarkSkulls", DARK_SKULLS, DARK_GLASS);
