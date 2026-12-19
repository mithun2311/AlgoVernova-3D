import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';

/* =====================================================================
   AlgoVernova 3D actors - v4 (Photorealistic Reference-Matched Models)
   1. Spider-Man: Insomniac Advanced Suit (crimson/navy, large white
      spider emblem, sculpted black-rimmed reflective lenses, hex weave)
   2. Cat: Ginger/Orange Tabby Kitten (warm striped tabby coat, cream
      muzzle & chest bib, hazel slit-pupil eyes, smooth lofted tail)
   3. Dog: Tricolor Beagle (black saddle, warm tan head & floppy ears,
      white blaze, white legs & chest, upward-curved white-tipped tail)
   ===================================================================== */

const lerp = THREE.MathUtils.lerp;

function ell(rx, ry, rz, mat, w = 28, h = 20) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, w, h), mat);
  m.scale.set(rx, ry, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function taper(rTop, rBot, len, mat, bulge = 0.1, seg = 18) {
  const pts = [new THREE.Vector2(0.0005, len / 2)];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const r = lerp(rTop, rBot, t) * (1 + bulge * Math.sin(Math.PI * Math.min(1, t * 1.1)));
    pts.push(new THREE.Vector2(r, len / 2 - t * len));
  }
  pts.push(new THREE.Vector2(0.0005, -len / 2));
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, seg), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

function latheBody(profile, mat, seg = 36) {
  const m = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg),
    mat
  );
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Smooth variable-radius lofted tube along a 3D curve (replaces bumpy sphere chains!)
function loftCurve(points, rStart, rEnd, mat, { tubularSegs = 28, radialSegs = 14, rCurve } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = rCurve ? rCurve(t) : lerp(rStart, rEnd, t);

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      const vx = p.x + r * (cos * N.x + sin * B.x);
      const vy = p.y + r * (cos * N.y + sin * B.y);
      const vz = p.z + r * (cos * N.z + sin * B.z);
      positions.push(vx, vy, vz);
      uvs.push(j / radialSegs, t);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function thinTube(points, radius, mat, seg = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, radius, 6, false), mat);
}

// Short strands follow the coat pattern and break up the smooth mesh silhouette.
function addCoatStrands(mesh, count, length, flow) {
  let seed = 2147;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const sampler = new MeshSurfaceSampler(mesh).setRandomGenerator(random).build();
  mesh.updateMatrix();
  const normals = new THREE.Matrix3().getNormalMatrix(mesh.matrix);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  const tip = new THREE.Vector3();
  const uv = new THREE.Vector2();
  const color = new THREE.Color();
  const texture = mesh.material.map;
  texture.updateMatrix();
  const canvas = texture.image;
  const colors = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const positions = new Float32Array(count * 6);
  const strands = new Float32Array(count * 6);
  for (let i = 0; i < count; i++) {
    sampler.sample(p, n, undefined, uv);
    texture.transformUv(uv);
    const pixel = (Math.min(canvas.height - 1, Math.floor(uv.y * canvas.height)) * canvas.width +
      Math.min(canvas.width - 1, Math.floor(uv.x * canvas.width))) * 4;
    color.setRGB(colors[pixel] / 255, colors[pixel + 1] / 255, colors[pixel + 2] / 255, THREE.SRGBColorSpace);
    p.applyMatrix4(mesh.matrix);
    n.applyNormalMatrix(normals);
    const strandLength = length * (0.55 + random() * 0.75);
    tip.copy(p).addScaledVector(n, strandLength).addScaledVector(flow, strandLength * 0.75);
    p.toArray(positions, i * 6);
    tip.toArray(positions, i * 6 + 3);
    color.multiplyScalar(0.58).toArray(strands, i * 6);
    color.multiplyScalar(1.65).toArray(strands, i * 6 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(strands, 3));
  mesh.parent.add(new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.46 })));
}

// ---------- procedural textures ----------
function canvasTex(size, draw, repeat = 1, isColor = true) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 4;
  return t;
}

function drawWebLines(ctx, s, lineStyle, lw) {
  ctx.strokeStyle = lineStyle;
  ctx.lineWidth = lw;
  ctx.lineCap = 'round';
  const cx = s / 2;
  const cy = s / 2;
  const spokes = 12;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * s, cy + Math.sin(a) * s);
    ctx.stroke();
  }
  for (let r = s * 0.055; r < s * 0.78; r += s * 0.068) {
    ctx.beginPath();
    for (let i = 0; i <= spokes; i++) {
      const a = (i / spokes) * Math.PI * 2;
      const aMid = ((i - 0.5) / spokes) * Math.PI * 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.quadraticCurveTo(cx + Math.cos(aMid) * r * 0.88, cy + Math.sin(aMid) * r * 0.88, x, y);
    }
    ctx.stroke();
  }
}

function drawHexWeave(ctx, s, alpha = 0.09) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 1;
  const step = 10;
  for (let y = 0; y < s; y += step) {
    for (let x = 0; x < s; x += step) {
      const ox = ((y / step) % 2) * (step * 0.5);
      ctx.strokeRect(x + ox, y, step * 0.7, step * 0.7);
    }
  }
  ctx.restore();
}

function spiderRedTextures(repeat = 1.5) {
  const map = canvasTex(512, (ctx, s) => {
    const g = ctx.createRadialGradient(s * 0.42, s * 0.35, 20, s / 2, s / 2, s * 0.72);
    g.addColorStop(0, '#e3272e');
    g.addColorStop(0.65, '#c41620');
    g.addColorStop(1, '#8f0d15');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    drawHexWeave(ctx, s, 0.1);
    drawWebLines(ctx, s, 'rgba(12,12,16,0.9)', 2.4);
  }, repeat, true);

  const bump = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    drawHexWeave(ctx, s, 0.16);
    drawWebLines(ctx, s, '#181818', 3.4);
  }, repeat, false);
  return { map, bump };
}

