import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// The XR model stores sibling bones in tracking space. Turn them into finger
// chains, preserving the bind transforms, so each knuckle rotates its children.
export async function createHand() {
  const { scene } = await new GLTFLoader().loadAsync("/models/hand.glb");
  const mesh = scene.getObjectByProperty("isSkinnedMesh", true) as T.SkinnedMesh;
  const wrist = scene.getObjectByName("wrist")!;
  const hinge = (parent: T.Object3D, name: string) => {
    const bone = scene.getObjectByName(name)!;
    parent.attach(bone);
    const rest = bone.quaternion.clone();
    const inverse = bone.getWorldQuaternion(new T.Quaternion()).invert();
    const axisX = new T.Vector3(0, 0, 1).applyQuaternion(inverse);
    const axisZ = new T.Vector3(1, 0, 0).applyQuaternion(inverse);
    const axisY = new T.Vector3(0, -1, 0).applyQuaternion(inverse);
    return {
      bone,
      pose(curl: number, spread = 0, turn = 0) {
        bone.quaternion.copy(rest);
        bone.rotateOnAxis(axisZ, spread);
        bone.rotateOnAxis(axisY, turn);
        bone.rotateOnAxis(axisX, curl);
      }
    };
  };
  const fingers = ["index", "middle", "ring", "pinky"].map(name => {
    const prefix = name + "-finger-";
    const base = hinge(wrist, prefix + "metacarpal");
    const a = hinge(base.bone, prefix + "phalanx-proximal");
    const b = hinge(a.bone, prefix + "phalanx-intermediate");
    const c = hinge(b.bone, prefix + "phalanx-distal");
    const tip = hinge(c.bone, prefix + "tip");
    return { a, b, c, tip: tip.bone };
  });
  const thumb = hinge(wrist, "thumb-metacarpal");
  const thumbBase = hinge(thumb.bone, "thumb-phalanx-proximal");
  const thumbEnd = hinge(thumbBase.bone, "thumb-phalanx-distal");
  hinge(thumbEnd.bone, "thumb-tip");

  // Extend the wrist into a tapered forearm without adding a seam.
  const pos = mesh.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const arm = Math.max(0, (pos.getY(i) - 0.052) / 0.018);
    if (pos.getY(i)<-.025) {
      const n = mesh.geometry.attributes.normal;
      const thickness = T.MathUtils.smoothstep(-pos.getY(i),.025,.057)*.00175;
      pos.setXYZ(i,pos.getX(i)+n.getX(i)*thickness,pos.getY(i)+n.getY(i)*thickness,pos.getZ(i)+n.getZ(i)*thickness);
    }
    if (arm > 0) pos.setXYZ(i, (pos.getX(i) + 0.037) * (1 + arm * 0.42) - 0.037,
      pos.getY(i) + arm * arm * 0.24, (pos.getZ(i) - 0.009) * (1 + arm * 0.32) + 0.009);
  }
  mesh.frustumCulled = false;
  (mesh.material as T.Material).dispose();
  mesh.material = new T.ShaderMaterial({
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        vNormal = normalMatrix * objectNormal;
        vPosition = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
      }`,
    fragmentShader: `
      varying vec3 vNormal;
      varying vec3 vPosition;
      void main() {
        vec3 n = normalize(vNormal);
        float edge = 1. - abs(n.z);
        float light = dot(n,normalize(vec3(-.24,.82,.42)));
        float sky = smoothstep(-.53,.97,light);
        float shine = pow(max(dot(n, normalize(vec3(-.26,.60,.79))),0.), 15.);
        float glint = pow(max(dot(n, normalize(vec3(.61,.28,.79))),0.), 38.);
        float wrist = smoothstep(.04,.19,vPosition.y);
        vec3 base = mix(vec3(.13,.0005,.002),vec3(1.,.007,.002),sky);
        base += vec3(.46,.018,.008) * smoothstep(.45,1.,sky);
        base += vec3(1.,.26,.115) * shine + vec3(.94,.19,.08) * glint;
        base += pow(edge,2.1) * mix(vec3(.68,.074,.053),vec3(1.4,.69,.61), max(0.,-n.y));
        base += vec3(.45,.029,.016) * pow(max(-n.y,0.),4.);
        gl_FragColor = vec4(base * (1. - .93 * wrist),1.);
      }`
  });
  const pivot = new T.Group();
  const basis = new T.Group();
  basis.quaternion.setFromRotationMatrix(new T.Matrix4().set(
    0, 0, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1
  ));
  scene.position.set(.034, .002, -.009);
  basis.add(scene);
  pivot.add(basis);
  const tipPosition = new T.Vector3();
  return {
    object: pivot,
    shape(curls: number[], spread: number, thumbCurl: number) {
      for (let i = 0; i < fingers.length; i++) {
        const {a,b,c} = fingers[i], curl = curls[i];
        a.pose(curl * .97, (.135 - .09 * i) * spread + .135 * Math.min(1,curl));
        b.pose(curl * 1.34);
        c.pose(curl * .8);
      }
      thumb.pose(.24 * thumbCurl, -.12 * thumbCurl, .39 * thumbCurl);
      thumbBase.pose(.12 * thumbCurl, .05, .75 * thumbCurl);
      thumbEnd.pose(0, .04, .55 * thumbCurl);
    },
    pose(pointing: number, reach: number) {
      for (let i = 0; i < fingers.length; i++) {
        const {a,b,c} = fingers[i];
        const curl = i === 0 ? pointing * 0.105 + reach * 0.21 : pointing + reach * (0.34 + i * 0.17);
        a.pose(curl * .97, (.135 - .09 * i) * (1 - pointing) + (i === 0 ? .146 : .131) * pointing);
        b.pose(curl * 1.34);
        c.pose(curl * .66);
      }
      thumb.pose(.24 * pointing, -.12 * pointing, .39 * pointing + .13 * reach);
      thumbBase.pose(.12 * pointing, .05, .75 * pointing + .32 * reach);
      thumbEnd.pose(0, .04, .55 * pointing + .26 * reach);
    },
    pointAt(x: number, y: number) {
      fingers[0].tip.getWorldPosition(tipPosition);
      pivot.position.x += x - tipPosition.x;
      pivot.position.y += y - tipPosition.y;
    },
    dispose() { mesh.geometry.dispose(); (mesh.material as T.Material).dispose(); mesh.skeleton.dispose(); }
  };
}
