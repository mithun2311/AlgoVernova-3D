import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createSpiderMan3D,
  createCat3D,
  createPuppy3D,
  createPawBadge3D,
  createBoneBadge3D,
  createExamCone3D,
  createWebCocoon3D,
} from '../skins/actors3d.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

// Each actor has its own way of physically MODIFYING (swapping) the bars
const TRAVEL = { spider: 1.0, cat: 0.85, puppy: 0.95, exam: 0.6 };
function frameStage(camera, controls, tiles, skin) {
  const pet = tiles && (skin === 'cat' || skin === 'puppy');
  const web = tiles && skin === 'spider';
  camera.position.set(0, pet ? 2.9 : 3.7, pet ? 9.1 : 11.2);
  controls.target.set(0, pet ? 0.95 : web ? 2.25 : 1.9, 0);
  controls.update();
}

const COLORS = {
  idle: { color: 0x3b4963, emissive: 0x0f172a, intensity: 0.25 },
  active: { color: 0xf59e0b, emissive: 0xd97706, intensity: 0.45 },
  swap: { color: 0x38bdf8, emissive: 0x0284c7, intensity: 0.55 },
  sorted: { color: 0x22c55e, emissive: 0x15803d, intensity: 0.4 },
  vowel: { color: 0xec4899, emissive: 0xbe185d, intensity: 0.45 },
  cons: { color: 0x06b6d4, emissive: 0x0e7490, intensity: 0.42 },
  other: { color: 0x64748b, emissive: 0x334155, intensity: 0.25 },
  second: { color: 0x06b6d4, emissive: 0x0e7490, intensity: 0.48 },
  alert: { color: 0xef4444, emissive: 0xb91c1c, intensity: 0.5 },
};