function spiderBlueTextures(repeat = 2.0) {
  const map = canvasTex(512, (ctx, s) => {
    const g = ctx.createRadialGradient(s * 0.45, s * 0.35, 20, s / 2, s / 2, s * 0.75);
    g.addColorStop(0, '#1e3f7a');
    g.addColorStop(1, '#0c1c3d');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    drawHexWeave(ctx, s, 0.14);
  }, repeat, true);

  const bump = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    drawHexWeave(ctx, s, 0.2);
  }, repeat, false);
  return { map, bump };
}

function lensMeshTexture() {
  return canvasTex(256, (ctx, s) => {
    ctx.fillStyle = '#eef4fb';
    ctx.fillRect(0, 0, s, s);
    ctx.strokeStyle = 'rgba(100,116,139,0.22)';
    ctx.lineWidth = 1.5;
    for (let y = 0; y < s; y += 12) {
      for (let x = 0; x < s; x += 12) {
        ctx.beginPath();
        ctx.arc(x + ((y / 12) % 2) * 6, y, 3.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }, 1, true);
}

// Ginger Tabby fur texture + matching bump map
function tabbyFurTextures() {
  const map = canvasTex(512, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#9c623a');
    g.addColorStop(0.5, '#bf8b5d');
    g.addColorStop(1, '#90603e');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);

    let seed = 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

    // Rich tabby mackerel stripes
    ctx.lineCap = 'round';
    for (let y = 18; y < s; y += 38) {
      ctx.strokeStyle = 'rgba(63, 39, 27, 0.68)';
      ctx.lineWidth = 10 + rnd() * 7;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 28) {
        ctx.lineTo(x, y + Math.sin(x * 0.04 + y * 0.1) * 7 + (rnd() - 0.5) * 6);
      }
      ctx.stroke();
    }

    // Fine directional fur hairs
    for (let i = 0; i < 4800; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      ctx.strokeStyle = rnd() > 0.45 ? '#d8b38b' : '#64503e';
      ctx.globalAlpha = 0.12 + rnd() * 0.18;
      ctx.lineWidth = 0.9 + rnd() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 3, y + 7 + rnd() * 11);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 1, true);

  const bump = canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#7c7c7c';
    ctx.fillRect(0, 0, s, s);
    let seed = 17;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4500; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      ctx.strokeStyle = rnd() > 0.5 ? '#c4c4c4' : '#3a3a3a';
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 2.5, y + 8 + rnd() * 10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 1, false);

  return { map, bump };
}

// Kitten head UV texture: orange tabby with forehead "M", cheek stripes, and cream muzzle
function tabbyHeadTexture() {
  return canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#ad794e';
    ctx.fillRect(0, 0, s, s);

    // Cream muzzle/chin zone (around front center of sphere UV: u~0.25 or u~0.75 depending on rotation)
    // We orient skull so u=0.5 faces +Z (rotate skull.rotation.y = -Math.PI / 2)
    const cx = s * 0.5;
    const cy = s * 0.58;
    const muzzleG = ctx.createRadialGradient(cx, cy + 22, 12, cx, cy + 20, 110);
    muzzleG.addColorStop(0, '#fdf5ea');
    muzzleG.addColorStop(0.55, '#f8e6ce');
    muzzleG.addColorStop(1, 'rgba(173,121,78,0)');
    ctx.fillStyle = muzzleG;
    ctx.fillRect(0, 0, s, s);

    // Forehead "M" tabby markings above eyes
    ctx.strokeStyle = 'rgba(122, 46, 10, 0.72)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7;
    [-34, -14, 14, 34].forEach((dx, idx) => {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 0.8, s * 0.38);
      ctx.quadraticCurveTo(cx + dx * 1.1, s * 0.29, cx + dx * (idx === 1 || idx === 2 ? 0.6 : 1.3), s * 0.21);
      ctx.stroke();
    });

    // Cheek stripes
    [-1, 1].forEach((side) => {
      [0, 18].forEach((dy) => {
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(cx + side * 62, s * 0.49 + dy);
        ctx.quadraticCurveTo(cx + side * 115, s * 0.52 + dy, cx + side * 155, s * 0.57 + dy);
        ctx.stroke();
      });
    });

    // Fine fur strokes
    let seed = 42;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 3600; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,225,185,0.22)' : 'rgba(120,45,10,0.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 3, y + 6 + rnd() * 8);
      ctx.stroke();
    }
  }, 1, true);
}

function shortCoatBump() {
  return canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    let seed = 99;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4200; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      ctx.strokeStyle = rnd() > 0.5 ? '#b8b8b8' : '#4a4a4a';
      ctx.globalAlpha = 0.22;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 2, y + 6 + rnd() * 8);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, 1, false);
}

