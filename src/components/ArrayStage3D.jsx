import ArrayStage from './ArrayStage.jsx';
import { createResultBlock3D, recordedResult, arrayLayout } from './resultBlock3D.js';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createFloor, disposeSceneObjects, observeViewport } from './studio.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createExamCone3D, createWebCocoon3D } from '../skins/actors3d.js';
import { createRobotMarker3D } from '../skins/robot3d.js';
import { actorSlot, actorAnchor, placeActor, updateFinalActor } from '../skins/finalActors.js';
import { createMagnoGripField, updateMagnoGripField, createActorImpact, updateActorImpact } from '../skins/actorEffects.js';
import { MOTION_DURATION, clamp01, consecutiveStep, planBlockMotion, motionPhase, blockPose } from '../engine/actorMotion.js';
function frameStage(camera, controls, tiles, skin) {
  const web = false;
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width<700?1.35:2));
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

    const barsGroup = new THREE.Group();
    scene.add(barsGroup);

    const actors=actorSlot(scene);
    const examA = createExamCone3D(0x38bdf8);
    const examB = createExamCone3D(0xa3e635);
    scene.add(examA, examB);

    // swap tracking
    let lastStepRef = null;
    let lastSkin = null;
    let lastKey = null;
    let prevArr = null;
    let travel = null; // { a, b, start, dur, mode }

    const webBeamMat = new THREE.MeshBasicMaterial({ color: 0x67f5ff, transparent: true, opacity: 0.85, toneMapped:false });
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

        const actor=actors.select(sk.id);
        examA.visible=isExam&&!!pA;examB.visible=isExam&&!!pB;
        webBeam1.visible=false;webBeam2.visible=false;
        robotMarkers.forEach(m=>m.visible=false);
        fields.forEach(f=>f.root.visible=false);
        pawSpark.root.visible=false;dogDust.root.visible=false;
        if(actor){
          const entry=traveling?barEntries[travel.a]:null;
          const focusEntry=entry||(focus.length?barEntries[focus[0]]:null);
          const point=focusEntry?.holder.position||new THREE.Vector3(midBar.x,0,-.2);
          const direction=traveling?(Math.sign(entry.targetX-barEntries[travel.moves[travel.a]].targetX)||1):1;
          const w=Math.max(.23,currentBarW);
          const push=isCat||isPuppy;
          // Actors stand on the stage, with intentional forward clearance
          // from the bars. Stop at a safe distance before a manipulation.
          const distance=isRobot?.52:isSpider?.84:isCat?.70:.58;
          const target=new THREE.Vector3(point.x,point.y+Math.min(Math.max(.15,(focusEntry?.currentH||.8)-.08),isRobot?1.34:isPuppy?.85:.38),point.z+w*.5+.035);
          const pos=new THREE.Vector3(point.x,.025,point.z+w*.5+distance);
          if(push&&traveling){pos.x-=direction*(isCat?.38:.28);pos.z+=.08;}
          if(!pA){pos.x=midBar.x-1.45;pos.z=.92;}
          if(sleeping){pos.x=-2.25;pos.z=1.02;}
          const heading=pA?Math.atan2(target.x-pos.x,target.z-pos.z):0;
          placeActor(actor,pos,heading,dt);
          const mode=traveling?(push?'push':'grip'):'idle';
          const right=new THREE.Vector3(1,0,0).applyQuaternion(actor.root.quaternion);
          const targets=isRobot?[target.clone().addScaledVector(right,Math.min(w*.34,.27)),target.clone().addScaledVector(right,-Math.min(w*.34,.27))]:null;
          updateFinalActor(actor,{dt,time:t,mode,grip:traveling?grip:0,target,targets,direction,secondary:pB});
          if(isRobot){
            if(traveling)focus.slice(0,2).forEach((idx,k)=>{
              const e=barEntries[idx];if(!e?.holder.visible)return;
              updateMagnoGripField(fields[k],{x:e.holder.position.x,y:e.holder.position.y,z:e.holder.position.z,height:e.currentH,width:w,grip:motion.grip,lift:motion.lift,time:t});
            });
            else [pA,pB].forEach((pt,k)=>{if(!pt||sleeping)return;robotMarkers[k].visible=true;robotMarkers[k].position.copy(pt);robotMarkers[k].scale.setScalar(Math.max(.34,w*1.25));});
          }
          if(isSpider&&pA&&!sleeping&&actor.ready){
            const h=actorAnchor(actor,actor.config.hands[1]);
            alignBeam(webBeam1,h,pA);
            if(pB)alignBeam(webBeam2,actorAnchor(actor,actor.config.hands[0]),pB);
          }
          if(entry&&push)updateActorImpact(isCat?pawSpark:dogDust,{x:point.x,y:.12,z:point.z,energy:motion.impact,time:t,kind:isCat?'cat':'puppy'});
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
      actors.dispose();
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
