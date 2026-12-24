import ArrayStage from './ArrayStage.jsx';
import { createResultBlock3D, recordedResult, arrayLayout } from './resultBlock3D.js';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createFloor, disposeSceneObjects, observeViewport } from './studio.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createWebShift3D,
  stopActorVisual,
  createCat3D,
  createPuppy3D,
  createExamCone3D,
  createWebCocoon3D,
} from '../skins/actors3d.js';
import { createRobot3D, createRobotMarker3D, walkRobot, poseMagnoGrip, carryMagnoGrip, stopRobotVisual } from '../skins/robot3d.js';
import { createMagnoGripField, updateMagnoGripField, createActorImpact, updateActorImpact } from '../skins/actorEffects.js';
import { MOTION_DURATION, clamp01, consecutiveStep, planBlockMotion, motionPhase, blockPose } from '../engine/actorMotion.js';
function frameStage(camera, controls, tiles, skin) {
  const web = tiles && skin === 'spider';
  const shortTiles = tiles && !web;
  camera.position.set(skin === "exam" && !tiles ? 1.6 : 0, shortTiles ? 3.2 : 4.6, shortTiles ? 9.6 : 11.2);
  controls.target.set(0, shortTiles ? .82 : web ? 2.25 : 1.9, 0);
  controls.update();
}

