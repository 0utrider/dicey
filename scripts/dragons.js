/**
 * The dragon sets: colours of each dragon, for its hide (surface-material.js) and for the dragon that crosses the
 * screen on a natural 20 (lunar-fx.js). Three families, each with a hide of its own:
 *   chromatic  keeled scales, dark at the rim, with the dragon's element running under them
 *   metallic   round plates of polished metal, a gleam passing over them
 *   crystal    cut stones, their facets catching the light one by one
 *
 * a, b: two colours of the scales; rim: their edge; lit, hot: the light that runs over them; ring: round the numbers;
 * ink: the numbers; breath: how it breathes (flame, cloud, bolt or shards), in the colours `air`.
 */
export const DRAGONS = {
  black: { family: "chromatic", a: "#1c2024", b: "#363c42", rim: "#050607", lit: "#4f8f12", hot: "#b6f02c", ring: "#050607", ink: "#d9f58a", breath: "cloud", air: ["#b6f02c", "#6fae1c", "#e4ff9a"] },
  blue: { family: "chromatic", a: "#123f9e", b: "#1d62c9", rim: "#071a45", lit: "#3fa4ff", hot: "#e8fbff", ring: "#06143a", ink: "#ffffff", breath: "bolt", air: ["#ffffff", "#9fe0ff", "#58a8ff"], jag: 2.6 },
  green: { family: "chromatic", a: "#1c5e22", b: "#3f8424", rim: "#0a2a10", lit: "#8ec21a", hot: "#e6f25a", ring: "#08220c", ink: "#f6ffd8", breath: "cloud", air: ["#a8d62a", "#5f9c22", "#dff07a"], jag: 0.9 },
  red: { family: "chromatic", a: "#8e0f12", b: "#b81a14", rim: "#2c0406", lit: "#ff4a0c", hot: "#ffc53a", ring: "#240305", ink: "#ffeec2", breath: "flame", air: ["#fff0a0", "#ffb02a", "#ff5a14", "#c8240c"], jag: 0.7 },
  white: { family: "chromatic", a: "#dfe8ee", b: "#bfd3e0", rim: "#7f9db4", lit: "#8fd6f6", hot: "#ffffff", ring: "#f4f9fc", ink: "#17405e", breath: "cloud", air: ["#ffffff", "#c8ecff", "#8fd0f2"] },
  brass: { family: "metallic", a: "#8a7426", b: "#b39c3c", rim: "#2c2408", lit: "#f2e88a", hot: "#fffbe6", ring: "#2e1f06", ink: "#fff6d6", breath: "flame", air: ["#fff6c8", "#ffd25a", "#ff9a2a"] },
  bronze: { family: "metallic", a: "#6a3c14", b: "#8c5620", rim: "#2f9080", lit: "#e0a04a", hot: "#ffe9b8", ring: "#241206", ink: "#d8fff0", breath: "bolt", air: ["#ffffff", "#a8f5e0", "#5cc8ae"] },
  copper: { family: "metallic", a: "#c04a1c", b: "#e06a38", rim: "#4a1608", lit: "#ffab84", hot: "#fff0e4", ring: "#34120a", ink: "#ffeadc", breath: "cloud", air: ["#d6f08a", "#a4c83c", "#f2ffc4"] },
  gold: { family: "metallic", a: "#f09a08", b: "#ffbe1c", rim: "#a83c06", lit: "#fff07a", hot: "#fffdf0", ring: "#3c2202", ink: "#fffbe8", breath: "flame", air: ["#ffffff", "#fff0a0", "#ffc83a", "#ff8a1c"] },
  silver: { family: "metallic", a: "#aebac8", b: "#dbe4ee", rim: "#3c4a5c", lit: "#e8f4ff", hot: "#ffffff", ring: "#141c28", ink: "#ffffff", breath: "cloud", air: ["#ffffff", "#dcf0ff", "#a6cdea"] },
  amethyst: { family: "crystal", a: "#5a1f9e", b: "#9a4fe0", rim: "#2a0a52", lit: "#c88cff", hot: "#f6e6ff", ring: "#1c0638", ink: "#ffffff", breath: "shards", air: ["#f0dcff", "#b877f2", "#7a35c4"] },
  quartz: { family: "crystal", a: "#7fa6b8", b: "#e2d2e6", rim: "#6f8794", lit: "#ffffff", hot: "#ffffff", ring: "#1d2b36", ink: "#ffffff", breath: "shards", air: ["#ffffff", "#d6f0fa", "#f4d8ec"] },
  emerald: { family: "crystal", a: "#05683f", b: "#16a866", rim: "#02301e", lit: "#5cf0a4", hot: "#e6fff0", ring: "#02261a", ink: "#ffffff", breath: "shards", air: ["#d8ffe8", "#3fdc90", "#0c8a54"] },
  sapphire: { family: "crystal", a: "#0c2f9c", b: "#2a66e0", rim: "#04124a", lit: "#74b4ff", hot: "#eaf4ff", ring: "#030e38", ink: "#ffffff", breath: "shards", air: ["#e0f0ff", "#5a9cff", "#1c4cc4"] },
  topaz: { family: "crystal", a: "#b04e02", b: "#f59a0c", rim: "#6a3002", lit: "#ffd768", hot: "#fffbe0", ring: "#3a1a02", ink: "#fffdf0", breath: "shards", air: ["#fff4c4", "#ffc23a", "#e07c0a"] },
};

export const DRAGON_FAMILIES = ["chromatic", "metallic", "crystal"];
