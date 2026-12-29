/**
 * The looks of the Mardi Gras and Valentine's sets: three painted surfaces (listed in surface-material.js) and two
 * things seen inside the die (listed in inside-material.js).
 *
 * Beads and candy hearts are laid in rows round the whole die, by direction from its middle, and not face by face:
 * a pattern that starts again on each face gets cut at the edges, and that looks cheap.
 */

/** Purple, green and gold, by whole number. */
const PARADE = /* glsl */ `
vec3 diceyParade( float i ) {
	i = mod( i, 3.0 );
	return i < 0.5 ? vec3( 0.17, 0.016, 0.45 ) : i < 1.5 ? vec3( 0.008, 0.30, 0.055 ) : vec3( 0.86, 0.42, 0.025 );
}
`;

const FRAME = /* glsl */ `
// the face a point lies on, as a flat frame
void diceyFrame( vec3 p, out vec3 up, out vec3 u, out vec3 v ) {
	up = normalize( vDiceyNormal );
	float nearest = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float far = diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, p );
		if ( far < nearest ) { nearest = far; up = diceyPlanes[ i ].xyz; }
	}
	u = normalize( cross( abs( up.y ) < 0.9 ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 ), up ) );
	v = cross( up, u );
}
`;

const ROWS = /* glsl */ `
// Things laid in rows round the whole die, by direction from its middle, so nothing stops at an edge.
// Row j and place i from the one nearest to dir: xyz its direction, w the row. steps is odd: no row lands on a pole
vec4 diceyPlace( vec3 dir, float steps, float j, float i, out float id ) {
	const vec3 A = vec3( 0.2857, 0.8571, 0.4286 ), B = vec3( 0.9487, -0.3162, 0.0 ), C = vec3( 0.1355, 0.4066, -0.9035 );
	float size = 3.14159 / steps, most = 0.5 * ( steps - 1.0 );
	float row = clamp( floor( asin( clamp( dot( dir, A ), -1.0, 1.0 ) ) / size + 0.5 ) + j, -most, most );
	float lat = row * size, n = max( 1.0, floor( 6.28319 * cos( lat ) / size + 0.5 ) ), off = fract( row * 0.381 );
	float k = floor( atan( dot( dir, C ), dot( dir, B ) ) / 6.28319 * n - off + 0.5 ) + i, lon = ( k + off ) / n * 6.28319;
	id = mod( k, n );
	return vec4( A * sin( lat ) + ( B * cos( lon ) + C * sin( lon ) ) * cos( lat ), row );
}
// how far the die reaches in a direction
float diceyReach( vec3 dir ) {
	if ( diceyPlaneCount == 0 ) return 0.9;
	float r = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) r = min( r, diceyPlanes[ i ].w / max( dot( diceyPlanes[ i ].xyz, dir ), 1e-3 ) );
	return r;
}
`;

