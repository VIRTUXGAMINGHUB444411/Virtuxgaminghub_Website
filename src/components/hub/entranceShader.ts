export const entranceVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.995, 1.0);
  }
`;

export const entranceFragment = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform float uAspect;
  uniform float uCharge;

  float hash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0)), u.x), u.y);
  }
  float haze(vec2 p) {
    return noise(p) * 0.55 + noise(p * 2.08) * 0.25 + noise(p * 4.19) * 0.14 + noise(p * 8.35) * 0.06;
  }
  void main() {
    vec2 uv = vUv - 0.5;
    uv.x *= uAspect;
    float time = uTime * 0.055;
    float radius = length(uv * vec2(1.0, 1.08));
    float angle = atan(uv.y, uv.x);
    float cloud = haze(uv * 5.0 + vec2(time * 0.8, -time * 0.4));
    float turbulent = haze(uv * 10.2 + vec2(cloud * 4.0 - time, cloud * 2.0 + time));
    float sides = smoothstep(0.16, 0.76, radius);
    float veil = pow(max(0.0, turbulent), 2.8) * (0.35 + sides);
    float contours = radius + turbulent * 0.04 + sin(angle * 7.0 + time) * 0.011;
    float ribbon = pow(max(0.0, cos(contours * 55.0 - time * 0.7 + cloud * 3.7)), 31.0)
      * smoothstep(0.48, 0.91, turbulent) * smoothstep(0.16, 0.35, radius);
    float soot = hash(gl_FragCoord.xy * 0.7 + floor(uTime * 18.0)) - 0.5;
    float charge = exp(-abs(radius - (0.16 + uCharge * 0.61)) * 13.0) * uCharge;
    vec3 black = vec3(0.018, 0.012, 0.013);
    vec3 shadow = vec3(0.164, 0.022, 0.027) * veil;
    vec3 red = vec3(0.47, 0.057, 0.067) * (ribbon * (0.35 + uCharge * 0.7) + charge * 0.22);
    float vignette = 1.0 - smoothstep(0.58, 1.45, radius) * 0.6;
    gl_FragColor = vec4((black + shadow + red + soot * 0.026) * vignette, 1.0);
  }
`;