// Tricolor Beagle Torso UV Texture (Lathe rotated +X=PI/2, seam at bottom/back)
// In LatheGeometry: u=0..1 wraps around circumference, v=0 (bottom/back) to v=1 (top/front).
function beagleTorsoTexture() {
  return canvasTex(512, (ctx, s) => {
    // Base warm tan
    ctx.fillStyle = '#c57532';
    ctx.fillRect(0, 0, s, s);

    // White belly & chest (front/bottom half in Lathe UV: u around 0.25 or 0.75 depending on rotation;
    // we'll paint crisp white chest/belly + black saddle across top!)
    // With torso.rotation.x = Math.PI/2, Lathe +Y becomes +Z (front), +Z becomes -Y (belly), -Z becomes +Y (back)
    // In LatheGeometry, angle=0 is +X, angle=PI/2 is +Z (which becomes -Y belly), angle=3PI/2 is -Z (which becomes +Y back)
    // Wait: Three.js LatheGeometry: x = r*sin(phi), z = r*cos(phi), phi = u*2*PI.
    // phi=0 (u=0,1) -> +Z (belly after rot.x=PI/2? Wait: rot.x=+PI/2 maps (x, y, z) -> (x, -z, y)).
    // So z=+r (u=0,1) maps to y=-r (BELLY!). z=-r (u=0.5) maps to y=+r (BACK!).
    // White belly (u near 0 and 1)
    const bellyW = s * 0.22;
    ctx.fillStyle = '#f5f3ee';
    ctx.fillRect(0, 0, bellyW, s);
    ctx.fillRect(s - bellyW, 0, bellyW, s);

    // White chest bib (v near 0.78..1.0, front of torso)
    const chestG = ctx.createLinearGradient(0, s * 0.68, 0, s);
    chestG.addColorStop(0, 'rgba(245,243,238,0)');
    chestG.addColorStop(0.5, '#f5f3ee');
    chestG.addColorStop(1, '#f5f3ee');
    ctx.fillStyle = chestG;
    ctx.fillRect(0, s * 0.7, s, s * 0.3);

    // Iconic Black Saddle across the middle-back (u around 0.5, v from 0.25 to 0.72)
    ctx.save();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.ellipse(s * 0.5, s * 0.48, s * 0.27, s * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Soft feathered tan edge around saddle
    ctx.strokeStyle = 'rgba(197, 117, 50, 0.5)';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.restore();

    // Fine short-coat fur strokes
    let seed = 73;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 3200; i++) {
      const x = rnd() * s;
      const y = rnd() * s;
      ctx.strokeStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(20,10,5,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rnd() - 0.5) * 2, y + 5 + rnd() * 6);
      ctx.stroke();
    }
  }, 1, true);
}

// Tricolor Beagle Head UV Texture (warm tan with crisp white forehead blaze)
function beagleHeadTexture() {
  return canvasTex(512, (ctx, s) => {
    ctx.fillStyle = '#c57532';
    ctx.fillRect(0, 0, s, s);

    const cx = s * 0.5;
    // White forehead blaze + lower muzzle blend
    ctx.fillStyle = '#f6f4ef';
    ctx.beginPath();
    ctx.moveTo(cx - 14, s * 0.26);
    ctx.quadraticCurveTo(cx, s * 0.22, cx + 14, s * 0.26);
    ctx.quadraticCurveTo(cx + 22, s * 0.48, cx + 52, s * 0.62);
    ctx.lineTo(cx + 68, s * 0.82);
    ctx.lineTo(cx - 68, s * 0.82);
    ctx.lineTo(cx - 52, s * 0.62);
    ctx.quadraticCurveTo(cx - 22, s * 0.48, cx - 14, s * 0.26);
    ctx.closePath();
    ctx.fill();

    // Subtle dark shading on top of skull
    const topG = ctx.createRadialGradient(cx, s * 0.22, 10, cx, s * 0.22, 140);
    topG.addColorStop(0, 'rgba(60, 28, 10, 0.22)');
    topG.addColorStop(1, 'rgba(60, 28, 10, 0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, s, s * 0.45);
  }, 1, true);
}

function irisTexture(irisColors, slit) {
  return canvasTex(128, (ctx, s) => {
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, s, s);
    const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s * 0.46);
    g.addColorStop(0, irisColors[0]);
    g.addColorStop(0.75, irisColors[1]);
    g.addColorStop(1, '#111111');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(s / 2, s / 2, s * 0.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#030305';
    ctx.beginPath();
    if (slit) ctx.ellipse(s / 2, s / 2, s * 0.085, s * 0.34, 0, 0, Math.PI * 2);
    else ctx.arc(s / 2, s / 2, s * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Specular catchlight
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(s * 0.62, s * 0.35, s * 0.075, 0, Math.PI * 2);
    ctx.fill();
  }, 1, true);
}

function eyeball(r, tex) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(r, 24, 18),
    new THREE.MeshPhysicalMaterial({
      map: tex,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      ior: 1.45,
    })
  );
  m.rotation.y = -Math.PI / 2;
  return m;
}

/* =====================================================================
   1. SPIDER-MAN (Insomniac / PS5 Advanced Suit - Reference Matched)
   ===================================================================== */