/** `relief`: `paint` also gives metalness and a bump, and takes the numbers' place out of both. */
export const FEBRUARY_SURFACES = {
  // harlequin diamonds in crinkled foil, gold seams and gold piping along the edges, light going round
  jester: {
    ring: "#12041f",
    wide: 0.72,
    relief: true,
    look: { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.1 },
    paint: /* glsl */ `${PARADE}${FRAME}
vec3 diceySurface( vec3 p, float px, out vec3 light, out float metal, out vec3 bump ) {
	vec3 up, u, v; diceyFrame( p, up, u, v );
	vec2 q = vec2( dot( p, u ) * 1.62, dot( p, v ) ) * 1.75;
	vec2 d = vec2( q.x + q.y, q.x - q.y ) + 20.0, c = floor( d ), f = d - c;
	float edge = min( min( f.x, 1.0 - f.x ), min( f.y, 1.0 - f.y ) ), soft = px * 3.0;
	float seam = 1.0 - smoothstep( 0.035, 0.035 + soft, edge );
	float stud = 1.0 - smoothstep( 0.15, 0.15 + soft, length( min( f, 1.0 - f ) ) );
	vec3 col = diceyParade( c.x - c.y );
	bump = ( vec3( diceyNoise( p * 9.0 + 3.0 * col ), diceyNoise( p * 9.0 + 11.0 ), diceyNoise( p * 9.0 + 29.0 ) ) - 0.5 ) * 0.7;
	vec3 mid = ( u * ( c.x + c.y - 39.0 ) * 0.5 / 1.62 + v * ( c.x - c.y ) * 0.5 ) / 1.75 + up * dot( p, up );
	float wave = pow( 0.5 + 0.5 * sin( dot( mid, vec3( 1.7, 2.6, 1.2 ) ) - diceyTime * 1.6 ), 7.0 );
	// gold piping along the die's edges, where the diamonds of two faces meet
	float rimd = 9.0;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) {
		float turn = dot( diceyPlanes[ i ].xyz, up );
		if ( turn < 0.999 ) rimd = min( rimd, ( diceyPlanes[ i ].w - dot( diceyPlanes[ i ].xyz, p ) ) / sqrt( 1.0 - turn * turn ) );
	}
	float gold = max( max( seam, stud ), 1.0 - smoothstep( 0.024, 0.024 + px * 2.0, rimd ) );
	metal = 0.85;
	light = col * wave * 0.75 * ( 1.0 - gold );
	bump *= 1.0 - 0.7 * gold;
	return mix( col * ( 0.7 + 0.5 * wave ), vec3( 1.0, 0.62, 0.14 ), gold );
}`,
  },
  // white icing over a baked crust, in bands of coloured sugar
  "king-cake": {
    ring: "#fff3df",
    wide: 0.5,
    relief: true,
    look: { roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35 },
    paint: /* glsl */ `${PARADE}
vec3 diceySurface( vec3 p, float px, out vec3 light, out float metal, out vec3 bump ) {
	light = vec3( 0.0 ); metal = 0.0;
	float wob = diceyNoise( p * 3.2 + 5.0 ) - 0.5, fine = diceyNoise( p * 13.0 ) - 0.5;
	float s = dot( p, normalize( vec3( 0.27, 1.0, 0.6 ) ) ) * 2.5 + 0.45 * wob + 0.5, band = floor( s ), f = s - band;
	vec3 crust = mix( vec3( 0.36, 0.13, 0.025 ), vec3( 0.62, 0.30, 0.07 ), diceyNoise( p * 7.0 + 40.0 ) );
	float ice = smoothstep( -0.02, 0.02, 0.55 + 0.75 * wob - 0.12 * fine - 0.95 * max( 0.0, -dot( p, normalize( vec3( 0.27, 1.0, 0.6 ) ) ) - 0.1 ) );
	float sugar = smoothstep( 0.1, 0.2, min( f, 1.0 - f ) + 0.12 * fine );
	vec3 grain = diceyHash3( floor( p * 62.0 ) );
	float close = 1.0 - smoothstep( 0.006, 0.02, px );
	vec3 sweet = diceyParade( band ) * ( 1.0 + close * ( 0.75 * grain.x - 0.35 ) ) + close * step( 0.93, grain.y ) * 0.45;
	bump = ( grain - 0.5 ) * 0.35 * sugar * ice * close + ( vec3( wob, fine, wob ) ) * 0.3;
	return mix( crust, mix( vec3( 0.93, 0.87, 0.76 ), sweet, sugar ), ice );
}`,
  },
  // chalk, with pastel hearts pressed all over. A heart on an edge folds over it, whole. On thin dice (d4s, the long
  // axehead ones) that view from the middle draws hearts out towards the tips, so there each face has its own, all whole
  "candy-hearts": {
    ring: "#ffd9e6",
    wide: 0.6,
    relief: true,
    look: { roughness: 0.7, clearcoat: 0.15, clearcoatRoughness: 0.5 },
    paint: /* glsl */ `${FRAME}${ROWS}
float diceyHeart( vec2 q ) {
	q.x = abs( q.x ); q.y += 0.55;
	if ( q.x + q.y > 1.0 ) return length( q - vec2( 0.25, 0.75 ) ) - 0.3536;
	vec2 a = q - vec2( 0.0, 1.0 ), b = q - 0.5 * max( q.x + q.y, 0.0 );
	return sqrt( min( dot( a, a ), dot( b, b ) ) ) * sign( q.x - q.y );
}
// hearts laid flat on the face under p, in staggered rows, smaller where an edge is near. Returns as diceyHeart
float diceyFlatHearts( vec3 p, out vec3 h, out vec3 lean, out float size ) {
	vec3 up, u, v; diceyFrame( p, up, u, v );
	float d = 9.0; h = lean = vec3( 0.0 ); size = 0.155;
	vec2 q = vec2( dot( p, u ), dot( p, v ) ), start = diceyHash3( up * 50.0 ).xy, pitch = vec2( 0.225, 0.195 );
	float row = floor( q.y / pitch.y - start.y + 0.5 );
	for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
		float y = row + float( j ), odd = start.x + 0.5 * mod( y, 2.0 );
		float x = floor( q.x / pitch.x - odd + 0.5 ) + float( i );
		vec3 r = diceyHash3( vec3( x, y, 7.0 ) + floor( up * 50.0 ) );
		vec2 at = ( vec2( x + odd, y + start.y ) + ( r.xz - 0.5 ) * 0.12 ) * pitch;
		vec3 mid = u * at.x + v * at.y + up * dot( p, up );
		float room = 9.0;
		for ( int k = 0; k < diceyPlaneCount; k ++ ) {
			float turn = dot( diceyPlanes[ k ].xyz, up );
			if ( turn < 0.999 ) room = min( room, ( diceyPlanes[ k ].w - dot( diceyPlanes[ k ].xyz, mid ) ) / sqrt( 1.0 - turn * turn ) );
		}
		float s = min( 0.155, ( room - 0.01 ) / 0.68 );
		if ( s < 0.05 ) continue;
		float a = r.x * 6.28319;
		float one = diceyHeart( mat2( cos( a ), -sin( a ), sin( a ), cos( a ) ) * ( q - at ) / s );
		if ( one < d ) { d = one; h = vec3( r.x, mod( x + 2.0 * y + 0.5, 4.0 ) / 4.0, r.z ); size = s; lean = ( u * ( q.x - at.x ) + v * ( q.y - at.y ) ) / s; }
	}
	return d;
}
vec3 diceySurface( vec3 p, float px, out vec3 light, out float metal, out vec3 bump ) {
	light = vec3( 0.0 ); metal = 0.0;
	vec3 dir = normalize( p ), h = vec3( 0.0 ), lean = vec3( 0.0 );
	float d = 9.0, soft = px / length( p ) * 3.0, thin = 9.0, size;
	for ( int i = 0; i < diceyPlaneCount; i ++ ) thin = min( thin, diceyPlanes[ i ].w );
	if ( thin < 0.45 ) { d = diceyFlatHearts( p, h, lean, size ); soft = px * 0.8 / size; }
	else for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
		float id;
		vec4 at = diceyPlace( dir, 9.0, float( j ), float( i ), id );
		if ( dot( dir, at.xyz ) < 0.5 ) continue;
		// seen from the middle of the die: a heart over an edge folds with it, whole
		vec3 q = dir / dot( dir, at.xyz ) - at.xyz;
		vec3 u = normalize( cross( vec3( 0.2857, 0.8571, 0.4286 ), at.xyz ) ), v = cross( at.xyz, u );
		vec3 r = diceyHash3( vec3( id, at.w, 7.0 ) );
		float a = r.x * 6.28319;
		vec2 f = mat2( cos( a ), -sin( a ), sin( a ), cos( a ) ) * vec2( dot( q, u ), dot( q, v ) ) / 0.262;
		float one = diceyHeart( f );
		if ( one < d ) { d = one; h = r; lean = q / 0.262; }
	}
	float on = 1.0 - smoothstep( -soft, soft, d ), rim = 1.0 - smoothstep( 0.0, 0.05 + soft, abs( d + 0.09 ) );
	// h.y as it is: through floor() a driver lost every green heart
	vec3 col = h.y < 0.25 ? vec3( 0.50, 0.86, 0.66 ) : h.y < 0.5 ? vec3( 0.98, 0.82, 0.36 ) : h.y < 0.75 ? vec3( 0.58, 0.45, 0.90 ) : vec3( 0.98, 0.93, 0.90 );
	bump = lean * on * 0.7;
	return mix( vec3( 0.93, 0.38, 0.57 ), col * ( 1.0 - 0.22 * rim ), on ) * ( 0.88 + 0.2 * diceyNoise( p * 30.0 ) );
}`,
  },
};