function makeLabelTexture(text, bgColor = 'transparent', textColor = '#ffffff', fontSize = 84) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (bgColor !== 'transparent') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.font = `800 ${fontSize}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(String(text), 130, 68);
  ctx.fillStyle = textColor;
  ctx.fillText(String(text), 128, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function ArrayStage3D({ step, skin, isLast, isSleeping = false, resetNonce, stepDuration }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ step, skin, isLast, isSleeping });
  stateRef.current = { step, skin, isLast, isSleeping, stepDuration };

  const controlsRef = useRef(null);
  const cameraRef = useRef(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current) return;
    frameStage(cameraRef.current, controlsRef.current, step.tiles, skin.id);
  }, [resetNonce, step.tiles, skin.id]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 640;
    const height = 340;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.38;
    const stageFov = (aspect) => Math.max(42, THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(21)) / aspect)));
    const camera = new THREE.PerspectiveCamera(stageFov(width / height), width / height, 0.1, 100);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI / 1.9;
    controlsRef.current = controls;
    frameStage(camera, controls, stateRef.current.step.tiles, stateRef.current.skin.id);

    // Studio Lighting
    scene.add(new THREE.HemisphereLight(0xe9eef7, 0x68574c, 0.68));

    const keyLight = new THREE.DirectionalLight(0xfff2e4, 1.22);
    keyLight.position.set(4, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xc8e3ff, 0.8);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 0.4, 20);
    warmFill.position.set(0, 2, 5);
    scene.add(warmFill);

    // Deeper 3D pedestal so Cat & Dog have room to stand in front and push bars with their paws!
    const platform = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 0.45, 3.2),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })
    );
    platform.position.set(0, -0.225, 0.25);
    platform.receiveShadow = true;
    scene.add(platform);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.04, 3.26),
      new THREE.MeshStandardMaterial({ color: 0x334155, emissive: 0x0ea5e9, emissiveIntensity: 0.12, roughness: 0.3 })
    );
    trim.position.set(0, 0.0, 0.25);
    scene.add(trim);

    // Subtle background spiderweb rings
    const webBgGroup = new THREE.Group();
    webBgGroup.position.set(0, 3.2, -3.5);
    const webLineMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.25 });
    for (let r = 1.5; r <= 5.5; r += 1.3) {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0));
      }
      webBgGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), webLineMat));
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      webBgGroup.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * 6, Math.sin(a) * 6, 0)]),
          webLineMat
        )
      );
    }
    scene.add(webBgGroup);

    const barsGroup = new THREE.Group();
    scene.add(barsGroup);

    const spider = createSpiderMan3D();
    const cat = createCat3D();
    const puppy = createPuppy3D();
    cat.root.scale.setScalar(1.7);
    puppy.root.scale.setScalar(1.5);
    const pawBadge = createPawBadge3D();
    pawBadge.scale.setScalar(1.4);
    const boneBadge = createBoneBadge3D();
    const examA = createExamCone3D(0x38bdf8);
    const examB = createExamCone3D(0xa3e635);

    scene.add(spider.root, cat.root, puppy.root, pawBadge, boneBadge, examA, examB);

    // Floating Zzz sprites for sleeping Cat & Dog before clicking Play
    const zzzSprites = ['Z', 'z', 'z'].map((ch, idx) => {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: makeLabelTexture(ch, 'transparent', '#bae6fd', 92 - idx * 14),
          transparent: true,
          depthTest: false,
        })
      );
      sp.scale.set(0.45 - idx * 0.06, 0.24 - idx * 0.03, 1);
      sp.visible = false;
      scene.add(sp);
      return sp;
    });

    // dust puffs (dog kicks them up while pushing bars)
    const dust = [];
    for (let i = 0; i < 18; i++) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(1, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xd6c7a1, transparent: true, opacity: 0, depthWrite: false })
      );
      m.visible = false;
      scene.add(m);
      dust.push({ m, life: 0, vx: 0, vy: 0, vz: 0 });
    }
    let dustIdx = 0;
    function spawnDust(x, z) {
      const d = dust[dustIdx++ % dust.length];
      d.life = 0.7;
      d.vx = (Math.random() - 0.5) * 0.8;
      d.vy = 0.5 + Math.random() * 0.6;
      d.vz = 0.3 + Math.random() * 0.5;
      d.m.position.set(x, 0.08, z);
      d.m.visible = true;
    }

    // swap tracking
    let lastStepRef = null;
    let prevArr = null;
    let travel = null; // { a, b, start, dur, mode }
    let lastDustT = 0;

    const webBeamMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.92 });
    const webBeam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 8), webBeamMat);
    const webBeam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 8), webBeamMat);
    scene.add(webBeam1, webBeam2);

    let barEntries = [];
    let lastCount = -1;
    let currentBarW = 0.8;
    const barW_of = () => currentBarW;

    function disposeSceneObjects(group) {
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

    function rebuildBars(count) {
      disposeSceneObjects(barsGroup);
      barsGroup.clear();
      barEntries = [];
      const spacing = Math.min(1.15, 9.4 / Math.max(1, count));
      const barW = Math.min(0.82, spacing * 0.76);
      currentBarW = barW;
      const startX = -((count - 1) * spacing) / 2;

      const platW = Math.max(6.5, count * spacing + 1.4);
      platform.scale.x = platW / 10.5;
      trim.scale.x = platW / 10.6;

      for (let i = 0; i < count; i++) {
        const holder = new THREE.Group();
        const x = startX + i * spacing;
        holder.position.set(x, 0, -0.2);

        const meshMat = new THREE.MeshStandardMaterial({
          color: COLORS.idle.color,
          emissive: COLORS.idle.emissive,
          emissiveIntensity: COLORS.idle.intensity,
          roughness: 0.35,
          metalness: 0.15,
        });
        const boxGeo = new THREE.BoxGeometry(barW, 1, barW);
        const mesh = new THREE.Mesh(boxGeo, meshMat);
        mesh.position.y = 0.5;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        holder.add(mesh);

        const edgesGeo = new THREE.EdgesGeometry(boxGeo);
        const wireMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 });
        const wire = new THREE.LineSegments(edgesGeo, wireMat);
        wire.position.y = 0.5;
        wire.scale.set(1.04, 1.01, 1.04);
        holder.add(wire);

        const valTex = makeLabelTexture(0);
        const valMat = new THREE.SpriteMaterial({ map: valTex, transparent: true, depthTest: false });
        const valSprite = new THREE.Sprite(valMat);
        valSprite.scale.set(barW * 1.15, barW * 0.58, 1);
        valSprite.position.set(0, 0.36, barW * 0.58);
        holder.add(valSprite);

        const idxTex = makeLabelTexture(i, 'transparent', '#94a3b8', 72);
        const idxMat = new THREE.SpriteMaterial({ map: idxTex, transparent: true });
        const idxSprite = new THREE.Sprite(idxMat);
        idxSprite.scale.set(0.6, 0.3, 1);
        idxSprite.position.set(0, -0.22, 1.85);
        holder.add(idxSprite);

        const cocoon = createWebCocoon3D();
        cocoon.visible = false;
        holder.add(cocoon);

        barsGroup.add(holder);
        barEntries.push({
          cocoon,
          holder,
          mesh,
          meshMat,
          wire,
          wireMat,
          valSprite,
          valMat,
          idxSprite,
          lastLabel: null,
          currentH: 1,
          targetX: x,
        });
      }
      lastCount = count;
    }

    function alignBeam(beam, p1, p2) {
      const dir = new THREE.Vector3().subVectors(p2, p1);
      const len = dir.length();
      if (len < 0.01) {
        beam.visible = false;
        return;
      }
      beam.visible = true;
      beam.position.copy(p1).addScaledVector(dir, 0.5);
      beam.scale.set(1, len, 1);
      beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }

    let animId = 0;
    const clock = new THREE.Clock();

    function animate() {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const { step: st, skin: sk, isLast: done, isSleeping: sleeping, stepDuration: duration } = stateRef.current;

      if (st && Array.isArray(st.arr)) {
        const arr = st.arr;
        const n = arr.length;
        if (n !== lastCount) rebuildBars(n);

        const min = Math.min(...arr);
        const max = Math.max(...arr);
        const sortedSet = new Set(st.sorted || []);
        const swapArr = st.swap || [];
        const activeArr = st.active || [];

        const isSpider = sk.id === 'spider';
        const isCat = sk.id === 'cat';
        const isPuppy = sk.id === 'puppy';
        const isExam = sk.id === 'exam';

        // ---- detect a REAL swap (two slots exchanged values) and start this actor's own travel style ----
        if (st !== lastStepRef) {
          lastStepRef = st;
          let moves = st.moves;
          if (swapArr.length === 2 && arr[swapArr[0]] !== arr[swapArr[1]]) {
            const [a, b] = swapArr;
            moves = { [a]: b, [b]: a };
          } else if (!st.tiles && prevArr && prevArr.length === n) {
            const ch = [];
            for (let i = 0; i < n; i++) if (prevArr[i] !== arr[i]) ch.push(i);
            if (ch.length === 2 && prevArr[ch[0]] === arr[ch[1]] && prevArr[ch[1]] === arr[ch[0]]) {
              const [ia, ib] = ch;
              moves = { [ia]: ib, [ib]: ia };
            }
          }
          const destinations = Object.keys(moves || {}).map(Number);
          travel = destinations.length ? {
            a: destinations[0], moves, start: t, dur: Math.min(duration ?? Infinity, TRAVEL[sk.id]), id: sk.id,
          } : null;
          if (travel && !st.tiles) {
            const heights = barEntries.map(entry => entry.currentH);
            destinations.forEach(i => { barEntries[i].currentH = heights[moves[i]]; });
          }
          prevArr = arr.slice();
        }
        const tp = travel ? clamp01((t - travel.start) / travel.dur) : 1;
        const traveling = !!travel && tp < 1;

        const barTops = [];
        for (let i = 0; i < n; i++) {
          const entry = barEntries[i];
          const v = arr[i];
          entry.holder.visible = v !== null;
          entry.idxSprite.visible = !st.tiles;
          const norm = max === min ? 0.55 : 0.22 + ((v - min) / (max - min)) * 0.78;
          const targetH = st.tiles ? currentBarW : 0.55 + norm * 2.25;
          entry.currentH = st.tiles ? targetH : THREE.MathUtils.lerp(entry.currentH, targetH, Math.min(1, dt * 14));

          const customColor = st.colors && st.colors[i];
          const isSwap = swapArr.includes(i);
          const isActive = activeArr.includes(i);
          const isSorted = sortedSet.has(i);
          const kind = (customColor && COLORS[customColor]) ? customColor : (isSwap ? 'swap' : isActive ? 'active' : isSorted ? 'sorted' : 'idle');
          const pal = COLORS[kind];

          // ---- per-actor modification motion ----
          let ox = 0, oy = 0, oz = 0, ry = 0, rz = 0, coc = 0;
          if (traveling && travel.moves[i] !== undefined) {
            const isA = i === travel.a;
            const other = barEntries[travel.moves[i]];
            const e = easeInOut(tp);
            const sn = Math.sin(Math.PI * tp);
            ox = (other.targetX - entry.targetX) * (1 - e);
            if (travel.id === 'spider') {
              // Web-Zip: bars are cocooned in silk, hoisted into the air, swung across and spun
              oy = sn * (isA ? 0.9 : 0.5);
              oz = (isA ? 0.8 : -0.8) * sn;
              ry = (isA ? 0.35 : -0.35) * sn;
              coc = 1 - Math.pow(tp, 3);
            } else if (travel.id === 'cat') {
              // The paw nudges the tile along the floor with a slight turn.
              oz = (isA ? 0.48 : -0.38) * sn;
              ry = (isA ? 0.28 : -0.22) * sn;
            } else if (travel.id === 'puppy') {
              // Nose-Plow & Fetch-Hop: one bar is bulldozed by the snout, the other bounds over it
              if (isA) {
                oz = 0.3 * sn;
                rz = Math.sin(tp * 40) * 0.025;
              } else {
                oy = Math.abs(Math.sin(tp * Math.PI * 3)) * 0.55;
                oz = -0.75 * sn;
              }
            } else {
              oy = sn * 0.4;
            }
          }
          entry.holder.position.set(entry.targetX + ox, oy, -0.2 + oz);
          entry.holder.rotation.set(0, ry, rz);

          entry.cocoon.visible = coc > 0.02;
          if (entry.cocoon.visible) {
            entry.cocoon.scale.set(barW_of(entry) * 1.3, entry.currentH * 1.08 + 0.12, barW_of(entry) * 1.3);
            entry.cocoon.position.y = entry.currentH / 2;
            entry.cocoon.userData.mats.forEach((m, k) => (m.opacity = entry.cocoon.userData.base[k] * coc));
          }

          entry.mesh.scale.y = entry.currentH;
          entry.mesh.position.y = entry.currentH / 2 + (isSwap && !traveling ? Math.abs(Math.sin(t * 7)) * 0.16 : 0);
          entry.meshMat.color.lerp(new THREE.Color(pal.color), Math.min(1, dt * 12));
          entry.meshMat.emissive.lerp(new THREE.Color(pal.emissive), Math.min(1, dt * 12));
          entry.meshMat.emissiveIntensity = pal.intensity;

          entry.wire.scale.y = entry.currentH;
          entry.wire.position.y = entry.mesh.position.y;
          entry.wireMat.color.setHex(isSwap ? 0xfbbf24 : 0xfde047);
          entry.wireMat.opacity = isSwap ? 0.9 : isActive ? 0.55 : 0;

          const lbl = st.labels && st.labels[i] !== undefined ? st.labels[i] : v;
          if (entry.lastLabel !== lbl) {
            entry.valMat.map.dispose();
            entry.valMat.map = makeLabelTexture(lbl);
            entry.valMat.needsUpdate = true;
            entry.lastLabel = lbl;
          }
          entry.valSprite.position.y = Math.max(0.32, entry.currentH * 0.5);

          barTops.push(new THREE.Vector3(entry.holder.position.x, entry.currentH + oy + 0.12, entry.holder.position.z));
        }

        const focus = (traveling ? [travel.a, ...Object.keys(travel.moves).map(Number).filter(i => i !== travel.a)] :
          swapArr.length ? swapArr : activeArr).filter((i) => i >= 0 && i < n);
        const pA = focus.length > 0 ? barTops[focus[0]] : null;
        const pB = focus.length > 1 ? barTops[focus[1]] : null;
        const midBar = barTops[Math.floor(n / 2)] || new THREE.Vector3(0, 1.5, -0.2);
        const allDone = done && (sortedSet.size >= n || focus.length === 0);

        webBgGroup.visible = isSpider;
        spider.root.visible = isSpider;
        cat.root.visible = isCat;
        pawBadge.visible = isCat && !!pB;
        puppy.root.visible = isPuppy;
        boneBadge.visible = isPuppy && !!pB;
        examA.visible = isExam && !!pA;
        examB.visible = isExam && !!pB;
        webBeam1.visible = false;
        webBeam2.visible = false;
        zzzSprites.forEach((z) => (z.visible = false));

        // =========== SPIDER-MAN: living breathing superhero, swings & web-zips bars ===========
        if (isSpider) {
          const breath = 1 + Math.sin(t * 2.4) * 0.022;
          spider.body.scale.set(1, breath, 1);
          if (allDone) {
            spider.rope.visible = false;
            spider.body.rotation.z = THREE.MathUtils.lerp(spider.body.rotation.z, 0, dt * 8);
            spider.body.rotation.x = THREE.MathUtils.lerp(spider.body.rotation.x, 0.12 + Math.sin(t * 2.4) * 0.03, dt * 8);
            spider.root.position.lerp(new THREE.Vector3(midBar.x, midBar.y + 0.95 + Math.sin(t * 2.4) * 0.03, -0.2), dt * 8);
            spider.leftArm.shoulder.rotation.z = -2.35 + Math.sin(t * 2.8) * 0.12;
            spider.rightArm.shoulder.rotation.z = 2.35 - Math.sin(t * 2.8) * 0.12;
            spider.leftArm.elbow.rotation.x = -0.35 + Math.sin(t * 2.2) * 0.08;
            spider.rightArm.elbow.rotation.x = -0.35 + Math.cos(t * 2.2) * 0.08;
            spider.legL.hip.rotation.x = -0.35;
            spider.legR.hip.rotation.x = -0.35;
            spider.legL.knee.rotation.x = 0.65;
            spider.legR.knee.rotation.x = 0.65;
            spider.headGroup.rotation.y = Math.sin(t * 1.3) * 0.28;
          } else {
            spider.rope.visible = true;
            spider.body.rotation.z = THREE.MathUtils.lerp(spider.body.rotation.z, Math.PI, dt * 10);
            spider.body.rotation.x = Math.sin(t * 1.9) * 0.08;
            const swayX = Math.sin(t * 2.1) * 0.14;
            const hangY = (traveling ? 4.7 : 4.2) + Math.sin(t * 2.6) * 0.09;
            const targetSpider = new THREE.Vector3(
              pA && pB ? (pA.x + pB.x) * 0.5 : pA ? pA.x * 0.5 : swayX,
              hangY,
              0.1
            );
            spider.root.position.lerp(targetSpider, dt * 8);
            spider.legL.hip.rotation.x = -0.45 + Math.sin(t * 2.2) * 0.08;
            spider.legL.knee.rotation.x = 0.95 + Math.sin(t * 2.2) * 0.1;
            spider.legR.hip.rotation.x = -0.25 - Math.sin(t * 2.2) * 0.08;
            spider.legR.knee.rotation.x = 0.65 - Math.sin(t * 2.2) * 0.1;
            const pull = traveling ? Math.sin(t * 14) * 0.16 : Math.sin(t * 3.0) * 0.05;
            spider.leftArm.shoulder.rotation.z = (pA ? -0.55 : -0.25) + pull;
            spider.rightArm.shoulder.rotation.z = (pB ? 0.55 : 0.25) - pull;
            spider.leftArm.elbow.rotation.x = (pA ? -0.42 : -0.2) + Math.sin(t * 4) * 0.06;
            spider.rightArm.elbow.rotation.x = (pB ? -0.42 : -0.2) + Math.cos(t * 4) * 0.06;
            spider.headGroup.rotation.y = pA ? THREE.MathUtils.clamp((pA.x - spider.root.position.x) * 0.18, -0.45, 0.45) : Math.sin(t * 1.4) * 0.28;

            spider.root.updateMatrixWorld(true);
            if (pA) {
              const hL = new THREE.Vector3();
              spider.leftHand.getWorldPosition(hL);
              alignBeam(webBeam1, hL, pA);
            }
            if (pB) {
              const hR = new THREE.Vector3();
              spider.rightHand.getWorldPosition(hR);
              alignBeam(webBeam2, hR, pB);
            }
          }
        }

        function showZzz(basePos) {
          zzzSprites.forEach((sp, k) => {
            const phase = (t * 0.65 + k * 0.33) % 1;
            sp.visible = true;
            sp.position.set(basePos.x + 0.25 + phase * 0.45, basePos.y + 1.05 + phase * 0.9, basePos.z + 0.2);
            sp.material.opacity = Math.sin(phase * Math.PI);
          });
        }

        // =========== CAT: living 4-legged kitten — sleeps with Zzz, walks with 4 legs, pushes blocks ===========
        if (isCat) {
          const breath = 1 + Math.sin(t * 2.2) * 0.012;
          cat.body.scale.set(1, breath, 1);
          if (sleeping) {
            cat.root.position.lerp(new THREE.Vector3(-2.6, -0.18 + Math.sin(t * 2.0) * 0.015, 0.95), dt * 8);
            cat.root.rotation.y = THREE.MathUtils.lerp(cat.root.rotation.y, 0.35, dt * 8);
            cat.body.rotation.x = THREE.MathUtils.lerp(cat.body.rotation.x, 0.14, dt * 8);
            cat.headGroup.rotation.x = 0.48 + Math.sin(t * 2.0) * 0.04;
            cat.headGroup.rotation.y = 0.15;
            cat.headGroup.rotation.z = 0.08;
            cat.frontLegL.rotation.x = -1.25;
            cat.frontLegR.rotation.x = -1.25;
            cat.backLegL.rotation.x = 0.85;
            cat.backLegR.rotation.x = 0.85;
            cat.tail.rotation.z = 0.55 + Math.sin(t * 1.4) * 0.06;
            if (cat.ears) cat.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * 1.7 + k * 2) > 0.9 ? 0.18 : 0.0));
            pawBadge.visible = false;
            showZzz(cat.root.position);
          } else if (pA) {
            const isSwapping = swapArr.length > 0;
            const activeX = traveling ? barTops[travel.a].x : pA.x;
            const activeZ = traveling ? barTops[travel.a].z : pA.z;
            const faceDir = traveling ? Math.sign(barEntries[travel.a].targetX - barEntries[travel.moves[travel.a]].targetX) :
              pB ? (pB.x >= activeX ? 1 : -1) : (activeX <= 0 ? 1 : -1);
            const pushOffset = currentBarW * 0.5 + 0.52;
            const tgtX = activeX - faceDir * pushOffset;
            const tgtZ = isSwapping || traveling ? activeZ + 0.18 : 0.78;

            const dist = Math.hypot(tgtX - cat.root.position.x, tgtZ - cat.root.position.z);
            const isWalking = dist > 0.12;
            const walkBob = isWalking ? Math.abs(Math.sin(t * 14)) * 0.06 : 0;

            cat.root.position.lerp(new THREE.Vector3(tgtX, walkBob, tgtZ), dt * 12);
            cat.root.rotation.y = THREE.MathUtils.lerp(cat.root.rotation.y, faceDir * 0.95, dt * 12);

            if (isWalking && !traveling) {
              const g = Math.sin(t * 14) * 0.55;
              cat.body.rotation.x = 0.08;
              cat.frontLegL.rotation.x = g;
              cat.backLegR.rotation.x = g * 0.85;
              cat.frontLegR.rotation.x = -g;
              cat.backLegL.rotation.x = -g * 0.85;
            } else if (traveling || isSwapping) {
              const pushCycle = Math.sin(t * 11) * 0.12;
              cat.body.rotation.x = 0.24 + Math.abs(pushCycle) * 0.4;
              cat.frontLegL.rotation.x = -1.12 + pushCycle;
              cat.frontLegR.rotation.x = -1.12 - pushCycle;
              cat.backLegL.rotation.x = 0.28;
              cat.backLegR.rotation.x = 0.28;
            } else {
              cat.body.rotation.x = 0.08;
              cat.frontLegL.rotation.x = -0.65 + Math.sin(t * 5) * 0.18;
              cat.frontLegR.rotation.x = -0.65 - Math.sin(t * 5) * 0.18;
              cat.backLegL.rotation.x = 0;
              cat.backLegR.rotation.x = 0;
            }

            cat.tail.rotation.z = Math.sin(t * 5) * 0.28;
            cat.headGroup.rotation.x = 0.05 + Math.sin(t * 2.2) * 0.03;
            cat.headGroup.rotation.y = -faceDir * 0.25 + Math.sin(t * 2.5) * 0.1;
            cat.headGroup.rotation.z = Math.sin(t * 1.4) * 0.07;
            if (cat.ears) cat.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * 4.5 + k * 1.7) * 0.09));
            if (pB) {
              pawBadge.position.lerp(new THREE.Vector3(pB.x, pB.y + 0.28 + Math.sin(t * 4) * 0.06, pB.z), dt * 12);
              pawBadge.rotation.y = t * 1.8;
            }
          } else {
            cat.root.position.lerp(new THREE.Vector3(midBar.x - 1.8, 0, 0.8), dt * 8);
            cat.root.rotation.y = THREE.MathUtils.lerp(cat.root.rotation.y, 0, dt * 8);
            cat.body.rotation.x = THREE.MathUtils.lerp(cat.body.rotation.x, 0, dt * 8);
            cat.frontLegL.rotation.x = Math.sin(t * 2) * 0.05;
            cat.frontLegR.rotation.x = -Math.sin(t * 2) * 0.05;
            cat.backLegL.rotation.x = 0;
            cat.backLegR.rotation.x = 0;
            cat.tail.rotation.z = Math.sin(t * 4) * 0.32;
            cat.headGroup.rotation.y = Math.sin(t * 1.2) * 0.32;
            cat.headGroup.rotation.z = Math.sin(t * 0.9) * 0.1;
            if (cat.ears) cat.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * 3 + k) * 0.07));
          }
        }

        // =========== DOG: living 4-legged Beagle — sleeps with Zzz, trots with 4 legs, pushes blocks ===========
        if (isPuppy) {
          const breath = 1 + Math.sin(t * 2.1) * 0.013;
          puppy.body.scale.set(1, breath, 1);
          if (sleeping) {
            puppy.root.position.lerp(new THREE.Vector3(-2.6, -0.2 + Math.sin(t * 1.9) * 0.015, 0.95), dt * 8);
            puppy.root.rotation.y = THREE.MathUtils.lerp(puppy.root.rotation.y, -0.45, dt * 8);
            puppy.body.rotation.x = THREE.MathUtils.lerp(puppy.body.rotation.x, 0.14, dt * 8);
            puppy.headGroup.rotation.x = 0.45 + Math.sin(t * 1.9) * 0.04;
            puppy.headGroup.rotation.y = -0.15;
            puppy.headGroup.rotation.z = -0.06;
            puppy.frontLegL.rotation.x = -1.2;
            puppy.frontLegR.rotation.x = -1.2;
            puppy.backLegL.rotation.x = 0.85;
            puppy.backLegR.rotation.x = 0.85;
            puppy.tail.rotation.z = 0.25 + Math.sin(t * 1.4) * 0.06;
            if (puppy.ears) puppy.ears.forEach((e, k) => (e.rotation.x = 0.05));
            boneBadge.visible = false;
            showZzz(puppy.root.position);
          } else if (pA) {
            const isSwapping = swapArr.length > 0;
            const activeX = traveling ? barTops[travel.a].x : pA.x;
            const activeZ = traveling ? barTops[travel.a].z : pA.z;
            const faceDir = traveling ? Math.sign(barEntries[travel.a].targetX - barEntries[travel.moves[travel.a]].targetX) :
              pB ? (pB.x >= activeX ? 1 : -1) : (activeX <= 0 ? 1 : -1);
            const pushOffset = currentBarW * 0.5 + 0.68;
            const tgtX = activeX - faceDir * pushOffset;
            const tgtZ = isSwapping || traveling ? activeZ + 0.18 : 0.82;

            const dist = Math.hypot(tgtX - puppy.root.position.x, tgtZ - puppy.root.position.z);
            const isWalking = dist > 0.12;
            const walkBob = isWalking ? Math.abs(Math.sin(t * 15)) * 0.07 : 0;

            puppy.root.position.lerp(new THREE.Vector3(tgtX, walkBob, tgtZ), dt * 12);
            puppy.root.rotation.y = THREE.MathUtils.lerp(puppy.root.rotation.y, faceDir * 1.02, dt * 12);

            if (isWalking && !traveling) {
              const g = Math.sin(t * 15) * 0.6;
              puppy.body.rotation.x = 0.05;
              puppy.frontLegL.rotation.x = g;
              puppy.backLegR.rotation.x = g * 0.9;
              puppy.frontLegR.rotation.x = -g;
              puppy.backLegL.rotation.x = -g * 0.9;
            } else if (traveling || isSwapping) {
              const pushCycle = Math.sin(t * 10) * 0.1;
              puppy.body.rotation.x = 0.2 + Math.abs(pushCycle) * 0.3;
              puppy.frontLegL.rotation.x = -1.02 + pushCycle;
              puppy.frontLegR.rotation.x = -1.02 - pushCycle;
              puppy.backLegL.rotation.x = 0.34;
              puppy.backLegR.rotation.x = 0.34;
            } else {
              puppy.body.rotation.x = 0.05;
              puppy.frontLegL.rotation.x = -0.35 + Math.sin(t * 5) * 0.15;
              puppy.frontLegR.rotation.x = -0.35 - Math.sin(t * 5) * 0.15;
              puppy.backLegL.rotation.x = 0;
              puppy.backLegR.rotation.x = 0;
            }

            puppy.headGroup.rotation.x = (traveling || isSwapping) ? 0.14 : 0.04 + Math.sin(t * 2.5) * 0.03;
            puppy.headGroup.rotation.y = -faceDir * 0.22 + Math.sin(t * 2.2) * 0.1;
            puppy.headGroup.rotation.z = Math.sin(t * 1.5) * 0.06;
            puppy.tail.rotation.z = Math.sin(t * (traveling ? 14 : 9)) * 0.45;
            if (puppy.tongue) puppy.tongue.rotation.x = 0.35 + Math.sin(t * 14) * 0.18;
            if (puppy.ears) puppy.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * (isWalking ? 15 : 6) + k) * (isWalking ? 0.16 : 0.08)));
            if (traveling && t - lastDustT > 0.06) {
              lastDustT = t;
              spawnDust(barTops[travel.a].x, barTops[travel.a].z + 0.6);
            }
            if (pB) {
              boneBadge.position.lerp(new THREE.Vector3(pB.x, pB.y + 0.28 + Math.sin(t * 4) * 0.06, pB.z), dt * 12);
              boneBadge.rotation.y = t * 2.2;
            }
          } else {
            puppy.root.position.lerp(new THREE.Vector3(midBar.x - 1.8, 0, 0.8), dt * 8);
            puppy.root.rotation.y = THREE.MathUtils.lerp(puppy.root.rotation.y, -Math.PI * 0.35, dt * 8);
            puppy.body.rotation.x = THREE.MathUtils.lerp(puppy.body.rotation.x, 0, dt * 8);
            puppy.headGroup.rotation.x = 0.06 + Math.sin(t * 2.1) * 0.03;
            puppy.headGroup.rotation.y = Math.sin(t * 1.2) * 0.22;
            puppy.headGroup.rotation.z = Math.sin(t * 0.9) * 0.08;
            puppy.frontLegL.rotation.x = 0;
            puppy.frontLegR.rotation.x = 0;
            puppy.backLegL.rotation.x = 0;
            puppy.backLegR.rotation.x = 0;
            puppy.tail.rotation.z = Math.sin(t * 9) * 0.42;
            if (puppy.tongue) puppy.tongue.rotation.x = 0.35 + Math.sin(t * 13) * 0.2;
            if (puppy.ears) puppy.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * 5 + k) * 0.06));
          }
        }

        if (isExam && pA) {
          examA.position.lerp(new THREE.Vector3(pA.x, pA.y + 0.38 + Math.sin(t * 4) * 0.06, pA.z), dt * 14);
          if (pB) {
            examB.position.lerp(new THREE.Vector3(pB.x, pB.y + 0.38 + Math.cos(t * 4) * 0.06, pB.z), dt * 14);
          }
        }

        // dust update
        dust.forEach((d) => {
          if (d.life <= 0) return;
          d.life -= dt;
          if (d.life <= 0) { d.m.visible = false; return; }
          d.m.position.x += d.vx * dt;
          d.m.position.y += d.vy * dt;
          d.m.position.z += d.vz * dt;
          const k = 1 - d.life / 0.7;
          d.m.scale.setScalar(0.07 + k * 0.2);
          d.m.material.opacity = (1 - k) * 0.55;
        });
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      camera.aspect = w / height;
      camera.fov = stageFov(camera.aspect);
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      disposeSceneObjects(scene);
      envTex.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-[340px] items-center justify-center rounded-lg bg-slate-950 text-sm text-slate-300">
        WebGL 3D is unavailable in this browser environment. Array: [{step.arr.join(', ')}]
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-[340px] w-full cursor-grab overflow-hidden rounded-lg bg-[radial-gradient(ellipse_at_top,_#172036_0%,_#060913_72%)] active:cursor-grabbing"
      aria-label={'3D Array visualisation: [' + step.arr.join(', ') + ']'}
    />
  );
}