export function createSpiderMan3D() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const redT = spiderRedTextures(1.4);
  const blueT = spiderBlueTextures(1.8);
  const red = new THREE.MeshPhysicalMaterial({
    map: redT.map,
    bumpMap: redT.bump,
    bumpScale: 0.035,
    roughness: 0.55,
    metalness: 0,
    clearcoat: 0.06,
    clearcoatRoughness: 0.4,
    sheen: 0.55,
    sheenColor: new THREE.Color(0xff7a7a),
    sheenRoughness: 0.5,
  });
  const blue = new THREE.MeshPhysicalMaterial({
    map: blueT.map,
    bumpMap: blueT.bump,
    bumpScale: 0.025,
    roughness: 0.5,
    metalness: 0.05,
    sheen: 0.45,
    sheenColor: new THREE.Color(0x60a5fa),
    sheenRoughness: 0.55,
  });
  const whiteArmor = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.08,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });
  const black = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.38, metalness: 0.2 });
  const lensMat = new THREE.MeshPhysicalMaterial({
    map: lensMeshTexture(),
    color: 0xf8fafc,
    emissive: 0xcbd5e1,
    emissiveIntensity: 0.035,
    roughness: 0.26,
    metalness: 0,
    clearcoat: 0.5,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  });

  // --- Athletic V-taper torso ---
  const torso = latheBody(
    [
      [0.001, -0.41],
      [0.155, -0.38],
      [0.165, -0.22],
      [0.195, -0.02],
      [0.265, 0.18],
      [0.32, 0.34],
      [0.275, 0.45],
      [0.115, 0.51],
      [0.001, 0.52],
    ],
    red,
    36
  );
  torso.scale.set(1.0, 1.0, 0.62);
  body.add(torso);

  // Dark navy blue abdomen + rib panels (Advanced Suit silhouette)
  const waist = latheBody(
    [
      [0.001, -0.42],
      [0.16, -0.39],
      [0.173, -0.22],
      [0.205, -0.02],
      [0.23, 0.12],
      [0.001, 0.14],
    ],
    blue,
    32
  );
  waist.scale.set(1.015, 1.0, 0.635);
  body.add(waist);

  // Shape the chest in the fabric mesh so lighting follows one continuous surface.
  const chestPositions = torso.geometry.attributes.position;
  for (let i = 0; i < chestPositions.count; i++) {
    const x = Math.abs(chestPositions.getX(i));
    const y = chestPositions.getY(i);
    const z = chestPositions.getZ(i);
    if (z <= 0) continue;
    const contour = 0.047 * Math.exp(-(((x - 0.12) / 0.11) ** 2 + ((y - 0.28) / 0.17) ** 2));
    chestPositions.setZ(i, z + contour);
  }
  torso.geometry.computeVertexNormals();

  // Tailored seams along the sides of the suit.
  [-1, 1].forEach((s) => {
    const strap = thinTube(
      [
        [s * 0.23, 0.42, 0.08],
        [s * 0.25, 0.26, 0.14],
        [s * 0.2, 0.08, 0.16],
      ],
      0.0045,
      blue,
      10
    );
    body.add(strap);
  });

  // --- Iconic LARGE WHITE SPIDER EMBLEM (front & back) ---
  function makeWhiteSpider(scale = 1) {
    const g = new THREE.Group();
    // Angular spider abdomen + thorax
    const sh = new THREE.Shape();
    sh.moveTo(0, 0.09);
    sh.lineTo(0.026, 0.045);
    sh.lineTo(0.016, 0.02);
    sh.lineTo(0.038, -0.02);
    sh.lineTo(0.018, -0.11);
    sh.lineTo(0, -0.155);
    sh.lineTo(-0.018, -0.11);
    sh.lineTo(-0.038, -0.02);
    sh.lineTo(-0.016, 0.02);
    sh.lineTo(-0.026, 0.045);
    sh.closePath();

    const bodyGeo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.014,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
    });
    g.add(new THREE.Mesh(bodyGeo, whiteArmor));

    // 8 long angular white spider legs wrapping over chest/ribs
    [-1, 1].forEach((s) => {
      const legs = [
        [[0.02, 0.04, 0.005], [s * 0.1, 0.11, -0.01], [s * 0.21, 0.18, -0.05]],
        [[0.028, 0.02, 0.005], [s * 0.14, 0.07, -0.01], [s * 0.26, 0.09, -0.08]],
        [[0.028, -0.01, 0.005], [s * 0.14, -0.05, -0.01], [s * 0.22, -0.22, -0.07]],
        [[0.02, -0.04, 0.005], [s * 0.09, -0.14, -0.01], [s * 0.14, -0.32, -0.05]],
      ];
      legs.forEach((pts) => g.add(thinTube(pts, 0.0085, whiteArmor, 10)));
    });
    g.scale.setScalar(scale);
    return g;
  }

  const frontEmblem = makeWhiteSpider(0.95);
  frontEmblem.position.set(0, 0.22, 0.195);
  frontEmblem.rotation.x = -0.08;
  body.add(frontEmblem);

  const backEmblem = makeWhiteSpider(0.85);
  backEmblem.position.set(0, 0.22, -0.185);
  backEmblem.rotation.y = Math.PI;
  backEmblem.rotation.x = -0.06;
  body.add(backEmblem);

  // Pelvis & belt accent
  const pelvis = ell(0.195, 0.13, 0.125, blue, 24, 16);
  pelvis.position.set(0, -0.38, 0);
  body.add(pelvis);

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.166, 0.013, 8, 32),
    red
  );
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1, 0.65, 1);
  belt.position.y = -0.3;
  body.add(belt);

  // Neck + Sculpted Head
  const neck = taper(0.074, 0.092, 0.15, red, 0.06);
  neck.position.y = 0.55;
  body.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.72, 0.02);
  headGroup.scale.setScalar(0.79);
  const profile = new THREE.SplineCurve([
    [0.001, -0.229], [0.066, -0.218], [0.111, -0.174], [0.147, -0.108], [0.177, -0.03],
    [0.184, 0.045], [0.178, 0.117], [0.15, 0.179], [0.10, 0.211], [0.001, 0.227],
  ].map(([radius, y]) => new THREE.Vector2(radius, y)));
  const cranium = latheBody(profile.getPoints(42).map(point => [Math.max(0.001, point.x), point.y]), red, 56);
  const face = cranium.geometry.attributes.position;
  for (let i = 0; i < face.count; i++) {
    const x = face.getX(i);
    const y = face.getY(i);
    const z = face.getZ(i);
    const bridge = z > 0 ? 0.035 * Math.exp(-((x / 0.044) ** 2 + ((y + 0.058) / 0.055) ** 2)) : 0;
    face.setZ(i, z * 1.065 + bridge + 0.035 * THREE.MathUtils.smoothstep(-y, 0.01, 0.225));
  }
  cranium.geometry.computeVertexNormals();
  headGroup.add(cranium);

  // Iconic angular black-framed white lenses (PS5 Advanced Suit style)
  function lensShape(sc) {
    const sh = new THREE.Shape();
    sh.moveTo(-0.078 * sc, -0.015 * sc);
    sh.bezierCurveTo(-0.06 * sc, 0.052 * sc, 0.035 * sc, 0.072 * sc, 0.098 * sc, 0.035 * sc);
    sh.bezierCurveTo(0.088 * sc, -0.032 * sc, 0.005 * sc, -0.052 * sc, -0.078 * sc, -0.015 * sc);
    return sh;
  }
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x07090e, roughness: 0.3, metalness: 0.25, side: THREE.DoubleSide });
  [-1, 1].forEach((s) => {
    const rimGeo = new THREE.ExtrudeGeometry(lensShape(1.02), {
      depth: 0.008,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 20,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    const lensGeo = new THREE.ExtrudeGeometry(lensShape(0.82), {
      depth: 0.006,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 20,
    });
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.z = 0.011;
    const eye = new THREE.Group();
    eye.add(rim, lens);
    eye.scale.x = s;
    eye.position.set(s * 0.086, 0.008, 0.168);
    eye.rotation.set(0.0, s * 0.58, s * 0.36);
    headGroup.add(eye);
  });
  body.add(headGroup);

  // --- Articulated Arms + Gauntlets with White Knuckle Plates ---
  function makeHand(side) {
    const hand = new THREE.Group();
    const palm = ell(0.05, 0.06, 0.027, red, 14, 10);
    palm.position.y = -0.035;
    hand.add(palm);
    const knucklePlate = ell(0.044, 0.022, 0.012, whiteArmor, 12, 8);
    knucklePlate.position.set(0, -0.055, 0.025);
    hand.add(knucklePlate);
    [[-0.03, 0.06], [-0.01, 0.068], [0.01, 0.064], [0.03, 0.052]].forEach(([x, l]) => {
      const f = taper(0.011, 0.008, l, red, 0.0, 8);
      f.position.set(x * side, -0.095 - l / 2 + 0.01, 0);
      f.rotation.x = 0.35;
      hand.add(f);
    });
    const th = taper(0.013, 0.009, 0.048, red, 0.0, 8);
    th.position.set(side * -0.052, -0.045, 0.012);
    th.rotation.z = side * -0.8;
    hand.add(th);
    hand.scale.setScalar(1.05);
    return hand;
  }

  function makeArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.335, 0.4, 0);
    shoulder.add(ell(0.105, 0.105, 0.095, red, 20, 16));
    const upper = taper(0.088, 0.068, 0.34, red, 0.18);
    upper.position.y = -0.18;
    shoulder.add(upper);
    const bluePanel = taper(0.09, 0.07, 0.34, blue, 0.18);
    bluePanel.scale.set(0.36, 1, 1.02);
    bluePanel.position.set(side * 0.054, -0.18, 0);
    shoulder.add(bluePanel);

    const elbow = new THREE.Group();
    elbow.position.y = -0.36;
    shoulder.add(elbow);
    elbow.add(ell(0.066, 0.066, 0.066, red, 14, 12));
    const fore = taper(0.069, 0.048, 0.32, red, 0.16);
    fore.position.y = -0.17;
    elbow.add(fore);
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 18), whiteArmor);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.31;
    elbow.add(cuff);
    const hand = makeHand(side);
    hand.position.y = -0.33;
    elbow.add(hand);
    return { shoulder, elbow, hand };
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm.shoulder, rightArm.shoulder);

  // --- Legs + Boots ---
  function makeLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.115, -0.4, 0);
    const thigh = taper(0.115, 0.078, 0.46, blue, 0.2);
    thigh.position.y = -0.23;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.y = -0.46;
    hip.add(knee);
    knee.add(ell(0.08, 0.08, 0.08, blue, 14, 12));
    const calf = taper(0.082, 0.052, 0.42, red, 0.22);
    calf.position.y = -0.21;
    knee.add(calf);
    const boot = ell(0.064, 0.054, 0.135, red, 18, 12);
    boot.position.set(0, -0.44, 0.05);
    knee.add(boot);
    const sole = ell(0.06, 0.018, 0.13, black, 14, 8);
    sole.position.set(0, -0.49, 0.055);
    knee.add(sole);
    return { hip, knee };
  }
  const legL = makeLeg(-1);
  const legR = makeLeg(1);
  body.add(legL.hip, legR.hip);

  const rope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 8.0, 8),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, emissive: 0x94a3b8, emissiveIntensity: 0.35 })
  );
  rope.position.y = 4.4;
  root.add(rope);

  return { root, body, rope, headGroup, leftArm, rightArm, leftHand: leftArm.hand, rightHand: rightArm.hand, legL, legR };
}

