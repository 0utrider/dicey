/**
 * Studio metal: a material hook for Dicer 2 (`api.registerTheme(theme, { material })`).
 * Dice So Nice's dice mirror a dark brown room, so silver turns brown and gold turns muddy. This metal
 * mirrors a photo studio instead, as Dicer 1's did: a bright sky, a dark horizon and a lighter floor,
 * with a key light at the top left. Each face gets a gradient and each edge a bright line. The die's own
 * colour tints it as before, and a dark scene dims it.
 *
 * A pack entry asks for it with `metal: { bend, contrast, gain, turn, edge, warm, key, lamp }`, all optional:
 *   bend      how far each flat face curves in the reflection, for its gradient (default 0.3)
 *   contrast  0..1, how dark the horizon and floor are (default 0.8)
 *   gain      brightness of the whole studio (default 1)
 *   turn      0..1, how much faces turned to the light differ from the others (default 0.9)
 *   edge      brightness of the rounded edges (default 1.1)
 *   warm      0..1, for gold: amber shadows (olive without it) and pale highlights (default 0)
 *   key       brightness of the key light (default 1)
 *   lamp      0..1, how much of Dice So Nice's own lamp shows as glare (default 0.12)
 */

const num = (v, d, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d).toFixed(4);

/** The fragment shader code for a set of options: `head` before main, `body` once the reflection is known. */
export function metalChunk(opts = {}) {
  const bend = num(opts.bend, 0.3, 0, 2);
  const contrast = num(opts.contrast, 0.8, 0, 1);
  const gain = num(opts.gain, 1, 0.1, 4);
  const turn = num(opts.turn, 0.9, 0, 1);
  const edge = num(opts.edge, 1.1, 0, 3);
  const warm = num(opts.warm, 0, 0, 1);
  const key = num(opts.key, 1, 0, 4);
  const lamp = num(opts.lamp, 0.12, 0, 1);
  return {
    head: `
varying vec3 vDiceyCentre;
// r: where a point of the metal looks, as the viewer sees it (x right, y up the screen, z to the viewer)
float diceyStudio( vec3 r ) {
	float side = dot( r.xy, vec2( -0.6, 0.8 ) );
	float sky = mix( 0.5, 0.7, smoothstep( 0.1, 0.95, r.z ) ) * ( 1.0 + ${turn} * side );
	float ground = mix( 1.0 - ${contrast}, 1.0 - 0.6 * ${contrast}, smoothstep( 0.05, 0.95, - r.z ) ) * 0.7 * ( 1.0 + 0.6 * ${turn} * side );
	float horizon = smoothstep( -0.1, 0.12, r.z );
	vec3 toKey = r - vec3( -0.62, 0.62, 0.48 );
	vec3 toRim = r - vec3( 0.86, -0.42, 0.28 );
	float lights = ${key} * ( 1.1 * exp( - 9.0 * dot( toKey, toKey ) ) + 0.5 * exp( - 14.0 * dot( toRim, toRim ) ) );
	// two rings of light at the angles between the faces of a resting die: only its rounded edges catch them
	float high = ( r.z - 0.6 ) / 0.17;
	float low = ( r.z + 0.36 ) / 0.15;
	float rings = ${edge} * ( exp( - high * high ) + 0.6 * exp( - low * low ) ) * ( 0.8 + 0.5 * side );
	return ${gain} * ( mix( ground, sky, horizon ) + lights + rings );
}
`,
    body: `
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
{
	vec3 diceyFace = normalize( vNormal );
	vec3 diceyPoint = - vViewPosition - vDiceyCentre;
	vec3 diceyAcross = diceyPoint - diceyFace * dot( diceyPoint, diceyFace );
	vec3 diceyNormal = normalize( normal + ${bend} * diceyAcross / max( length( diceyPoint ), 0.0001 ) );
	// environmentLight is Dice So Nice's tint for the scene
	float diceyShine = diceyStudio( reflect( - geometryViewDir, diceyNormal ) );
	vec3 diceyShade = mix( vec3( 1.0 ), vec3( 1.1, 0.84, 0.5 ), ${warm} * ( 1.0 - smoothstep( 0.1, 0.8, diceyShine ) ) );
	diceyShade = mix( diceyShade, vec3( 1.02, 1.1, 2.0 ), ${warm} * smoothstep( 0.8, 1.5, diceyShine ) );
	radiance = diceyShine * diceyShade * environmentLight;
	// its lamp is warm and hits the top face head-on: less of it, and without the tan
	reflectedLight.directSpecular *= ${lamp} * vec3( 0.92, 1.0, 1.16 );
}
#endif
`,
  };
}

/** A Dicer material (`{ cacheKey, beforeShaderCompile }`) for the options. */
export function metalMaterial(cacheKey, opts) {
  const { head, body } = metalChunk(opts);
  return {
    cacheKey,
    beforeShaderCompile(shader) {
      const lit = "#include <lights_fragment_end>";
      const placed = "#include <project_vertex>";
      if (!shader.fragmentShader.includes(lit) || !shader.vertexShader.includes(placed)) throw new Error("metal hooks not found");
      shader.vertexShader = shader.vertexShader
        .replace("void main()", "varying vec3 vDiceyCentre;\nvoid main()")
        .replace(placed, `${placed}\n\tvDiceyCentre = ( modelViewMatrix * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz;`);
      shader.fragmentShader = shader.fragmentShader.replace("void main()", `${head}\nvoid main()`).replace(lit, `${body}${lit}`);
    },
  };
}
