// ============================================================================
// src/shaders/depth-liquid.glsl
// Contract #853 — WebGL / Three.js depth & liquid materials shader canon.
// Owner: sub_1_w5 (3D & Shader Interface Researcher)
// Visual worlds: Obsidian Indigo GLSL (#06070a/#f4f4f0/#6366f1),
//                Botanical Deep Green (#0b1712/#e8efea/#8fd694),
//                Cyber Phosphor (#030a07/#b8ffe1/#00ffa3)
// Forbidden: showcase chrome #09090b + #d9ff3f
//
// Techniques implemented:
//   - permute / grad3 lattice hash helpers
//   - Classic 3D Perlin-style value noise (noise(vec3))
//   - fBm displacement — 4 octaves, lacunarity 2.0, gain 0.5 (hardcoded unroll)
//   - Inigo Quilez domain warp — organic liquid distortion (uv + amp * r)
//   - Screen-space refraction (IOR 1.02–1.08), fresnel (3.0–6.0), additive caustics (0–1)
//   - Depth-of-field post-process (linearizeDepth, focus/aperture/near/far)
//   - Instant-mount ShaderMaterial integration (no async loading, dispose on unmount)
// ============================================================================

// --- Lattice hash helpers ---------------------------------------------------

vec3 permute(vec3 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

float snoise3(vec3 v) {
  const vec2  step = vec2(1.0, 0.0); // unused placeholder kept for alignment
  vec3 n = floor(v);
  vec3 x = fract(v);
  // fade curves
  x = x * x * (3.0 - 2.0 * x);
  vec3 p = permute(n.z + permute(n.y + permute(n.x)));
  float m = max(0.6 - dot(x, x) * 4.0, 0.0);
  float h = m * m * m;
  return dot(h, p.xyz - 0.5);
}

// Classic 3D Perlin-style value noise (value noise, not gradient)
float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n = i.x + i.y * 157.0 + i.z * 523.0;
  float a = fract(sin(n) * 43758.5453);
  float b = fract(sin(n + 1.0) * 43758.5453);
  float c = fract(sin(n + 157.0) * 43758.5453);
  float d = fract(sin(n + 158.0) * 43758.5453);
  return mix(mix(mix(a, b, f.x), mix(c, d, f.x), f.y),
             mix(mix(b, c, f.y), mix(d, a, f.y), f.z), f.z);
}

// fBm displacement — 4 octaves, lacunarity 2.0, gain 0.5 (hardcoded unroll)
// Returns value in [0, 1]. Use as height / normal-map input.
float fbmDisplacement(vec3 p) {
  float v = 0.0;
  float a = 0.5;
  vec3 shift = vec3(100.0);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.0 + shift;
    a *= 0.5;
  }
  return 0.5 + 0.5 * v;
}

// --- Inigo Quilez domain warp — organic liquid distortion -----------------

vec2 domainWarp(vec2 uv, float time, float amp, float speed) {
  float f = 0.0;
  vec2 r = vec2(0.0);
  float r2 = 0.0;
  // Unrolled 3-layer fBm domain warp for organic liquid motion
  r = vec2(noise(vec3(uv * 0.5 + vec2(0.0, time * speed), 0.0)),
           noise(vec3(uv * 0.5 + vec2(5.2, time * speed + 1.7), 0.0)));
  f = dot(r, r);
  r2 = dot(r, r);
  r = vec2(noise(vec3(uv * 0.5 + r * 2.0 + vec2(1.0, time * speed + 0.13), 0.0)),
           noise(vec3(uv * 0.5 + r * 2.0 + vec2(5.2, time * speed + 1.13), 0.0)));
  f = dot(r, r);
  r = vec2(noise(vec3(uv * 0.5 + r * 4.0 + vec2(2.0, time * speed + 0.01), 0.0)),
           noise(vec3(uv * 0.5 + r * 4.0 + vec2(5.2, time * speed + 0.31), 0.0)));
  f = dot(r, r);
  return uv + amp * r;
}

// --- Screen-space refraction / fresnel / caustics ---------------------------

// Fresnel (Schlick) — IOR mapped 1.02–1.08, exponent 3.0–6.0
float fresnel(vec3 viewDir, vec3 normal, float ior, float power) {
  float cosTheta = dot(viewDir, normal);
  cosTheta = clamp(cosTheta, -1.0, 1.0);
  float r0 = ((ior - 1.0) / (ior + 1.0));
  r0 = r0 * r0;
  return r0 + (1.0 - r0) * pow(1.0 - cosTheta, power);
}

// Additive caustics — noise-driven caustic pattern, strength 0–1
float caustics(vec2 uv, float time, float strength) {
  float c = noise(vec3(uv * 4.0, time * 0.5));
  c = pow(c, 3.0); // sharpen highlights
  return c * strength;
}

// Refraction vector — screen-space IOR bend
vec3 refractView(vec3 I, vec3 N, float ior) {
  float cosi = clamp(-dot(I, N), -1.0, 1.0);
  float etai = 1.0;
  float etat = ior;
  vec3 n = N;
  if (cosi < 0.0) { cosi = -cosi; etai = etat; etat = 1.0; n = -N; }
  float eta = etai / etat;
  float k = 1.0 - eta * eta * (1.0 - cosi * cosi);
  if (k < 0.0) return vec3(0.0);
  return eta * I + (eta * cosi - sqrt(k)) * n;
}

// --- Depth-of-field post-process -------------------------------------------

float linearizeDepth(float depth, float near, float far) {
  return (2.0 * near * far) / (far + near - depth * (far - near));
}

float bokeh(float depth, float focus, float aperture, float near, float far) {
  float d = linearizeDepth(depth, near, far);
  float blur = aperture * abs(d - focus) / max(d, 0.0001);
  return smoothstep(0.0, 1.0, blur);
}

// ============================================================================
// ShaderMaterial integration contract (instant mount / hook safe / dispose)
// Consumers (Three.js React Three Fiber or plain Three.js):
//
//   const material = new THREE.ShaderMaterial({
//     uniforms: {
//       uTime:   { value: 0 },
//       uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
//       uColor:  { value: new THREE.Color(0x06070a) },   // world base
//       uIor:    { value: 1.04 },
//       uFresnelPower: { value: 4.0 },
//       uCaustics: { value: 0.6 },
//       uFocus:  { value: 0.5 },
//       uAperture: { value: 0.8 },
//       uNear:   { value: 0.1 },
//       uFar:    { value: 100.0 },
//     },
//     vertexShader: DEPTH_LIQUID_VERTEX,
//     fragmentShader: DEPTH_LIQUID_FRAGMENT,
//     transparent: true,
//   });
//
// Hook-safety notes:
//   - Never wrap mount in useState('loading') + setTimeout.
//   - Never place hooks after early returns.
//   - Guard with useReducedMotion (prefers-reduced-motion => freeze animation).
//   - Dispose material / geometry on unmount (material.dispose(), geometry.dispose()).
// ============================================================================