/* =====================================================================
   2. CAT (Realistic Ginger/Orange Tabby Kitten - Reference Matched)
   ===================================================================== */
export function createCat3D() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const furT = tabbyFurTextures();
  const headTex = tabbyHeadTexture();

  const coat = new THREE.MeshPhysicalMaterial({
    map: furT.map,
    bumpMap: furT.bump,
    bumpScale: 0.032,
    roughness: 0.86,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xffdba8),
    sheenRoughness: 0.6,
  });
  const headCoat = new THREE.MeshPhysicalMaterial({
    map: headTex,
    bumpMap: furT.bump,
    bumpScale: 0.025,
    roughness: 0.85,
    sheen: 0.8,
    sheenColor: new THREE.Color(0xffdba8),
    sheenRoughness: 0.6,
  });
  const cream = new THREE.MeshPhysicalMaterial({
    color: 0xf9efe2,
    bumpMap: furT.bump,
    bumpScale: 0.022,
    roughness: 0.88,
    sheen: 0.75,
    sheenColor: new THREE.Color(0xffffff),
    sheenRoughness: 0.65,
  });
  const pink = new THREE.MeshPhysicalMaterial({ color: 0xb47774, roughness: 0.67, clearcoat: 0.12 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1c120e, roughness: 0.35 });
  const whiskerMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.3, transparent: true, opacity: 0.88 });
  const irisTex = irisTexture(['#c8b552', '#5b6e29'], true);

  // Soft, natural kitten torso (along +Z)
  const torso = latheBody(
    [
      [0.001, -0.48],
      [0.16, -0.43],
      [0.215, -0.26],
      [0.235, -0.04],
      [0.23, 0.2],
      [0.205, 0.37],
      [0.15, 0.47],
      [0.001, 0.51],
    ],
    coat,
    36
  );
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.92, 1.0, 0.98);
  torso.position.set(0, 0.44, -0.02);
  body.add(torso);
  addCoatStrands(torso, 2700, 0.014, new THREE.Vector3(0, -0.55, -1));

  // Soft haunches & shoulders
  [-1, 1].forEach((s) => {
    const h = ell(0.14, 0.185, 0.21, coat, 24, 18);
    h.position.set(s * 0.145, 0.34, -0.26);
    body.add(h);
    const sh = ell(0.115, 0.155, 0.155, coat, 20, 16);
    sh.position.set(s * 0.135, 0.38, 0.24);
    body.add(sh);
  });

  // Creamy-white chest bib
  const chest = ell(0.165, 0.19, 0.14, cream, 24, 18);
  chest.position.set(0, 0.37, 0.36);
  body.add(chest);

  // Neck
  const neck = taper(0.135, 0.155, 0.18, coat, 0.05);
  neck.rotation.x = 0.72;
  neck.position.set(0, 0.53, 0.44);
  body.add(neck);

  // Kitten Head (slightly larger, expressive, matching image_45adde.png)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.69, 0.54);

  const skull = ell(0.205, 0.182, 0.188, headCoat, 36, 28);
  skull.rotation.y = -Math.PI / 2; // align UV center to +Z
  headGroup.add(skull);
  addCoatStrands(skull, 1150, 0.010, new THREE.Vector3(0, -1, -0.3));

  // Fluffy cheek ruffs
  [-1, 1].forEach((s) => {
    const cheek = ell(0.095, 0.08, 0.085, coat, 18, 14);
    cheek.position.set(s * 0.115, -0.055, 0.065);
    headGroup.add(cheek);
  });

  // Soft cream whisker pads + chin
  [-1, 1].forEach((s) => {
    const pad = ell(0.052, 0.042, 0.048, cream, 18, 14);
    pad.position.set(s * 0.036, -0.062, 0.168);
    headGroup.add(pad);
  });
  const chin = ell(0.048, 0.032, 0.046, cream, 14, 10);
  chin.position.set(0, -0.118, 0.15);
  headGroup.add(chin);

  // Wet pink triangular nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.026, 3), pink);
  nose.rotation.x = Math.PI;
  nose.position.set(0, -0.026, 0.215);
  nose.scale.set(1.25, 0.9, 0.75);
  headGroup.add(nose);

  // Subtle mouth
  headGroup.add(thinTube([[0, -0.042, 0.214], [0, -0.072, 0.212]], 0.0025, dark));
  headGroup.add(thinTube([[-0.042, -0.09, 0.185], [-0.018, -0.085, 0.208], [0, -0.072, 0.212]], 0.0025, dark));
  headGroup.add(thinTube([[0.042, -0.09, 0.185], [0.018, -0.085, 0.208], [0, -0.072, 0.212]], 0.0025, dark));

  // Pointed triangular ears with pink inner ear + expressive hazel eyes + whiskers
  const ears = [];
  [-1, 1].forEach((s) => {
    const earG = new THREE.Group();
    earG.position.set(s * 0.125, 0.135, -0.01);
    earG.rotation.set(0.04, s * 0.14, s * -0.28);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.086, 0.175, 4), coat);
    ear.scale.set(1, 1, 0.42);
    ear.rotation.y = Math.PI / 4;
    ear.position.y = 0.08;
    ear.castShadow = true;
    earG.add(ear);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.125, 4), pink);
    inner.scale.set(1, 1, 0.28);
    inner.rotation.y = Math.PI / 4;
    inner.position.set(0, 0.07, 0.022);
    earG.add(inner);
    headGroup.add(earG);
    ears.push(earG);

    const eyeRim = ell(0.052, 0.042, 0.028, dark, 16, 12);
    eyeRim.position.set(s * 0.084, 0.025, 0.154);
    eyeRim.rotation.z = s * -0.2;
    headGroup.add(eyeRim);

    const eye = eyeball(0.041, irisTex);
    eye.scale.set(1.08, 0.83, 0.72);
    eye.position.set(s * 0.084, 0.025, 0.163);
    eye.rotation.y = -Math.PI / 2 + s * -0.2;
    headGroup.add(eye);

    // Fine white whiskers
    [-0.022, 0, 0.022].forEach((dy) => {
      headGroup.add(
        thinTube(
          [
            [s * 0.072, -0.058 + dy, 0.19],
            [s * 0.19, -0.05 + dy * 2.1, 0.205],
            [s * 0.32, -0.072 + dy * 3.4 - 0.015, 0.18],
          ],
          0.0014,
          whiskerMat,
          10
        )
      );
    });
  });
  headGroup.rotation.x = 0.08;
  headGroup.scale.setScalar(0.88);
  body.add(headGroup);

  // Striped tabby front & back legs with cream paws
  function makeFrontLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.125, 0.38, 0.28);
    const upper = taper(0.072, 0.048, 0.35, coat, 0.1);
    upper.position.y = -0.175;
    leg.add(upper);
    const paw = ell(0.056, 0.036, 0.078, cream, 16, 12);
    paw.position.set(0, -0.37, 0.032);
    leg.add(paw);
    const contact = new THREE.Object3D();
    contact.position.set(0, -0.38, 0.1);
    leg.add(contact);
    leg.userData.contact = contact;
    return leg;
  }
  const frontLegL = makeFrontLeg(-1);
  const frontLegR = makeFrontLeg(1);
  body.add(frontLegL, frontLegR);

  function makeBackLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.155, 0.29, -0.28);
    const thigh = taper(0.095, 0.05, 0.28, coat, 0.1);
    thigh.position.set(0, -0.11, -0.03);
    thigh.rotation.x = 0.28;
    leg.add(thigh);
    const shin = taper(0.05, 0.036, 0.24, coat, 0.0);
    shin.position.set(0, -0.25, -0.11);
    shin.rotation.x = -0.38;
    leg.add(shin);
    const paw = ell(0.054, 0.034, 0.078, cream, 14, 10);
    paw.position.set(0, -0.37, -0.025);
    leg.add(paw);
    return leg;
  }
  const backLegL = makeBackLeg(-1);
  const backLegR = makeBackLeg(1);
  body.add(backLegL, backLegR);

  // Smooth lofted tabby tail (NO bumpy beads!)
  const tail = new THREE.Group();
  tail.position.set(0, 0.44, -0.47);
  tail.add(
    loftCurve(
      [
        [0, 0, 0],
        [0, 0.08, -0.2],
        [0, 0.28, -0.34],
        [0, 0.52, -0.24],
        [0, 0.64, -0.1],
      ],
      0.052,
      0.032,
      coat,
      { tubularSegs: 26, radialSegs: 14 }
    )
  );
  body.add(tail);

  return { root, body, headGroup, frontLegL, frontLegR, backLegL, backLegR, tail, ears };
}