/** What is inside gives its own light, as far as the numbers and the ring round them let it. `bend`: 1 looks straight in. */
export const seen = (bend, ring, cover, base, from = "-0.80", to = "-0.64") => /* glsl */ `
{
	float edge = diceLabelOutline();
	float numbers = smoothstep( -0.06, 0.06, edge );
	float ring = diceyRing( edge, ${from}, ${to} );
	vec3 face = normalize( vDiceyNormal );
	vec3 look = normalize( vDiceyPos - vDiceyCam );
	vec3 ray = refract( look, face, ${bend} );
	if ( dot( ray, ray ) < 1e-4 ) ray = look;
	ray = normalize( ray );
	vec3 from = vDiceyPos - face * 0.002;
	vec3 inside = diceyInside( from, ray, diceyExit( from, ray ).w );
	totalEmissiveRadiance += ( 1.0 - max( numbers, ring * ${cover} ) ) * inside;
	diffuseColor.rgb = mix( mix( ${base}, ${ring}, ring * ${cover} ), diffuseColor.rgb, numbers );
}
`;

/** Strings of round beads wound under clear resin. The view goes straight in, unbent, so they line up over the edges. */
export const BEADS = {
  head: /* glsl */ `${PARADE}${ROWS}
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	vec3 right = dFdx( vDiceyPos ), above = dFdy( vDiceyPos );
	right = normalize( right - ray * dot( right, ray ) ); above = normalize( above - ray * dot( above, ray ) );
	vec3 key = normalize( -0.62 * ray + 0.68 * above - 0.42 * right );
	float inner = diceyDepth( vec3( 0.0 ) ), best = 9.0, row = 0.0;
	// on dice with little room inside (d4, d6, d8) the strings lie deeper, so the beads can be larger; a d4 gets fewer
	float deep = inner < 0.45 ? 0.72 : inner < 0.7 ? 0.8 : 0.86, steps = inner < 0.45 ? 9.0 : 13.0;
	vec3 n = vec3( 0.0 );
	for ( int s = 0; s < 3; s ++ ) {
		vec3 dir = normalize( from + ray * inner * ( 0.05 + 0.17 * float( s ) ) );
		for ( int j = -1; j <= 1; j ++ ) for ( int i = -1; i <= 1; i ++ ) {
			float id;
			vec4 at = diceyPlace( dir, steps, float( j ), float( i ), id );
			float R = deep * diceyReach( at.xyz ), size = min( 1.573 / steps * R, 0.98 * ( 1.0 - deep ) * inner );
			vec3 c = from - at.xyz * R;
			float b = dot( c, ray ), h = b * b - dot( c, c ) + size * size;
			if ( h < 0.0 ) continue;
			float t = -b - sqrt( h );
			if ( t < best && t > -0.03 ) { best = t; row = at.w; n = ( c + ray * t ) / size; }
		}
	}
	if ( best > 8.0 ) return vec3( 0.012, 0.003, 0.028 );
	vec3 col = diceyParade( row + 9.0 );
	float lit = max( dot( n, key ), 0.0 ), front = max( dot( n, -ray ), 0.0 );
	vec3 shine = reflect( ray, n );
	float window = smoothstep( 0.90, 0.96, dot( shine, key ) );
	return ( col * ( 0.16 + 1.25 * lit ) + vec3( 1.0, 0.96, 0.9 ) * ( 0.75 * window + 0.10 * smoothstep( 0.2, 1.0, dot( shine, above ) ) ) ) * smoothstep( 0.0, 0.32, front ) * exp( -2.2 * best / inner );
}
`,
  body: seen("1.0", "vec3( 0.007, 0.0015, 0.014 )", "0.97", "vec3( 0.004, 0.001, 0.009 )", "-0.55", "-0.40"),
};

