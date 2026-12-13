// Render the gloved hand and props to a transparent buffer first. Refraction
// samples that live buffer and a separate stroke mask, both in screen space.
export const vertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy,0.,1.);
}`;

export const fragment = `
varying vec2 vUv;
uniform sampler2D uWorld, uIce, uTrail;
uniform float uTime, uAspect, uMelt, uProgress, uCharge, uBurst, uSpeed;
uniform vec2 uCenter;
uniform vec3 uSky, uGlow;

float grain(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * .1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec4 world(vec2 uv) {
  vec4 m = texture2D(uWorld,uv);
  return vec4(pow(max(vec3(0.),m.rgb),vec3(.4545)),m.a);
}
void main(){
  vec2 ratio = vec2(uAspect, 1.);
  vec2 p = (vUv - .5) * ratio;
  vec2 iceUV = .5 + p / vec2(1.778,1.) / max(1., uAspect/1.778);
  float ice = texture2D(uIce,iceUV).r;
  float film = grain(gl_FragCoord.xy + floor(uTime * 12.) * .41) - .5;
  float vignette = length(vUv - .5);
  vec3 col;
  if (uMelt < 1.) {
    float small = min(1., uAspect * 1.62);
    float m = texture2D(uIce, iceUV * .48 + vec2(.05,.32)).r;
    vec2 offset = vec2(ice - .395,m - .395);
    float draw = texture2D(uTrail,vUv + offset * .037 / ratio).a;
    float origin = length((vUv - uCenter) * ratio) + (ice + m - .8) * .14;
    float diffusion = uMelt * (length(ratio) + .1) - .085 - origin;
    float melted = smoothstep(-.01,.02,diffusion);
    float mask = smoothstep(.415,.50,draw);
    float clear = max(mask,melted);
    float rim = exp(-abs(draw - .448) * 23.) * 1.15 + exp(-abs(draw - .448) * 8.) * .51;
    rim *= 1. - melted;
    rim += (exp(-abs(diffusion) * 40.) + exp(-abs(diffusion) * 14.)) * smoothstep(.0,.12,uMelt);
    float fire = 1. - smoothstep(.08,1.5,length(vec2((vUv.x-.5)*1.17,(vUv.y+.28))));
    vec3 inside = mix(vec3(.046,.008,.015),vec3(.92,.038,.022),fire * fire);
    vec3 frost = mix(vec3(.037,.031,.038),vec3(.91,.073,.05),pow(fire,2.8));
    frost += vec3(1.,.79,.74) * (ice - .338) * .83 + vec3(.58,.22,.21) * (m - .35);
    frost = max(frost,vec3(.018,.008,.009));
    vec2 d = offset * vec2(.126,.097) * small * (1. - clear) / ratio;
    vec4 hand = world(vUv + d);
    vec4 soft = world(vUv - d * .54);
    hand = mix(hand,soft,.23 * (1. - clear));
    vec3 face = mix(frost,inside,clear);
    col = mix(face,hand.rgb,hand.a * (.89 + clear * .11));
    col += hand.a * (1. - clear) * (frost * .21 + .014);
    col += vec3(1.,.83,.72) * rim;
    // The tip traces one circuit, with a soft, tapered tail.
    float a = mod(atan(p.x,p.y) - uTime * 2.32 + 6.283185,6.283185);
    float r = .2 * small;
    float delta = abs(length(p) - r) / small;
    float tail = pow(a / 6.283185, 2.15) * .87;
    float line = (1. - smoothstep(.005,.014,delta)) * tail;
    vec2 head = vec2(sin(uTime*2.32),cos(uTime*2.32)) * r;
    float h = length(p - head) / small;
    float guide = max(line,1. - smoothstep(.008,.011,h));
    col = mix(col,vec3(1.,.99,.98),guide * (1. - smoothstep(.0,.14,uMelt)));
    col += vec3(1.,.71,.63) * (.15 * exp(-delta*90.) * tail + .36*exp(-h*72.)) * (1. - smoothstep(.0,.14,uMelt));
    col = mix(col, vec3(1.,.94,.88), smoothstep(.38,.76,uMelt));
    col *= 1. - .97 * smoothstep(.74,1.,uMelt);
  } else {
    float radius = length(p);
    float halo = exp(-radius * 3.6);
    vec3 bg = uSky + uGlow * (halo + .31 * exp(-length(p+vec2(0.,.55))*2.5));
    vec4 objs = world(vUv);
    // Fast scrolling splits colour outward from the centre.
    vec2 split = (vUv - .5) * uSpeed * .022;
    vec4 outer = world(vUv + split), inner = world(vUv - split);
    objs = vec4(outer.r,objs.g,inner.b,max(objs.a,max(outer.a,inner.a)*min(1.,abs(uSpeed)*2.)));
    col = mix(bg,objs.rgb,objs.a);
    // Soft bloom on bright edges against the dark scenes.
    vec2 stride = vec2(.004) / ratio;
    vec3 light = texture2D(uWorld,vUv+stride).rgb + texture2D(uWorld,vUv-stride).rgb;
    stride.x = -stride.x;
    light += texture2D(uWorld,vUv+stride).rgb + texture2D(uWorld,vUv-stride).rgb;
    col += light * .049;
    col *= 1. - .56 * vignette * vignette;
    col += vec3(.51,.025,.008) * uCharge * .55 * (.3+radius);
    col += vec3(1.,.65,.39) * uBurst * (.24 + .95 * halo);
    if (uProgress > 78. && uProgress < 93.) {
      float centerLight = smoothstep(78.,84.,uProgress)*(1.-smoothstep(88.,93.,uProgress));
      col += vec3(1.,.41,.32) * centerLight * (.06 / (.005+radius));
    }
  }
  gl_FragColor = vec4(col + film * .038,1.);
}`;