/* =====================================================================
   3. DOG (Realistic Tricolor Beagle - Reference Matched to image_45b0c3.jpg)
   ===================================================================== */
export function createPuppy3D() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const coatBump = shortCoatBump();
  const torsoTex = beagleTorsoTexture();
  const headTex = beagleHeadTexture();

  const torsoMat = new THREE.MeshPhysicalMaterial({
    map: torsoTex,
    bumpMap: coatBump,
    bumpScale: 0.02,
    roughness: 0.8,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffe8d0),
    sheenRoughness: 0.65,
  });
  const headMat = new THREE.MeshPhysicalMaterial({
    map: headTex,
    bumpMap: coatBump,
    bumpScale: 0.018,
    roughness: 0.8,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffe8d0),
    sheenRoughness: 0.65,
  });
  const tanMat = new THREE.MeshPhysicalMaterial({
    color: 0xc57532,
    bumpMap: coatBump,
    bumpScale: 0.02,
    roughness: 0.82,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffdcb8),
    sheenRoughness: 0.65,
  });
  const earMat = new THREE.MeshPhysicalMaterial({
    color: 0xa85b22,
    bumpMap: coatBump,
    bumpScale: 0.02,
    roughness: 0.85,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xf6c99b),
    sheenRoughness: 0.65,
  });
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf6f4ef,
    bumpMap: coatBump,
    bumpScale: 0.018,
    roughness: 0.84,
    sheen: 0.5,
    sheenColor: new THREE.Color(0xffffff),
    sheenRoughness: 0.65,
  });
  const blackNose = new THREE.MeshPhysicalMaterial({
    color: 0x111113,
    roughness: 0.14,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });
  const tongueMat = new THREE.MeshPhysicalMaterial({ color: 0xe86b82, roughness: 0.35, clearcoat: 0.4 });
  const irisTex = irisTexture(['#6b3914', '#261205'], false);

  // Lean athletic Beagle torso with black saddle, tan flanks, white chest/belly
  const torso = latheBody(
    [
      [0.001, -0.56],
      [0.14, -0.52],
      [0.215, -0.36],
      [0.235, -0.08],
      [0.265, 0.18],
      [0.255, 0.38],
      [0.185, 0.5],
      [0.001, 0.56],
    ],
    torsoMat,
    36
  );
  torso.rotation.x = Math.PI / 2;
  torso.scale.set(0.86, 1.0, 1.04);
  torso.position.set(0, 0.54, -0.02);
  body.add(torso);
  addCoatStrands(torso, 3000, 0.010, new THREE.Vector3(0, -0.6, -1));

  // Muscular tan/white hindquarters
  [-1, 1].forEach((s) => {
    const h = ell(0.145, 0.2, 0.22, tanMat, 22, 16);
    h.position.set(s * 0.15, 0.4, -0.34);
    body.add(h);
  });

  // Crisp white chest
  const chest = ell(0.18, 0.21, 0.15, whiteMat, 22, 16);
  chest.position.set(0, 0.44, 0.4);
  body.add(chest);

  // Neck (tan back, white throat)
  const neck = taper(0.145, 0.185, 0.25, tanMat, 0.04);
  neck.rotation.x = 0.52;
  neck.position.set(0, 0.69, 0.5);
  body.add(neck);
  const throat = ell(0.11, 0.16, 0.08, whiteMat, 16, 12);
  throat.rotation.x = 0.52;
  throat.position.set(0, 0.66, 0.56);
  body.add(throat);

  // Beagle Head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.91, 0.64);
  const skull = ell(0.19, 0.18, 0.195, headMat, 36, 28);
  skull.rotation.y = -Math.PI / 2;
  headGroup.add(skull);
  addCoatStrands(skull, 1200, 0.007, new THREE.Vector3(0, -1, -0.25));

  // White Beagle muzzle
  const snout = ell(0.095, 0.08, 0.175, whiteMat, 24, 18);
  snout.position.set(0, -0.055, 0.19);
  headGroup.add(snout);

  // Wet black nose
  const noseM = ell(0.046, 0.036, 0.034, blackNose, 18, 12);
  noseM.position.set(0, -0.022, 0.36);
  headGroup.add(noseM);

  // Happy mouth + pink tongue
  const darkLine = new THREE.MeshStandardMaterial({ color: 0x16100e, roughness: 0.4 });
  headGroup.add(thinTube([[0, -0.055, 0.37], [0, -0.09, 0.355], [-0.06, -0.11, 0.28], [-0.1, -0.1, 0.19]], 0.0035, darkLine));
  headGroup.add(thinTube([[0, -0.055, 0.37], [0, -0.09, 0.355], [0.06, -0.11, 0.28], [0.1, -0.1, 0.19]], 0.0035, darkLine));
  const tongue = ell(0.036, 0.011, 0.068, tongueMat, 14, 8);
  tongue.position.set(0, -0.105, 0.275);
  tongue.rotation.x = 0.35;
  headGroup.add(tongue);

  const mouthAnchor = new THREE.Object3D();
  mouthAnchor.position.set(0, -0.11, 0.32);
  headGroup.add(mouthAnchor);

  // Long, broad, rounded floppy Beagle ears + dark glossy eyes
  const ears = [];
  [-1, 1].forEach((s) => {
    const earG = new THREE.Group();
    earG.position.set(s * 0.165, 0.06, -0.02);
    const ear = ell(0.048, 0.185, 0.115, earMat, 20, 16);
    ear.position.set(s * 0.028, -0.155, 0.01);
    ear.rotation.z = s * 0.18;
    earG.add(ear);
    headGroup.add(earG);
    ears.push(earG);

    const eye = eyeball(0.033, irisTex);
    eye.position.set(s * 0.084, 0.032, 0.168);
    eye.rotation.y = -Math.PI / 2 + s * -0.18;
    headGroup.add(eye);
  });
  headGroup.rotation.x = 0.06;
  body.add(headGroup);

  // Crisp White Legs & Paws
  function makeFrontLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.145, 0.46, 0.34);
    const upper = taper(0.084, 0.052, 0.44, whiteMat, 0.08);
    upper.position.y = -0.22;
    leg.add(upper);
    const paw = ell(0.064, 0.04, 0.09, whiteMat, 16, 12);
    paw.position.set(0, -0.45, 0.036);
    leg.add(paw);
    return leg;
  }
  const frontLegL = makeFrontLeg(-1);
  const frontLegR = makeFrontLeg(1);
  body.add(frontLegL, frontLegR);

  function makeBackLeg(side) {
    const leg = new THREE.Group();
    leg.position.set(side * 0.165, 0.35, -0.35);
    const thigh = taper(0.105, 0.056, 0.32, whiteMat, 0.08);
    thigh.position.set(0, -0.13, -0.04);
    thigh.rotation.x = 0.28;
    leg.add(thigh);
    const shin = taper(0.056, 0.042, 0.28, whiteMat, 0.0);
    shin.position.set(0, -0.28, -0.13);
    shin.rotation.x = -0.38;
    leg.add(shin);
    const paw = ell(0.062, 0.038, 0.09, whiteMat, 14, 10);
    paw.position.set(0, -0.44, -0.035);
    leg.add(paw);
    return leg;
  }
  const backLegL = makeBackLeg(-1);
  const backLegR = makeBackLeg(1);
  body.add(backLegL, backLegR);

  // Smooth upward-curved Beagle tail with crisp WHITE TIP (matching image_45b0c3.jpg)
  const tail = new THREE.Group();
  tail.position.set(0, 0.66, -0.54);
  const tailTex = canvasTex(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, '#c57532');
    g.addColorStop(0.68, '#c57532');
    g.addColorStop(0.76, '#f6f4ef');
    g.addColorStop(1, '#ffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1, true);
  const tailMat = new THREE.MeshPhysicalMaterial({
    map: tailTex,
    bumpMap: coatBump,
    bumpScale: 0.015,
    roughness: 0.82,
    sheen: 0.5,
  });
  tail.add(
    loftCurve(
      [
        [0, 0, 0],
        [0, 0.14, -0.14],
        [0, 0.34, -0.22],
        [0, 0.56, -0.16],
        [0, 0.68, -0.06],
      ],
      0.052,
      0.028,
      tailMat,
      { tubularSegs: 24, radialSegs: 14 }
    )
  );
  body.add(tail);

  const nose = new THREE.Object3D();
  nose.position.set(0, -0.022, 0.39);
  headGroup.add(nose);
  return { root, body, headGroup, frontLegL, frontLegR, backLegL, backLegR, tail, tongue, ears, mouth: mouthAnchor, nose };
}

