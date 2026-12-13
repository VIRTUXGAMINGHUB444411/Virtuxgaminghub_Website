import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { clamp, smooth } from "./timeline";

// Lens measurements from the GLB, in meters. The inner face points toward -Z.
const modelScale = 14.8;
const visorOffset = .44;
const lensCenter = new THREE.Vector3(.032 * modelScale, .003 * modelScale, visorOffset - .006 * modelScale);
const lensRadius = .020 * modelScale;
const lensEdge = lensCenter.clone().add(new THREE.Vector3(lensRadius, 0, 0));

export async function loadHeadset() {
  const { scene } = await new GLTFLoader().loadAsync("/models/vr-headset.glb");
  const materials = new Set<THREE.MeshStandardMaterial>();
  const textures = new Set<THREE.Texture>();
  const geometries = new Set<THREE.BufferGeometry>();
  const straps = new Set<THREE.MeshStandardMaterial>();
  const strapParts = new Set<THREE.Mesh>();

  scene.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    const material = object.material as THREE.MeshStandardMaterial;
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) textures.add(value);
    }
    materials.add(material);
    material.envMapIntensity = .38;
    if (material.name === "Facial interface foam") material.color.multiplyScalar(.3);
    if (material.name === "Shell, white plastic") material.color.setRGB(.035, .033, .036);
    if (material.name === "Lens (multicoated)") {
      material.color.setRGB(.2, .02, .03);
      material.metalness = .5;
    }
    // The camera passes inside the headband on its way to the eyepiece.
    if (object.name.includes("Head_strap") || object.parent?.name.includes("Rear_pad")) {
      const strap = material.clone();
      strap.transparent = true;
      strap.depthWrite = false;
      object.material = strap;
      straps.add(strap);
      strapParts.add(object);
      materials.add(strap);
    }
  });

  scene.scale.setScalar(modelScale);
  scene.rotation.y = Math.PI;
  scene.position.z = visorOffset;

  return {
    scene, straps, strapParts,
    dispose() {
      geometries.forEach(geometry => geometry.dispose());
      materials.forEach(material => material.dispose());
      textures.forEach(texture => texture.dispose());
    },
  };
}

// The lit display behind each eyepiece: a red field, a hot slanted reflection and small glints.
const glowShader = {
  vertexShader: `
    varying vec2 p;
    void main() {
      p = position.xy / ${lensRadius.toFixed(4)};
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
    }`,
  fragmentShader: `
    varying vec2 p;
    uniform float power, time;
    float spot(vec2 at, float size) { return exp(-dot(p - at, p - at) / (size * size)); }
    void main() {
      float r = length(p);
      vec3 color = mix(vec3(.62, .035, .04), vec3(.15, .0, .025), smoothstep(.1, 1., r));
      color += vec3(.9, .1, .05) * pow(smoothstep(.45, 1., r), 3.) * .55;
      vec2 q = mat2(.94, .34, -.34, .94) * (p - vec2(-.12 + sin(time * .9) * .03, .24));
      float bar = exp(-pow(q.x / .13, 4.) - pow(q.y / .46, 4.));
      float halo = exp(-pow(q.x / .34, 2.) - pow(q.y / .68, 2.));
      color += vec3(1., .9, .86) * bar * 1.5 + vec3(1., .16, .1) * halo * .75;
      color += vec3(1., .42, .12) * (spot(vec2(.42, -.36), .1) + spot(vec2(.28, -.6), .07) + spot(vec2(-.3, -.56), .08));
      color += vec3(1., .2, .42) * spot(vec2(.46, .34), .13);
      gl_FragColor = vec4(color * power, (1. - smoothstep(.93, 1., r)) * power);
    }`,
};