/**
 * A rose in dark glass: cups of petals, one inside the other, breathing slowly, with a few sparks round it.
 * However the die lies, the flower opens towards the viewer, leaning back a little so its side shows.
 */
export const ROSE = {
  head: /* glsl */ `
vec2 diceyCup( vec3 p, float i ) {
	float a = atan( p.z, p.x ) + i * 1.25, n = i < 1.5 ? 3.0 : 5.0;
	float lobe = 0.5 + 0.5 * cos( a * n );
	float R = 0.10 + 0.088 * i;
	float top = R * ( 0.62 - 0.17 * i ) + 0.10 * lobe + 0.12;
	// the lip of the outer petals rolls back
	float t = clamp( ( p.y + R ) / ( top + R ), 0.0, 1.0 );
	float r = R * ( sqrt( max( 1.0 - pow( 1.0 - t, 2.4 ), 0.0 ) ) + 0.22 * i * 0.25 * t * t * t ) * ( 0.94 + 0.09 * lobe );
	float side = abs( length( p.xz ) - r ) - 0.007;
	return vec2( max( side, max( p.y - top, -R - p.y ) ), t );
}
vec2 diceyRose( vec3 p ) {
	p.y -= 0.03;
	// a closed bud in the middle
	vec3 b = p - vec3( 0.0, 0.07, 0.0 );
	vec2 best = vec2( ( length( b * vec3( 1.0, 0.62, 1.0 ) ) - 0.062 - 0.008 * sin( 3.0 * atan( b.z, b.x ) + 26.0 * b.y ) ) * 0.8, 0.45 + 2.2 * clamp( b.y + 0.02, 0.0, 0.2 ) );
	for ( int i = 0; i < 5; i ++ ) {
		float tw = 0.5 * float( i );
		vec2 one = diceyCup( vec3( p.x * cos( tw ) - p.z * sin( tw ), p.y, p.x * sin( tw ) + p.z * cos( tw ) ), float( i ) );
		if ( one.x < best.x ) best = vec2( one.x, one.y + 2.0 * float( i ) );
	}
	return best;
}
const float ROSE_LEAN = 0.45;
vec3 diceyInside( vec3 from, vec3 ray, float span ) {
	// its own frame: y out of the flower, z down the screen
	vec3 eye = normalize( vDiceyCam ), high = transpose( vDiceyToView ) * vec3( 0.0, 1.0, 0.0 );
	high = normalize( high - eye * dot( high, eye ) );
	vec3 out1 = eye * cos( ROSE_LEAN ) + high * sin( ROSE_LEAN ), side = cross( high, eye );
	mat3 stand = mat3( side, out1, cross( side, out1 ) );
	// as large as the die has room for
	float size = clamp( diceyDepth( vec3( 0.0 ) ) * 1.25, 0.5, 1.0 );
	from = from * stand / size; ray = ray * stand; span /= size;
	float t = 0.0, glow = 0.0;
	float breath = 0.75 + 0.25 * sin( diceyTime * 1.3 );
	for ( int i = 0; i < 56; i ++ ) {
		vec3 p = from + ray * t;
		vec2 hit = diceyRose( p );
		glow += exp( -9.0 * max( hit.x, 0.0 ) ) * 0.012;
		if ( hit.x < 0.004 ) {
			vec2 e = vec2( 0.006, 0.0 );
			vec3 n = normalize( vec3( diceyRose( p + e.xyy ).x, diceyRose( p + e.yxy ).x, diceyRose( p + e.yyx ).x ) - hit.x );
			if ( dot( n, ray ) > 0.0 ) n = -n;
			float ring = floor( hit.y * 0.5 ), up = hit.y - 2.0 * ring;
			float lit = 0.25 + 0.75 * max( dot( n, normalize( vec3( 0.35, 0.85, 0.4 ) ) ), 0.0 ) + 0.25 * max( dot( n, -ray ), 0.0 );
			vec3 col = mix( vec3( 0.16, 0.0, 0.012 ), vec3( 0.95, 0.03, 0.07 ), smoothstep( 0.15, 1.0, up ) );
			return col * lit * ( 0.75 + 0.35 * breath ) + vec3( 1.0, 0.16, 0.2 ) * smoothstep( 0.88, 1.0, up ) * 0.22;
		}
		t += max( hit.x * 0.62, 0.006 );
		if ( t > span ) break;
	}
	// a few motes drifting round it
	vec3 motes = vec3( 0.0 );
	for ( int i = 0; i < 9; i ++ ) {
		vec3 h = diceyHash3( vec3( float( i ), 5.0, 2.0 ) );
		float a = 6.283 * h.x + diceyTime * ( 0.12 + 0.16 * h.y );
		vec3 c = vec3( cos( a ) * ( 0.42 + 0.16 * h.z ), 0.42 * sin( diceyTime * 0.3 * ( 0.5 + h.x ) + 6.283 * h.y ), sin( a ) * ( 0.42 + 0.16 * h.z ) ) - from;
		float along = clamp( dot( c, ray ), 0.0, span );
		vec3 off = c - ray * along;
		motes += vec3( 1.0, 0.62, 0.32 ) * exp( -dot( off, off ) * 5200.0 ) * ( 0.6 + 0.4 * sin( diceyTime * 2.0 + 9.0 * h.z ) );
	}
	return vec3( 0.75, 0.03, 0.08 ) * glow * breath + motes;
}
`,
  body: seen("0.72", "vec3( 0.006, 0.0006, 0.002 )", "0.8", "vec3( 0.006, 0.001, 0.002 )"),
};
