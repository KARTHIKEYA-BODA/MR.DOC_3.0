/**
 * Paper Crease Mist Gradient Renderer
 * Generated from https://gradients.sh/r/c/UHACyY4elR.json
 * Interactive WebGL2 mist shader with organic folds, film grain, and pointer/scroll reactivity.
 */
(function() {
  'use strict';

  const VS_SOURCE = "#version 300 es\nin vec2 a_position;\nvoid main() {\n  gl_Position = vec4(a_position, 0.0, 1.0);\n}";

  const FS_SOURCE = "#version 300 es\nprecision highp float;\nprecision highp int;\n\nuniform vec2 u_full;       // full image size in pixels\nuniform vec4 u_tile;       // tile x, y (top-left origin), width, height\nuniform vec2 u_loop;       // (cos, sin)(phase) * speed * radius\nuniform vec2 u_seed;       // seed offset in noise space\nuniform float u_scale;\nuniform float u_warp;\nuniform float u_blur;\nuniform float u_grain;\nuniform float u_frame;     // grain seed\nuniform vec3 u_dither;     // enabled, cell, levels\nuniform vec3 u_colors[6];  // OKLab\nuniform int u_count;\nuniform vec3 u_bg;         // OKLab\nuniform vec3 u_pointer;    // x, y in image uv (top-left origin), influence\nuniform float u_scroll;    // smoothed scroll velocity * influence\n\nout vec4 outColor;\n\n// 4D simplex noise. Ian McEwan, Stefan Gustavson, Ashima Arts (MIT).\nvec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }\nfloat mod289(float x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }\nvec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }\nfloat permute(float x) { return mod289(((x * 34.0) + 10.0) * x); }\nvec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }\nfloat taylorInvSqrt(float r) { return 1.79284291400159 - 0.85373472095314 * r; }\nvec4 grad4(float j, vec4 ip) {\n  const vec4 ones = vec4(1.0, 1.0, 1.0, -1.0);\n  vec4 p, s;\n  p.xyz = floor(fract(vec3(j) * ip.xyz) * 7.0) * ip.z - 1.0;\n  p.w = 1.5 - dot(abs(p.xyz), ones.xyz);\n  s = vec4(lessThan(p, vec4(0.0)));\n  p.xyz = p.xyz + (s.xyz * 2.0 - 1.0) * s.www;\n  return p;\n}\nfloat snoise(vec4 v) {\n  const vec4 C = vec4(0.138196601125011, 0.276393202250021, 0.414589803375032, -0.447213595499958);\n  vec4 i = floor(v + dot(v, vec4(0.309016994374947451)));\n  vec4 x0 = v - i + dot(i, C.xxxx);\n  vec4 i0;\n  vec3 isX = step(x0.yzw, x0.xxx);\n  vec3 isYZ = step(x0.zww, x0.yyz);\n  i0.x = isX.x + isX.y + isX.z;\n  i0.yzw = 1.0 - isX;\n  i0.y += isYZ.x + isYZ.y;\n  i0.zw += 1.0 - isYZ.xy;\n  i0.z += isYZ.z;\n  i0.w += 1.0 - isYZ.z;\n  vec4 i3 = clamp(i0, 0.0, 1.0);\n  vec4 i2 = clamp(i0 - 1.0, 0.0, 1.0);\n  vec4 i1 = clamp(i0 - 2.0, 0.0, 1.0);\n  vec4 x1 = x0 - i1 + C.xxxx;\n  vec4 x2 = x0 - i2 + C.yyyy;\n  vec4 x3 = x0 - i3 + C.zzzz;\n  vec4 x4 = x0 + C.wwww;\n  i = mod289(i);\n  float j0 = permute(permute(permute(permute(i.w) + i.z) + i.y) + i.x);\n  vec4 j1 = permute(permute(permute(permute(\n      i.w + vec4(i1.w, i2.w, i3.w, 1.0))\n    + i.z + vec4(i1.z, i2.z, i3.z, 1.0))\n    + i.y + vec4(i1.y, i2.y, i3.y, 1.0))\n    + i.x + vec4(i1.x, i2.x, i3.x, 1.0));\n  vec4 ip = vec4(1.0 / 294.0, 1.0 / 49.0, 1.0 / 7.0, 0.0);\n  vec4 p0 = grad4(j0, ip);\n  vec4 p1 = grad4(j1.x, ip);\n  vec4 p2 = grad4(j1.y, ip);\n  vec4 p3 = grad4(j1.z, ip);\n  vec4 p4 = grad4(j1.w, ip);\n  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));\n  p0 *= norm.x;\n  p1 *= norm.y;\n  p2 *= norm.z;\n  p3 *= norm.w;\n  p4 *= taylorInvSqrt(dot(p4, p4));\n  vec3 m0 = max(0.6 - vec3(dot(x0, x0), dot(x1, x1), dot(x2, x2)), 0.0);\n  vec2 m1 = max(0.6 - vec2(dot(x3, x3), dot(x4, x4)), 0.0);\n  m0 = m0 * m0;\n  m1 = m1 * m1;\n  return 49.0 * (dot(m0 * m0, vec3(dot(p0, x0), dot(p1, x1), dot(p2, x2)))\n    + dot(m1 * m1, vec2(dot(p3, x3), dot(p4, x4))));\n}\n\n// 2D simplex noise, same authors and licence. About a third of the cost of\n// snoise(vec4), so kinds use it for structure and keep the 4D noise for the\n// few places that need the field itself to morph.\nvec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }\nvec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }\nvec3 permute(vec3 x) { return mod289(((x * 34.0) + 10.0) * x); }\nfloat snoise2(vec2 v) {\n  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);\n  vec2 i = floor(v + dot(v, C.yy));\n  vec2 x0 = v - i + dot(i, C.xx);\n  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);\n  vec4 x12 = x0.xyxy + C.xxzz;\n  x12.xy -= i1;\n  i = mod289(i);\n  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));\n  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);\n  m = m * m;\n  m = m * m;\n  vec3 x = 2.0 * fract(p * C.www) - 1.0;\n  vec3 h = abs(x) - 0.5;\n  vec3 ox = floor(x + 0.5);\n  vec3 a0 = x - ox;\n  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);\n  vec3 g;\n  g.x = a0.x * x0.x + h.x * x0.y;\n  g.yz = a0.yz * x12.xz + h.yz * x12.yw;\n  return 130.0 * dot(m, g);\n}\n\n// Time coordinates for a noise layer. Every layer moves on its own circle.\nvec2 loopAt(float layer) {\n  return u_loop + vec2(layer * 1.71, layer * -2.37);\n}\n\n// Looping noise: spatial position plus a point on the time circle.\nfloat loopNoise(vec2 p, float layer) {\n  return snoise(vec4(p + u_seed, loopAt(layer)));\n}\n\n// Three octaves; blur fades out the fine ones.\nfloat fbm(vec2 p, float layer) {\n  float fine = 1.0 - 0.85 * u_blur;\n  float sum = loopNoise(p, layer);\n  sum += 0.5 * fine * loopNoise(p * 2.03 + 17.1, layer + 0.5);\n  sum += 0.25 * fine * fine * loopNoise(p * 4.07 - 9.7, layer + 1.0);\n  return sum / (1.0 + 0.5 * fine + 0.25 * fine * fine);\n}\n\n// The loop point rotated per layer. Translating a field by it is seamless,\n// and layers drifting in different directions read as slow morphing.\nvec2 drift(float layer) {\n  float a = layer * 2.39996;\n  float c = cos(a);\n  float s = sin(a);\n  return mat2(c, s, -s, c) * u_loop;\n}\n\n// Cheap looping noise: a 2D field translated around the loop circle.\nfloat flowNoise(vec2 p, float layer) {\n  return snoise2(p + u_seed + drift(layer) + vec2(layer * 7.13, layer * 3.71));\n}\n\n// The loop angle as a unit vector, so waves can travel a whole period per\n// loop. Frozen when speed is 0.\nvec2 loopTurn() {\n  float r = length(u_loop);\n  return r > 1e-6 ? u_loop / r : vec2(1.0, 0.0);\n}\n\n// sin(a - angle), where cs = (cos, sin)(angle).\nfloat turnSin(float a, vec2 cs) {\n  return sin(a) * cs.x - cos(a) * cs.y;\n}\n\nmat2 rot2(float a) {\n  float c = cos(a);\n  float s = sin(a);\n  return mat2(c, s, -s, c);\n}\n\n// tanh that stays finite: some GPUs evaluate tanh(x) as a ratio of exps,\n// which is inf/inf = NaN for large x.\nfloat safeTanh(float x) {\n  return tanh(clamp(x, -9.0, 9.0));\n}\n\n// The brightest lightness and strongest chroma among the supplied colours.\nvec2 paletteRange() {\n  float l = u_bg.x;\n  float c = length(u_bg.yz);\n  for (int i = 0; i < 6; i++) {\n    if (i >= u_count) break;\n    l = max(l, u_colors[i].x);\n    c = max(c, length(u_colors[i].yz));\n  }\n  return vec2(l, c);\n}\n\n// Filmic grade in OKLab for the light a kind adds. It is an identity map for\n// anything inside the palette's own range, so supplied colours and theme\n// tokens render as chosen. Only highlights pushed past the brightest colour\n// get a soft shoulder, and only chroma pushed past both the most saturated\n// colour and a film-like cap (which eases off toward black and white) rolls off.\nvec3 filmGrade(vec3 lab) {\n  vec2 range = paletteRange();\n  float l = max(lab.x, 0.0);\n  float shoulder = max(range.x, 0.8);\n  if (l > shoulder) {\n    float room = max(1.0 - shoulder, 1e-3);\n    l = shoulder + room * safeTanh((l - shoulder) / room);\n  }\n  float c = length(lab.yz);\n  float cap = 0.05 + 0.9 * l * (1.0 - l) * (0.5 + 0.5 * l);\n  float knee = max(range.y, 0.6 * cap);\n  float top = max(cap, knee + 0.02);\n  float soft = c <= knee ? c : knee + (top - knee) * safeTanh((c - knee) / (top - knee));\n  float k = c > 1e-5 ? soft / c : 1.0;\n  return vec3(l, lab.yz * k);\n}\n\n// Darkens the corners in OKLab lightness; amount 0..1.\nfloat vignette(vec2 p, float amount) {\n  vec2 q = p / (0.5 * u_full / min(u_full.x, u_full.y));\n  return 1.0 - amount * smoothstep(0.35, 1.45, dot(q, q) * 0.55);\n}\n\n// Half the frame size in p units; the short side spans -0.5..0.5.\nvec2 frameHalf() {\n  return 0.5 * u_full / min(u_full.x, u_full.y);\n}\n\nfloat seedAngle() {\n  return fract(u_seed.x * 0.1371 + u_seed.y * 0.0713) * 6.28318530718;\n}\n\n// Mix in OKLab, then pull chroma back toward the endpoints so midpoints stay vivid.\nvec3 labMix(vec3 a, vec3 b, float t) {\n  vec3 m = mix(a, b, t);\n  float target = mix(length(a.yz), length(b.yz), t);\n  float current = length(m.yz);\n  if (current > 1e-4) {\n    m.yz *= mix(1.0, target / current, 0.75);\n  }\n  return m;\n}\n\nvec3 paletteColor(int i) {\n  return u_colors[clamp(i, 0, u_count - 1)];\n}\n\n// Smooth ramp through the palette, t in 0..1.\nvec3 ramp(float t) {\n  float x = clamp(t, 0.0, 1.0) * float(u_count - 1);\n  int i = int(floor(x));\n  float f = x - float(i);\n  f = f * f * (3.0 - 2.0 * f);\n  return labMix(paletteColor(i), paletteColor(i + 1), f);\n}\n\n// Pointer: a soft lens that pulls the field toward the cursor.\n// Scroll: velocity shears the field vertically.\nvec2 interact(vec2 p) {\n  vec2 half_ = frameHalf();\n  vec2 ptr = (u_pointer.xy - 0.5) * 2.0 * half_;\n  ptr.y = -ptr.y;\n  vec2 d = p - ptr;\n  float f = exp(-dot(d, d) * 5.0) * u_pointer.z;\n  p -= d * f * 0.45;\n  p.y += u_scroll * 0.08 * (0.6 + 0.4 * sin(p.x * 3.0));\n  return p;\n}\n\n// Signed distance-ish to one fold: a broad S-curve across the frame.\n// Negative on the lit side.\nfloat mistFold(vec2 q, float layer, float amp) {\n  float bend = amp * sin(q.x * 1.6 * u_scale + 0.9 * layer + 0.35 * u_loop.y)\n    + (0.08 + 0.22 * u_warp) * flowNoise(vec2(q.x * 0.55 * u_scale, layer * 2.3), layer);\n  return q.y - bend - 0.12 * q.x;\n}\n\nvec3 kindColor(vec2 p, vec2 uv) {\n  vec2 h = frameHalf();\n  float lightBg = smoothstep(0.55, 0.85, u_bg.x);\n  float a = seedAngle();\n  // Mostly near-horizontal folds; the seed tilts and flips them.\n  float tilt = 0.55 * sin(a) + (cos(a) < 0.0 ? 3.14159265 : 0.0);\n  vec2 q = rot2(tilt) * p;\n  float x = q.x / max(h.x, 1e-3);\n\n  // The fold drifts slowly up and down through the loop.\n  float lift = 0.05 * flowNoise(vec2(0.21, 0.67), 7.0);\n  float s = mistFold(q + vec2(0.0, lift), 1.0, 0.16);\n  // Along-fold shading: long, soft streaks like light on satin.\n  float sheen = flowNoise(vec2(q.x * 0.9 * u_scale, s * 4.0 / (0.5 + u_blur)), 2.0);\n\n  // Lit side: the palette runs from the hot lip into its deep colours.\n  float span = 0.45 + 0.35 * u_blur;\n  float lit = clamp(-s / span, 0.0, 1.0);\n  vec3 col = ramp(0.12 + 0.88 * pow(lit, 0.8));\n  // Light spilling past the fold takes the second colour, not white.\n  col = labMix(col, paletteColor(1), smoothstep(0.0, 0.2, s) * 0.8);\n  float soft = 0.02 + 0.09 * u_blur;\n  float side = 1.0 - smoothstep(-soft, soft, s);\n  // Light falls off into the far side and fades deep into the lit side.\n  float spill = exp(-max(s, 0.0) / (0.05 + 0.18 * u_blur));\n  float depth = exp(-max(-s - 0.1, 0.0) / (0.35 + 0.45 * u_blur));\n  float amount = max(side * mix(0.3, 1.0, depth), spill * 0.7);\n  amount *= 0.86 + 0.18 * sheen;\n  // Depth of field: the fold sharpens near the middle of the frame.\n  amount *= 1.0 - 0.25 * smoothstep(0.6, 1.2, abs(x));\n\n  vec3 lab = labMix(u_bg, col, clamp(amount, 0.0, 1.0));\n  // The lip: bright on dark grounds, an ink crease on light ones.\n  float lipW = 0.02 + 0.06 * u_blur;\n  // The lip sits just inside the lit side, so it reads as light catching the\n  // fold rather than a line drawn on it.\n  float sl = s + 0.6 * lipW;\n  float lip = exp(-sl * sl / (lipW * lipW)) * (0.75 + 0.25 * sheen);\n  vec3 hot = vec3(min(1.0, paletteColor(0).x + 0.05), paletteColor(0).yz * 0.85);\n  vec3 ink = vec3(paletteColor(u_count - 1).x * 0.6, paletteColor(u_count - 1).yz);\n  lab = labMix(lab, mix(hot, ink, lightBg), clamp(lip * (0.22 + 0.05 * lightBg), 0.0, 1.0));\n\n  // A second, fainter fold behind, offset so the frame has depth.\n  float s2 = mistFold(q * vec2(0.8, 1.0) + vec2(0.7, -0.32 + lift), 4.0, 0.22);\n  float back = (1.0 - smoothstep(-0.25, 0.08 + 0.1 * u_blur, s2)) * exp(-max(-s2, 0.0) / 0.5);\n  back *= 1.0 - side;\n  lab = labMix(lab, ramp(0.55), clamp(back * 0.35 * (0.8 + 0.2 * sheen), 0.0, 1.0));\n\n  lab.x *= vignette(p, 0.25 * (1.0 - lightBg));\n  return filmGrade(lab);\n}\n\nvec3 oklabToLinear(vec3 lab) {\n  float l = lab.x + 0.3963377774 * lab.y + 0.2158037573 * lab.z;\n  float m = lab.x - 0.1055613458 * lab.y - 0.0638541728 * lab.z;\n  float s = lab.x - 0.0894841775 * lab.y - 1.2914855480 * lab.z;\n  l = l * l * l;\n  m = m * m * m;\n  s = s * s * s;\n  return vec3(\n    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,\n    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,\n    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s\n  );\n}\n\nvec3 linearToSrgb(vec3 c) {\n  c = clamp(c, 0.0, 1.0);\n  vec3 lo = c * 12.92;\n  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;\n  return mix(hi, lo, vec3(lessThanEqual(c, vec3(0.0031308))));\n}\n\nuint hashU(uint x) {\n  x ^= x >> 16;\n  x *= 0x7feb352du;\n  x ^= x >> 15;\n  x *= 0x846ca68bu;\n  x ^= x >> 16;\n  return x;\n}\n\nfloat hash01(uvec2 p, uint s) {\n  return float(hashU(p.x ^ hashU(p.y ^ hashU(s)))) / 4294967295.0;\n}\n\nconst float BAYER[16] = float[16](\n  0.0, 8.0, 2.0, 10.0,\n  12.0, 4.0, 14.0, 6.0,\n  3.0, 11.0, 1.0, 9.0,\n  15.0, 7.0, 13.0, 5.0\n);\n\nvoid main() {\n  vec2 px = vec2(u_tile.x + gl_FragCoord.x, u_tile.y + (u_tile.w - gl_FragCoord.y));\n  bool dither = u_dither.x > 0.5;\n  vec2 cell = floor(px / u_dither.y);\n  vec2 samplePx = dither ? (cell + 0.5) * u_dither.y : px;\n\n  vec2 uv = samplePx / u_full;\n  vec2 p = (samplePx - 0.5 * u_full) / min(u_full.x, u_full.y);\n  p.y = -p.y;\n  p = interact(p);\n\n  vec3 rgb = linearToSrgb(oklabToLinear(kindColor(p, uv)));\n\n  // Triangular, deterministic grain seeded by the frame. A trace stays on even\n  // at grain 0 to break up 8-bit banding.\n  uvec2 ip = uvec2(px);\n  uint frame = uint(u_frame);\n  float n = hash01(ip, frame * 2u + 1u) + hash01(ip, frame * 2u + 2u) - 1.0;\n  float lum = dot(rgb, vec3(0.2126, 0.7152, 0.0722));\n  float amp = u_grain * 0.2 * (0.55 + 0.9 * lum * (1.0 - lum)) + (dither ? 0.0 : 1.0 / 255.0);\n  rgb += n * amp;\n\n  if (dither) {\n    ivec2 b = ivec2(mod(cell, 4.0));\n    float threshold = (BAYER[b.y * 4 + b.x] + 0.5) / 16.0;\n    float steps = u_dither.z - 1.0;\n    rgb = floor(clamp(rgb, 0.0, 1.0) * steps + threshold) / steps;\n  }\n\n  outColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);\n}\n";

  // Tuned parameters from gradients.sh (preset: paper-crease)
  const PARAMS = {
    background: '#eeece8',
    blur: 0.65,
    colors: ['#6e8dff', '#a9b9ff', '#d9defa', '#1a1f4a'],
    dither: { cell: 3, enabled: false, levels: 8 },
    grain: 0.3,
    interaction: { pointer: 0.2, scroll: 0.15 },
    loopSeconds: 14,
    scale: 0.8,
    seed: 4,
    speed: 0.8,
    warp: 0.4
  };

  function srgbToLinear(c) {
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }

  function srgbToOklab(rgb) {
    const r = srgbToLinear(rgb[0]);
    const g = srgbToLinear(rgb[1]);
    const b = srgbToLinear(rgb[2]);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
    ];
  }

  function parseHex(hex) {
    let c = hex.replace('#', '').trim();
    if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
    const num = parseInt(c, 16);
    return [(num >> 16) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
  }

  function seedOffset(seed) {
    let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    h ^= h >>> 16;
    const x = (h & 0xffff) / 0xffff;
    const y = ((h >>> 16) & 0xffff) / 0xffff;
    return [x * 97 - 48.5, y * 97 - 48.5];
  }

  function loopVector(timeSeconds, loopSeconds, speed) {
    const wrapped = ((timeSeconds % loopSeconds) + loopSeconds) % loopSeconds;
    const phase = (2 * Math.PI * wrapped) / loopSeconds;
    const radius = speed * 0.6;
    return [Math.cos(phase) * radius, Math.sin(phase) * radius];
  }

  function grainFrame(frameIndex, loopSeconds, frameRate) {
    const period = Math.max(1, Math.round(loopSeconds * frameRate));
    return ((Math.floor(frameIndex) % period) + period) % period;
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const err = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error('Shader compile failed: ' + err);
    }
    return shader;
  }

  function init() {
    const canvas = document.getElementById('paper-crease-canvas');
    if (!canvas) return;

    const intro = document.getElementById('copilot-intro');
    let gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: true,
        antialias: false,
        depth: false,
        powerPreference: 'low-power',
        premultipliedAlpha: true,
        stencil: false
      });
    } catch (e) {
      console.warn('WebGL2 not available for Paper Crease:', e);
    }

    if (!gl) {
      canvas.style.display = 'none';
      if (intro) intro.classList.add('paper-crease-fallback');
      return;
    }

    let program = null;
    let vao = null;
    let buffer = null;
    let uniforms = {};

    try {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VS_SOURCE);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE);
      program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.bindAttribLocation(program, 0, 'a_position');
      gl.linkProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error('Program link failed: ' + gl.getProgramInfoLog(program));
      }
      console.log('[Paper Crease] WebGL2 shader compiled and linked successfully.');

      const uniformNames = [
        'u_full', 'u_tile', 'u_loop', 'u_seed', 'u_scale', 'u_warp',
        'u_blur', 'u_grain', 'u_frame', 'u_dither', 'u_colors',
        'u_count', 'u_bg', 'u_pointer', 'u_scroll'
      ];
      uniformNames.forEach(name => {
        uniforms[name] = gl.getUniformLocation(program, name);
      });

      buffer = gl.createBuffer();
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    } catch (err) {
      console.error('Failed to initialize WebGL2 Paper Crease:', err);
      canvas.style.display = 'none';
      if (intro) intro.classList.add('paper-crease-fallback');
      return;
    }

    const bgOklab = srgbToOklab(parseHex(PARAMS.background));
    const colorsOklab = PARAMS.colors.map(c => srgbToOklab(parseHex(c)));
    const palette = new Float32Array(18);
    for (let i = 0; i < 6; i++) {
      const c = colorsOklab[i] || [0, 0, 0];
      palette[i * 3] = c[0];
      palette[i * 3 + 1] = c[1];
      palette[i * 3 + 2] = c[2];
    }
    const seed = seedOffset(PARAMS.seed);

    let targetPointer = { x: 0.5, y: 0.5, strength: 0 };
    let currentPointer = { x: 0.5, y: 0.5, strength: 0 };
    let scrollVelocity = 0;
    let lastScrollY = window.scrollY || 0;
    let lastScrollTime = performance.now();

    window.addEventListener('pointermove', function(e) {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        targetPointer.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        targetPointer.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        targetPointer.strength = 1.0;
      }
    }, { passive: true });

    window.addEventListener('scroll', function() {
      const now = performance.now();
      const dt = Math.max(1, now - lastScrollTime);
      const sy = window.scrollY || 0;
      const dy = sy - lastScrollY;
      scrollVelocity += (dy / dt) * 8.0;
      scrollVelocity = Math.max(-10, Math.min(10, scrollVelocity));
      lastScrollY = sy;
      lastScrollTime = now;
    }, { passive: true });

    let width = 0;
    let height = 0;
    const maxDpr = 1.25;

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      if (w !== width || h !== height) {
        width = w;
        height = h;
        canvas.width = width;
        canvas.height = height;
      }
    }

    const resizeObserver = new ResizeObserver(() => resize());
    resizeObserver.observe(canvas);
    resize();

    
    // Listen for tab visibility to conserve CPU/GPU
    document.addEventListener('visibilitychange', function() {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = null;
        }
      } else {
        if (!animId && !reducedMotion) {
          animId = requestAnimationFrame(render);
        }
      }
    });

    canvas.addEventListener('webglcontextlost', function(e) {
      e.preventDefault();
      if (animId) cancelAnimationFrame(animId);
    }, false);

    let animId = null;
    let frameIndex = 0;
    const startTime = performance.now();
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render(now) {
      if (!canvas.isConnected || gl.isContextLost()) return;

      if (intro && (intro.hidden || intro.style.display === 'none' || getComputedStyle(intro).display === 'none')) {
        animId = requestAnimationFrame(render);
        return;
      }

      if (width === 0 || height === 0) {
        resize();
      }

      const elapsed = (now - startTime) / 1000;
      const timeSeconds = reducedMotion ? 0 : elapsed;

      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.1;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.1;
      currentPointer.strength += (targetPointer.strength - currentPointer.strength) * 0.08;
      targetPointer.strength *= 0.95;

      scrollVelocity *= 0.92;
      const smoothedScroll = Math.tanh(scrollVelocity * PARAMS.interaction.scroll) * 1.2;

      const loop = loopVector(timeSeconds, PARAMS.loopSeconds, PARAMS.speed);
      const frameSeed = grainFrame(frameIndex, PARAMS.loopSeconds, 60);

      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.bindVertexArray(vao);

      gl.uniform2f(uniforms.u_full, width, height);
      gl.uniform4f(uniforms.u_tile, 0, 0, width, height);
      gl.uniform2f(uniforms.u_loop, loop[0], loop[1]);
      gl.uniform2f(uniforms.u_seed, seed[0], seed[1]);
      gl.uniform1f(uniforms.u_scale, PARAMS.scale);
      gl.uniform1f(uniforms.u_warp, Math.min(1.6, PARAMS.warp + Math.abs(smoothedScroll) * 0.5));
      gl.uniform1f(uniforms.u_blur, PARAMS.blur);
      gl.uniform1f(uniforms.u_grain, PARAMS.grain);
      gl.uniform1f(uniforms.u_frame, frameSeed);
      gl.uniform3f(uniforms.u_dither, 0, 3, 8);
      gl.uniform3fv(uniforms.u_colors, palette);
      gl.uniform1i(uniforms.u_count, PARAMS.colors.length);
      gl.uniform3f(uniforms.u_bg, bgOklab[0], bgOklab[1], bgOklab[2]);
      gl.uniform3f(
        uniforms.u_pointer,
        currentPointer.x,
        currentPointer.y,
        currentPointer.strength * PARAMS.interaction.pointer
      );
      gl.uniform1f(uniforms.u_scroll, smoothedScroll);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);

      frameIndex++;
      if (!reducedMotion) {
        animId = requestAnimationFrame(render);
      }
    }

    animId = requestAnimationFrame(render);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
