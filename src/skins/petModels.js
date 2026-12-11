import { AnimationMixer, Object3D } from 'three';

const PETS = {
  cat: { file: 'tabby.glb', scale: 2.4, nose: 0.065 },
  puppy: { file: 'beagle.glb', scale: 2.05, nose: 0.09 },
};

function disposeModel(model) {
  const resources = new Set();
  model.traverse(({ geometry, material, skeleton }) => {
    if (geometry) resources.add(geometry);
    if (skeleton) resources.add(skeleton);
    for (const mat of [].concat(material || [])) {
      resources.add(mat);
      for (const value of Object.values(mat)) if (value?.isTexture) resources.add(value);
    }
  });
  resources.forEach(resource => resource.dispose());
}

export function createPetModel(actor, id) {
  const config = PETS[id];
  const fallback = [...actor.body.children];
  let requested = false;
  let disposed = false;
  let model, mixer, bones, rest, paw, nose, action;
  const clips = new Map();

  async function load() {
    requested = true;
    try {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
      if (disposed) return;
      const gltf = await new GLTFLoader().loadAsync(import.meta.env.BASE_URL + 'actors/' + config.file);
      if (disposed) {
        disposeModel(gltf.scene);
        return;
      }
      model = gltf.scene;
      model.scale.setScalar(config.scale);
      model.traverse(node => {
        if (!node.isMesh) return;
        node.castShadow = true;
        node.receiveShadow = true;
      });
      mixer = new AnimationMixer(model);
      for (const clip of gltf.animations) clips.set(clip.name, mixer.clipAction(clip));
      bones = Object.fromEntries(['Head', 'Neck1', 'Neck2', 'Front_Upper_L', 'Front_Upper_R', 'Front_Lower_L', 'Front_Lower_R']
        .map(name => [name, model.getObjectByName(name)]));
      rest = Object.fromEntries(Object.entries(bones).map(([name, bone]) => [name, bone.quaternion.clone()]));
      paw = {};
      for (const side of ['L', 'R']) {
        paw[side] = new Object3D();
        paw[side].position.set(0, 0, 0.015);
        model.getObjectByName('Front_Paw_' + side).add(paw[side]);
      }
      nose = new Object3D();
      nose.position.set(0, -0.009, config.nose);
      bones.Head.add(nose);
      actor.body.add(model);
      for (const node of fallback) node.visible = false;
    } catch (error) {
      if (!disposed) console.warn('Could not load the detailed ' + id + ' model.', error);
    }
  }

  return {
    update(dt, motion = 'Idle', contact = null) {
      if (!requested) void load();
      if (!model || !bones || !paw || !nose) return;
      const next = clips.get(motion) || clips.get('Idle');
      if (next !== action) {
        action?.fadeOut(0.13);
        next.reset().fadeIn(action ? 0.13 : 0).play();
        action = next;
      }
      for (const [name, bone] of Object.entries(bones)) bone.quaternion.copy(rest[name]);
      mixer.update(dt);
      if (!contact || contact.grip <= 0) return;

      const { side, grip } = contact;
      if (id === 'cat') {
        bones['Front_Upper_' + side].rotateX(-0.84 * grip);
        bones['Front_Lower_' + side].rotateX(-0.38 * grip);
        bones.Head.rotateX(0.16 * grip);
        return paw[side];
      }
      bones.Neck1.rotateX(0.3 * grip);
      bones.Neck2.rotateX(0.16 * grip);
      bones.Head.rotateX(0.12 * grip);
      return nose;
    },
    dispose() {
      disposed = true;
      if (!model) return;
      mixer.stopAllAction();
      mixer.uncacheRoot(model);
      model.removeFromParent();
      disposeModel(model);
    },
  };
}