const COLORS = {
  idle: { color: 0x2675cf, emissive: 0x0d4990, intensity: 0.25 },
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
  ctx.font = `800 ${Math.min(fontSize, Math.max(34, 180 / Math.max(1, String(text).length) * 2))}px Inter, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText(String(text), 130, 68, 155);
  ctx.fillStyle = textColor;
  ctx.fillText(String(text), 128, 64, 155);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function ArrayStage3D({ step, skin, isLast, isSleeping = false, resetNonce, stepDuration, stepKey, orbitEnabled = true, compact = false }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ step, skin, isLast, isSleeping });
  stateRef.current = { step, skin, isLast, isSleeping, stepDuration, stepKey };

  const controlsRef = useRef(null);
  const orbitRef = useRef(orbitEnabled);
  orbitRef.current = orbitEnabled;
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.enabled = orbitEnabled;
    controls.domElement.style.touchAction = orbitEnabled ? 'none' : 'pan-y pinch-zoom';
  }, [orbitEnabled]);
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
    const height = container.clientHeight || 340;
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
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.38;
    const stageFov = (aspect) => Math.max(35, THREE.MathUtils.radToDeg(2 * Math.atan(0.74 / aspect)));
    const camera = new THREE.PerspectiveCamera(stageFov(width / height), width / height, 0.1, 100);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI / 1.9;
    controlsRef.current = controls;
    controls.enabled = orbitRef.current;
    controls.domElement.style.touchAction = orbitRef.current ? 'none' : 'pan-y pinch-zoom';
    frameStage(camera, controls, stateRef.current.step.tiles, stateRef.current.skin.id);

    createFloor(scene);
    // Studio Lighting
    scene.add(new THREE.HemisphereLight(0xe9eef7, 0x68574c, 0.68));

    const keyLight = new THREE.DirectionalLight(0xfff2e4, 1.85);
    keyLight.position.set(4, 9, 6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.normalBias = 0.025;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x85cdff, 1.55);
    rimLight.position.set(-6, 5, -5);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 0.4, 20);
    warmFill.position.set(0, 2, 5);
    scene.add(warmFill);

    // Deeper 3D pedestal so Cat & Dog have room to stand in front and push bars with their paws!
    const platform = new THREE.Mesh(
      new RoundedBoxGeometry(10.5, 0.45, 3.2, 3, 0.08),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })
    );
    platform.position.set(0, -0.225, 0.25);
    platform.castShadow = true;
    platform.receiveShadow = true;
    scene.add(platform);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(10.6, 0.04, 3.26),
      new THREE.MeshStandardMaterial({ color: 0x273c52, roughness: 0.43, metalness: 0.35 })
    );
    trim.position.set(0, 0.0, 0.25);
    trim.receiveShadow = true;
    scene.add(trim);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(1, 0.025, 0.035),
      new THREE.MeshBasicMaterial({ color: 0x39c6eb, toneMapped: false }));
    strip.position.set(0, -0.085, 1.853);
    scene.add(strip);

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

    // Only construct an actor when the student selects it.
    let cat, puppy, spider, robot;
    function attach(make, scale) {
      const actor = make();
      actor.root.scale.setScalar(scale);
      scene.add(actor.root);
      return actor;
    }
    const examA = createExamCone3D(0x38bdf8);
    const examB = createExamCone3D(0xa3e635);
    scene.add(examA, examB);

    // swap tracking
    let lastStepRef = null;
    let lastSkin = null;
    let lastKey = null;
    let prevArr = null;
    let travel = null; // { a, b, start, dur, mode }

    const webBeamMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.92 });
    const webBeam1 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 8), webBeamMat);
    const webBeam2 = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 8), webBeamMat);
    scene.add(webBeam1, webBeam2);
    const robotMarkers = [createRobotMarker3D(), createRobotMarker3D()];
    robotMarkers.forEach(marker => { marker.visible = false; scene.add(marker); });
    const fields=[createMagnoGripField(),createMagnoGripField()];
    fields.forEach(field=>scene.add(field.root));
    const pawSpark=createActorImpact(0xffba75),dogDust=createActorImpact(0xd7bc91);
    scene.add(pawSpark.root,dogDust.root);

    let barEntries = [];
    let lastCount = -1, lastReserve = false;
    const resultBlock=createResultBlock3D();
    const register=resultBlock.root;scene.add(register);
    if(compact){camera.position.set(0,2.2,5.7);controls.target.set(1.05,.60,0);controls.update();}
    let currentBarW = 0.8;
    const barW_of = () => currentBarW;

    function rebuildBars(count,reserve=false) {
      disposeSceneObjects(barsGroup);
      barsGroup.clear();
      barEntries = [];
      const {spacing,startX,barWidth:barW,platformWidth:platW,registerX}=arrayLayout(count,reserve);
      currentBarW = barW;
      register.position.set(registerX,0,-.2);
      platform.scale.x = platW / 10.5;
      trim.scale.x = platW / 10.6;
      strip.scale.x = platW - 0.2;

      for (let i = 0; i < count; i++) {
        const holder = new THREE.Group();
        const x = startX + i * spacing;
        holder.position.set(x, 0, -0.2);

        const meshMat = new THREE.MeshStandardMaterial({
          color: COLORS.idle.color,
          emissive: COLORS.idle.emissive,
          emissiveIntensity: COLORS.idle.intensity,
          roughness: 0.22,
          metalness: 0.32,
        });
        const boxGeo = new RoundedBoxGeometry(barW, 1, barW, 3, 0.06);
        const mesh = new THREE.Mesh(boxGeo, meshMat);
        mesh.position.y = 0.5;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        holder.add(mesh);

        const edgesGeo = new THREE.EdgesGeometry(boxGeo, 12);
        const wireMat = new THREE.LineBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0 });
        const wire = new THREE.LineSegments(edgesGeo, wireMat);
        wire.position.y = 0.5;
        wire.scale.set(1.04, 1.01, 1.04);
        holder.add(wire);

        const valTex = makeLabelTexture(0);
        const valMat = new THREE.SpriteMaterial({ map: valTex, transparent: true, depthTest: false });
        const valSprite = new THREE.Sprite(valMat);
        valSprite.scale.set(barW * 1.62, barW * 0.81, 1);
        valSprite.position.set(0, 0.36, barW * 0.58);
        holder.add(valSprite);

        const idxTex = makeLabelTexture(i, 'transparent', '#94a3b8', 72);
        const idxMat = new THREE.SpriteMaterial({ map: idxTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
        const idxSprite = new THREE.Sprite(idxMat);
        idxSprite.scale.set(0.78, 0.39, 1);
        idxSprite.position.set(x, -0.245, 1.88);
        barsGroup.add(idxSprite);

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
      lastCount = count;lastReserve=reserve;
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

    function followContact(actor, anchor, tile, direction, depth, weight) {
      const tip = anchor.getWorldPosition(new THREE.Vector3());
      actor.root.position.x += (tile.x - direction*(currentBarW/2+.015)-tip.x)*Math.min(1,weight);
      actor.root.position.z += (tile.z+depth-tip.z)*Math.min(1,weight);
    }

    let animId = 0;
    const clock = new THREE.Clock();

    function animate() {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const { step: st, skin: sk, isLast: done, isSleeping: sleeping, stepDuration: duration, stepKey: key } = stateRef.current;

      if (st && Array.isArray(st.arr)) {
        const arr = st.arr;
        const n = arr.length;
        const reserve=Array.isArray(st.resultRegisters)||!!st.returnInfo;
        if(n!==lastCount||reserve!==lastReserve)rebuildBars(n,reserve);
        resultBlock.update(recordedResult(st));

        const min = Math.min(...arr);
        const max = Math.max(...arr);
        const sortedSet = new Set(st.sorted || []);
        const swapArr = st.swap || [];
        const activeArr = st.active || [];

        const isSpider = sk.id === 'spider';
        const isCat = sk.id === 'cat';
        const isPuppy = sk.id === 'puppy';
        const isExam = sk.id === 'exam';
        const isRobot = sk.id === 'robot';

        // Advance only when the recorded step changes; a render or a character
        // switch must not replay a swap. Random seeks settle immediately.
        const stepChanged = key == null ? st !== lastStepRef : key !== lastKey;
        if (stepChanged || sk.id !== lastSkin) {
          const adjacent = key == null ? !!lastStepRef : consecutiveStep(lastKey,key);
          const plan = stepChanged ? planBlockMotion(prevArr,st,{adjacent,explicit:!!lastStepRef && adjacent}) : null;
          const destinations=Object.keys(plan?.moves||{}).map(Number);
          travel=destinations.length?{
            a:destinations[0],moves:plan.moves,kinds:plan.kinds,start:t,
            dur:Math.max(.04,Math.min((duration??Infinity)*.96,MOTION_DURATION[sk.id]??.6)),id:sk.id,
          }:null;
          if(travel&&!st.tiles){
            const heights=barEntries.map(entry=>entry.currentH);
            destinations.forEach(i=>{barEntries[i].currentH=heights[travel.moves[i]]??1;});
          }
          lastKey=key;lastStepRef=st;lastSkin=sk.id;prevArr=arr.slice();
        }
        const tp=travel?clamp01((t-travel.start)/travel.dur):1;
        const traveling=!!travel&&tp<1;
        const motion=motionPhase(travel?.id??sk.id,tp);
        const {slide,grip}=motion;

        const barTops = [];
        for (let i = 0; i < n; i++) {
          const entry = barEntries[i];
          const v = arr[i];
          entry.holder.visible = v !== null && !(traveling && slide < 0.8 && st.revealAfter?.includes(i));
          entry.idxSprite.visible = !st.tiles && !st.scalarStage;
          const norm = max === min ? 0.55 : 0.22 + ((v - min) / (max - min)) * 0.78;
          const targetH = st.tiles ? currentBarW : 0.55 + norm * 2.25;
          entry.currentH = st.tiles ? targetH : THREE.MathUtils.lerp(entry.currentH, targetH, Math.min(1, dt * 14));

          const customColor = st.colors && st.colors[i];
          const isSwap = swapArr.includes(i);
          const isActive = activeArr.includes(i);
          const isSorted = sortedSet.has(i);
          const kind = (customColor && COLORS[customColor]) ? customColor : (isSwap ? 'swap' : isActive ? 'active' : isSorted ? 'sorted' : 'idle');
          const pal = COLORS[kind];

          // Five distinct trajectories, each ending at the actual destination.
          const travelingHere=traveling&&travel.moves[i]!==undefined;
          const pose=travelingHere?blockPose(travel.id,tp,{
            sourceX:barEntries[travel.moves[i]].targetX,targetX:entry.targetX,
            width:currentBarW,primary:i===travel.a,kind:travel.kinds[i],
          }):{x:0,y:0,z:0,rx:0,ry:0,rz:0,cocoon:0,flash:0};
          const coc=pose.cocoon,oy=pose.y;
          entry.holder.position.set(entry.targetX+pose.x,oy,-.2+pose.z);
          entry.holder.rotation.set(pose.rx,pose.ry,pose.rz);

          entry.cocoon.visible = coc > 0.02;
          if (entry.cocoon.visible) {
            entry.cocoon.scale.set(barW_of(entry) * 1.3, entry.currentH * 1.08 + 0.12, barW_of(entry) * 1.3);
            entry.cocoon.position.y = entry.currentH / 2;
            entry.cocoon.userData.mats.forEach((m, k) => (m.opacity = entry.cocoon.userData.base[k] * coc));
          }

          entry.mesh.scale.y = entry.currentH;
          entry.mesh.position.y = entry.currentH / 2;
          entry.meshMat.color.lerp(new THREE.Color(pal.color), Math.min(1, dt * 12));
          entry.meshMat.emissive.lerp(new THREE.Color(pal.emissive), Math.min(1, dt * 12));
          entry.meshMat.emissiveIntensity = pal.intensity + pose.flash*.48;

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
          entry.valSprite.position.y = st.tiles ? Math.max(0.15, entry.currentH * 0.58) : Math.max(0.32, entry.currentH * 0.5);

          barTops.push(new THREE.Vector3(entry.holder.position.x, entry.currentH + oy + 0.12, entry.holder.position.z));
        }

        const focus = (traveling ? [travel.a, ...Object.keys(travel.moves).map(Number).filter(i => i !== travel.a)] :
          swapArr.length ? swapArr : activeArr).filter((i) => i >= 0 && i < n);
        const pA = focus.length > 0 ? barTops[focus[0]] : null;
        const pB = focus.length > 1 ? barTops[focus[1]] : null;
        const midBar = barTops[Math.floor(n / 2)] || new THREE.Vector3(0, 1.5, -0.2);
        const allDone = done && !traveling && (sortedSet.size >= n || focus.length === 0);

        webBgGroup.visible = isSpider;
        if (sk.id === 'cat') cat ??= attach(createCat3D, 1.7);
        if (sk.id === 'puppy') puppy ??= attach(createPuppy3D, 1.5);
        if (sk.id === 'spider') spider ??= attach(createWebShift3D, 1);
        if (isRobot) robot ??= attach(createRobot3D, 1.02);
        if (spider) spider.root.visible = isSpider;
        if (robot) robot.root.visible = isRobot;
        if (cat) cat.root.visible = isCat;
        if (puppy) puppy.root.visible = isPuppy;
        examA.visible = isExam && !!pA;
        examB.visible = isExam && !!pB;
        webBeam1.visible = false;
        webBeam2.visible = false;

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

        // MagnoGrip: open the mechanical clamps, lock the local fields,
        // lift, move along separate lanes, lower, then release. No webs.
        robotMarkers.forEach(marker=>{marker.visible=false;});
        fields.forEach(field=>{field.root.visible=false;});
        pawSpark.root.visible=false;dogDust.root.visible=false;
        if(isRobot){
          const target=pA||midBar;
          const targetX=traveling&&pB?(pA.x+pB.x)*.5:target.x;
          const direction=targetX>0?-1:1;
          const x=targetX+direction*Math.max(.43,currentBarW*.62);
          walkRobot(robot,new THREE.Vector3(x,.025,1.12),{
            dt,time:t,active:!!pA&&!sleeping,working:traveling,
          });
          if(traveling){
            const held=barEntries[travel.a];
            if(held)carryMagnoGrip(robot,held.holder.position,{...motion,width:currentBarW,height:held.currentH,dt,time:t});
            else poseMagnoGrip(robot,{...motion,progress:tp,hasSecond:false,heading:Math.PI});

            focus.slice(0,2).forEach((index,k)=>{
              const entry=barEntries[index];
              if(!entry?.holder.visible)return;
              updateMagnoGripField(fields[k],{
                x:entry.holder.position.x,y:entry.holder.position.y,z:entry.holder.position.z,
                height:entry.currentH,width:currentBarW,grip:motion.grip*(k===0?.45:1),lift:motion.lift,time:t,
              });
            });
          } else {
            [pA,pB].forEach((point,index)=>{
              if(!point||sleeping)return;
              const marker=robotMarkers[index];marker.visible=true;
              marker.position.copy(point);marker.position.y-=.04;
              marker.scale.setScalar(Math.max(.35,currentBarW*1.45)*(1+Math.sin(t*4)*.08));
              marker.rotation.y=t;
            });
          }
        }

        // Cat motion alternates between walking, resting, and a single-paw reach.
        if (isCat) {
          let contact = null;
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
          } else if (pA) {
            const isSwapping = swapArr.length > 0;
            const activeX = traveling ? barTops[travel.a].x : pA.x;
            const activeZ = traveling ? barTops[travel.a].z : pA.z;
            const faceDir = traveling ? (Math.sign(barEntries[travel.a].targetX - barEntries[travel.moves[travel.a]].targetX) || (activeX<=0?1:-1)) :
              pB ? (pB.x >= activeX ? 1 : -1) : (activeX <= 0 ? 1 : -1);
            const pushOffset = currentBarW * 0.5 + 0.52;
            const tgtX = activeX - faceDir * pushOffset;
            const tgtZ = isSwapping || traveling ? activeZ + 0.18 : 0.78;

            const dist = Math.hypot(tgtX - cat.root.position.x, tgtZ - cat.root.position.z);
            const isWalking = dist > 0.12;
            const walkBob = isWalking ? Math.abs(Math.sin(t * 14)) * 0.06 : 0;

            cat.root.position.lerp(new THREE.Vector3(tgtX, traveling ? .34*motion.impact : walkBob, tgtZ), Math.min(1,dt*(traveling?18:12)));
            cat.root.rotation.y = THREE.MathUtils.lerp(cat.root.rotation.y, faceDir * (traveling ? 1.34 : 0.95), dt * 12);

            if (isWalking && !traveling) {
              const g = Math.sin(t * 14) * 0.55;
              cat.body.rotation.x = 0.08;
              cat.frontLegL.rotation.x = g;
              cat.backLegR.rotation.x = g * 0.85;
              cat.frontLegR.rotation.x = -g;
              cat.backLegL.rotation.x = -g * 0.85;
            } else if (traveling) {
              cat.body.rotation.x = tp<.20 ? .18*grip : -.18*motion.impact+.055;
              const reach = -.20 - grip*1.05 - motion.impact*.27;
              cat.frontLegL.rotation.x = faceDir > 0 ? reach : -0.12;
              cat.frontLegR.rotation.x = faceDir < 0 ? reach : -0.12;
              cat.backLegL.rotation.x = Math.sin(slide * Math.PI * 3) * 0.24;
              cat.backLegR.rotation.x = -cat.backLegL.rotation.x;
              contact = { direction: faceDir };
            } else {
              cat.body.rotation.x = 0.08;
              cat.frontLegL.rotation.x = -0.05 + Math.sin(t * 5) * 0.06;
              cat.frontLegR.rotation.x = -0.05 - Math.sin(t * 5) * 0.06;
              cat.backLegL.rotation.x = 0;
              cat.backLegR.rotation.x = 0;
            }

            cat.tail.rotation.z = traveling ? -.35*faceDir*motion.impact + Math.sin(t*8)*.16 : Math.sin(t * 5) * 0.28;
            cat.headGroup.rotation.x = 0.05 + Math.sin(t * 2.2) * 0.03;
            cat.headGroup.rotation.y = -faceDir * 0.25 + Math.sin(t * 2.5) * 0.1;
            cat.headGroup.rotation.z = Math.sin(t * 1.4) * 0.07;
            if (cat.ears) cat.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * 4.5 + k * 1.7) * 0.09));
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
          if (contact) {
            const paw = contact.direction > 0 ? cat.frontLegL : cat.frontLegR;
            followContact(cat, paw.userData.contact, barTops[travel.a], contact.direction, currentBarW*.17, Math.min(1,grip*1.35));
            const entry=barEntries[travel.a];
            updateActorImpact(pawSpark,{x:entry.holder.position.x,y:.12,z:entry.holder.position.z,energy:motion.impact,time:t,kind:'cat'});
          }
        }

        // The dog keeps its forelegs low while it pushes with its nose.
        if (isPuppy) {
          let contact = null;
          const breath = 1 + Math.sin(t * 2.1) * 0.013;
          puppy.body.scale.set(1, breath, 1);
          if (sleeping) {
            puppy.headGroup.position.y = 0.91;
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
          } else if (pA) {
            const isSwapping = swapArr.length > 0;
            const activeX = traveling ? barTops[travel.a].x : pA.x;
            const activeZ = traveling ? barTops[travel.a].z : pA.z;
            const faceDir = traveling ? (Math.sign(barEntries[travel.a].targetX - barEntries[travel.moves[travel.a]].targetX) || (activeX<=0?1:-1)) :
              pB ? (pB.x >= activeX ? 1 : -1) : (activeX <= 0 ? 1 : -1);
            const pushOffset = currentBarW * 0.5 + 0.68;
            const tgtX = activeX - faceDir * pushOffset;
            const tgtZ = isSwapping || traveling ? activeZ + 0.18 : 0.82;

            const dist = Math.hypot(tgtX - puppy.root.position.x, tgtZ - puppy.root.position.z);
            const isWalking = dist > 0.12;
            const walkBob = isWalking ? Math.abs(Math.sin(t * 15)) * 0.07 : 0;

            puppy.root.position.lerp(new THREE.Vector3(tgtX, walkBob, tgtZ), dt * 12);
            puppy.root.rotation.y = THREE.MathUtils.lerp(puppy.root.rotation.y, faceDir * (traveling ? 1.42 : 1.02), dt * 12);

            if (isWalking && !traveling) {
              const g = Math.sin(t * 15) * 0.6;
              puppy.body.rotation.x = 0.05;
              puppy.frontLegL.rotation.x = g;
              puppy.backLegR.rotation.x = g * 0.9;
              puppy.frontLegR.rotation.x = -g;
              puppy.backLegL.rotation.x = -g * 0.9;
            } else if (traveling) {
              contact = { grip, direction: faceDir };
              puppy.body.rotation.x = .05 + grip*.18;
              const gait = Math.sin(slide * Math.PI * 4) * 0.28;
              puppy.frontLegL.rotation.x = gait;
              puppy.frontLegR.rotation.x = -gait;
              puppy.backLegR.rotation.x = gait * 0.8;
              puppy.backLegL.rotation.x = -gait * 0.8;
            } else {
              puppy.body.rotation.x = 0.05;
              puppy.frontLegL.rotation.x = -.04 + Math.sin(t * 5) * .05;
              puppy.frontLegR.rotation.x = -.04 - Math.sin(t * 5) * .05;
              puppy.backLegL.rotation.x = 0;
              puppy.backLegR.rotation.x = 0;
            }

            puppy.headGroup.position.y = THREE.MathUtils.lerp(puppy.headGroup.position.y, traveling ? 0.91 - grip * 0.25 : 0.91, Math.min(1, dt * 14));
            puppy.headGroup.rotation.x = traveling ? 0.12 + grip * 0.38 : 0.04 + Math.sin(t * 2.5) * 0.03;
            puppy.headGroup.rotation.y = -faceDir * 0.22 + Math.sin(t * 2.2) * 0.1;
            puppy.headGroup.rotation.z = Math.sin(t * 1.5) * 0.06;
            puppy.tail.rotation.z = Math.sin(t * (traveling ? 7 : 3)) * 0.24;
            if (puppy.tongue) puppy.tongue.rotation.x = 0.35 + Math.sin(t * 14) * 0.18;
            if (puppy.ears) puppy.ears.forEach((e, k) => (e.rotation.x = Math.sin(t * (isWalking ? 15 : 6) + k) * (isWalking ? 0.16 : 0.08)));
          } else {
            puppy.headGroup.position.y = 0.91;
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
          if(contact){
            followContact(puppy,puppy.nose,barTops[travel.a],contact.direction,currentBarW*.12,Math.min(1,grip*1.35));
            const entry=barEntries[travel.a];
            updateActorImpact(dogDust,{x:entry.holder.position.x-contact.direction*currentBarW*.40,y:.025,z:entry.holder.position.z,energy:motion.impact,time:t,kind:'puppy'});
          }
        }

        if (isExam && pA) {
          examA.position.lerp(new THREE.Vector3(pA.x, pA.y + 0.38 + Math.sin(t * 4) * 0.06, pA.z), dt * 14);
          if (pB) {
            examB.position.lerp(new THREE.Vector3(pB.x, pB.y + 0.38 + Math.cos(t * 4) * 0.06, pB.z), dt * 14);
          }
        }

      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    const observer = observeViewport(container, camera, renderer, stageFov);

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      keyLight.shadow.dispose();
      stopRobotVisual(robot);
      [cat,puppy,spider].forEach(stopActorVisual);
      disposeSceneObjects(scene);
      environment.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="relative py-11"><p className="px-4 text-xs text-slate-300">2D fallback · WebGL unavailable</p><ArrayStage step={step} skin={skin} stepKey={JSON.stringify(step.arr)}/></div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={compact?"canvas-host compact-result-canvas":"canvas-host"}
      aria-label={step.tiles
        ? '3D digit visualization: ' + Object.values(step.labels).join(' ')
        : '3D array visualization: [' + step.arr.join(', ') + ']' + ((step.returnInfo||step.resultRegisters?.at(-1)) ? '. Result: '+(step.returnInfo||step.resultRegisters.at(-1)).name+' = '+JSON.stringify((step.returnInfo||step.resultRegisters.at(-1)).value) : '')}
    />
  );
}
