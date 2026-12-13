import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

// The studio reflection is baked once and applied to this model only, so the
// white shell and black centre keep their shape under the red stage lights.
export async function loadController(renderer: T.WebGLRenderer) {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync("/models/dualsense.glb");
  const room = new RoomEnvironment(), pmrem = new T.PMREMGenerator(renderer);
  const studio = pmrem.fromScene(room,.03);
  room.dispose(); pmrem.dispose();
  scene.traverse(part => {
    if (!(part instanceof T.Mesh)) return;
    const material = part.material as T.MeshStandardMaterial;
    material.envMap = studio.texture;
    material.envMapIntensity = .55;
    if (material.name === "button") material.color.multiplyScalar(.42);
    if (material.name === "shell" || material.name === "back") material.color.multiplyScalar(.34);
  });
  return { object: scene, dispose: () => studio.dispose() };
}