export function mountHeadset(canvas: HTMLCanvasElement, model: Awaited<ReturnType<typeof loadHeadset>>) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.5;

  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .02);
  room.dispose();
  pmrem.dispose();

  const scene = new THREE.Scene();
  scene.environment = environment.texture;
  const camera = new THREE.PerspectiveCamera(34, 1, .025, 35);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x1a0508, .35));

  const studio = new THREE.DirectionalLight(0xfff6f2, 2.4);
  studio.position.set(-2, 6, 1.5);
  const rim = new THREE.DirectionalLight(0xff3a2c, 1.5);
  rim.position.set(4, 1.5, -3);
  scene.add(studio, rim);

  const headset = new THREE.Group();
  headset.add(model.scene);
  scene.add(headset);

  const glow = new THREE.ShaderMaterial({
    ...glowShader, uniforms: { power: { value: 0 }, time: { value: 0 } },
    transparent: true, depthWrite: false, toneMapped: false,
  });
  const disc = new THREE.CircleGeometry(lensRadius, 48);
  for (const side of [-1, 1]) {
    const lens = new THREE.Mesh(disc, glow);
    lens.position.set(lensCenter.x * side, lensCenter.y, lensCenter.z + .035);
    headset.add(lens);
  }
  const lensLight = new THREE.PointLight(0xff2a1c, 0, 3);
  lensLight.position.set(0, lensCenter.y, lensCenter.z + .45);
  headset.add(lensLight);

  let width = 0;
  let height = 0;
  const target = new THREE.Vector3();
  const projectedCenter = new THREE.Vector3();
  const projectedEdge = new THREE.Vector3();

  return {
    draw(time: number, progress: number) {
      if (width !== canvas.clientWidth || height !== canvas.clientHeight) {
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        if (!width || !height) return;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
      }
      // Side profile, swing round to the eyepieces, then dive through the right lens.
      const turn = smooth(.1, .68, progress);
      const power = smooth(.26, .62, progress);
      const approach = smooth(.3, .8, progress);
      const align = smooth(.62, .86, progress);
      const dive = clamp((progress - .66) / .32) ** 2.4;
      const idle = 1 - turn;
      // The head strap lifts over the camera on its way past.
      const lift = smooth(.16, .5, progress) * (1 - smooth(.6, .84, progress));
      headset.position.set(-1.15 * idle, Math.sin(time * 1.5) * .05 * idle - .55 * lift, 0);
      headset.rotation.set(
        .1 * idle - lift * .68,
        1.5 * idle + Math.sin(time * 1.1) * .05 * idle,
        Math.sin(time * .9) * .02 * idle);
      glow.uniforms.power.value = power;
      glow.uniforms.time.value = time;
      lensLight.intensity = power * .45;
      const bandOpacity = 1 - smooth(.6, .72, progress);
      model.straps.forEach(material => { material.opacity = bandOpacity; });
      model.strapParts.forEach(part => { part.visible = bandOpacity > 0; });
      // Narrow screens need more room, most of all for the full-length profile.
      const distance = THREE.MathUtils.lerp(7.4 * Math.max(1, 1.36 / camera.aspect),
        4.8 * Math.max(1, 1.12 / camera.aspect), approach);
      camera.position.set(lensCenter.x * align, lensCenter.y * align,
        THREE.MathUtils.lerp(distance, lensCenter.z + .12, dive));
      target.set(lensCenter.x * align, lensCenter.y * align, 0);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      headset.updateMatrixWorld();
      renderer.render(scene, camera);

      projectedCenter.copy(lensCenter).applyMatrix4(headset.matrixWorld).project(camera);
      projectedEdge.copy(lensEdge).applyMatrix4(headset.matrixWorld).project(camera);
      return {
        x: (projectedCenter.x + 1) * width / 2,
        y: (1 - projectedCenter.y) * height / 2,
        radius: Math.abs(projectedEdge.x - projectedCenter.x) * width / 2,
      };
    },
    dispose() {
      model.dispose();
      glow.dispose();
      disc.dispose();
      environment.dispose();
      renderer.dispose();
    },
  };
}