/* =====================================================================
   Props & markers
   ===================================================================== */
export function createPawBadge3D() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xe11d48, emissiveIntensity: 0.45, roughness: 0.3 });
  const pad = ell(0.15, 0.055, 0.13, m, 16, 10);
  g.add(pad);
  [[-0.15, 0.17], [-0.055, 0.25], [0.055, 0.25], [0.15, 0.17]].forEach(([x, z]) => {
    const toe = ell(0.055, 0.04, 0.07, m, 12, 8);
    toe.position.set(x, 0.01, z);
    g.add(toe);
  });
  return g;
}

export function createBoneBadge3D() {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xfff7e6, emissive: 0xd6c9a8, emissiveIntensity: 0.25, roughness: 0.45 });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 14), m);
  shaft.rotation.z = Math.PI / 2;
  g.add(shaft);
  [-0.215, 0.215].forEach((x) => {
    [-0.06, 0.06].forEach((z) => {
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 12), m);
      knob.position.set(x, 0, z);
      g.add(knob);
    });
  });
  return g;
}

export function createExamCone3D(colorHex) {
  const m = new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.55, roughness: 0.25 });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 16), m);
  cone.rotation.x = Math.PI;
  return cone;
}

export function createWebCocoon3D() {
  const g = new THREE.Group();
  const wire = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1, 3, 6, 3),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.85 })
  );
  const film = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.22, depthWrite: false })
  );
  g.add(wire, film);
  g.userData.mats = [wire.material, film.material];
  g.userData.base = [0.85, 0.22];
  return g;
}

export function createWebRing3D() {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.85 });
  [0.55, 0.7].forEach((r) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 6, 24), mat);
    t.rotation.x = Math.PI / 2;
    g.add(t);
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.7, 4), mat);
    sp.rotation.z = Math.PI / 2;
    sp.rotation.y = -a;
    sp.position.set(Math.cos(a) * 0.35, 0, Math.sin(a) * 0.35);
    g.add(sp);
  }
  return g;
}
