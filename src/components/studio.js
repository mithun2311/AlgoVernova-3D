import * as THREE from 'three';

export function disposeSceneObjects(group) {
  const resources = new Set();
  group.traverse(({ geometry, material }) => {
    if (geometry) resources.add(geometry);
    for (const mat of [].concat(material || [])) {
      resources.add(mat);
      for (const property of Object.values(mat)) {
        if (property?.isTexture) resources.add(property);
      }
    }
  });
  resources.forEach(resource => resource.dispose());
}

// Keep the viewport in sync with CSS layout changes, including expanded mode.
export function observeViewport(container, camera, renderer, fov) {
  const resize = () => {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.fov = fov(camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();
  return observer;
}

export function createFloor(scene) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#071425';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#365b78';
  ctx.fillRect(126, 0, 4, 256);
  ctx.fillRect(0, 126, 256, 4);
  ctx.fillStyle = '#567291';
  ctx.fillRect(124, 124, 8, 8);
  const grid = new THREE.CanvasTexture(canvas);
  grid.colorSpace = THREE.SRGBColorSpace;
  grid.wrapS = grid.wrapT = THREE.RepeatWrapping;
  grid.repeat.set(72, 72);
  grid.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(62, 62),
    new THREE.MeshStandardMaterial({ map: grid, metalness: 0.19, roughness: 0.76, transparent: true, opacity: 0.34, depthWrite: false }));
  floor.rotation.set(-Math.PI / 2, 0, Math.PI / 5);
  floor.position.y = -0.72;
  floor.receiveShadow = true;
  scene.add(floor);
  scene.fog = new THREE.Fog(0x0a1526, 16, 33);
}

export function contactGlow() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.45, '#ffffff85');
  glow.addColorStop(1, '#ffffff00');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}
