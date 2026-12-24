import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import GraphStage from './GraphStage.jsx';
import { createResultBlock3D, recordedResult } from './resultBlock3D.js';
import { contactGlow, createFloor, disposeSceneObjects, observeViewport } from './studio.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createWebShift3D,
  stopActorVisual,
  createCat3D,
  createPuppy3D,
  createExamCone3D,
  createPawBadge3D,
  createBoneBadge3D,
  createWebRing3D,
} from '../skins/actors3d.js';
import { createRobot3D, createRobotMarker3D, walkRobot, poseMagnoGrip, stopRobotVisual } from '../skins/robot3d.js';
import { createMagnoGripField, updateMagnoGripField } from '../skins/actorEffects.js';

function frameGraph(camera, controls) {
  camera.position.set(0, 7.6, 8.65);
  controls.target.set(0, 0, 0);
  controls.update();
}

function graphFov(aspect) {
  return THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(0.295, 0.54 / aspect)));
}

function makeBadgeSprite(text, textColor = '#f8fafc', bgColor = 'rgba(15, 23, 42, 0.78)', fontSize = 68) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (bgColor) {
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.roundRect(48, 22, 160, 84, 24);
    ctx.fill();
  }
  ctx.font = `800 ${fontSize}px Inter, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = textColor;
  ctx.shadowColor = '#001731';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillText(String(text), 128, 66, 195);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
  return new THREE.Sprite(mat);
}

export default function GraphStage3D({ step, skin, resetNonce, stepDuration, stepKey, orbitEnabled = true }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ step, skin });
  stateRef.current = { step, skin, stepDuration };

  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const orbitRef = useRef(orbitEnabled);
  orbitRef.current = orbitEnabled;
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.enabled = orbitEnabled;
    controls.domElement.style.touchAction = orbitEnabled ? 'none' : 'pan-y pinch-zoom';
  }, [orbitEnabled]);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    if (!resetNonce || !cameraRef.current || !controlsRef.current) return;
    frameGraph(cameraRef.current, controlsRef.current);
  }, [resetNonce]);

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
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.035);
    room.dispose();
    scene.environment = environment.texture;
    scene.environmentIntensity = 0.46;
    const camera = new THREE.PerspectiveCamera(graphFov(width / height), width / height, 0.1, 100);

    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 14;
    controls.maxPolarAngle = 1.36;
    frameGraph(camera, controls);
    controlsRef.current = controls;
    controls.enabled = orbitRef.current;
    controls.domElement.style.touchAction = orbitRef.current ? 'none' : 'pan-y pinch-zoom';

    scene.add(new THREE.HemisphereLight(0xe3efff, 0x2c4269, 0.66));
    const dir = new THREE.DirectionalLight(0xfff6ea, 2.15);
    dir.position.set(-4, 9, 4);
    dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    dir.shadow.normalBias = 0.016;
    Object.assign(dir.shadow.camera, { left: -7, right: 7, top: 6, bottom: -6 });
    dir.shadow.camera.updateProjectionMatrix();
    scene.add(dir);
    const rim = new THREE.DirectionalLight(0x82caff, 2.8);
    rim.position.set(3, 2, -6);
    scene.add(rim);
    createFloor(scene);

    const graphGroup = new THREE.Group();
    scene.add(graphGroup);
    const resultBlock=createResultBlock3D();resultBlock.root.position.set(0,-.70,3.30);scene.add(resultBlock.root);

    // Only construct an actor when the student selects it.
    let cat, puppy, spider, robot;
    function attach(make, scale) {
      const actor = make();
      actor.root.scale.setScalar(scale);
      scene.add(actor.root);
      return actor;
    }
    const examA = createExamCone3D(0xffaa26);
    scene.add(examA);

    const webBeamMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 });
    const webBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), webBeamMat);
    scene.add(webBeam);
    const scanField=createMagnoGripField();scene.add(scanField.root);

    // per-actor trail markers on visited nodes + travel animation between active nodes
    const markers = new Map();
    let markerSkin = '';
    let lastActId = null;
    let prevPos = null;
    let hop = { from: new THREE.Vector3(), to: new THREE.Vector3(), start: -9, dur: 0.8 };
    const clearMarkers = () => {
      markers.forEach(m => { scene.remove(m); disposeSceneObjects(m); });
      markers.clear();
    };
    const makeMarker = (id) => {
      if (id === 'spider') return createWebRing3D();
      if (id === 'robot') return createRobotMarker3D();
      if (id === 'cat') { const m = createPawBadge3D(); m.scale.setScalar(0.85); return m; }
      if (id === 'puppy') { const m = createBoneBadge3D(); m.scale.setScalar(0.9); return m; }
      return null;
    };

    let lastGraph;
    let nodeMeshes = new Map();
    let edgeMeshes = [];
    let nodePositions = new Map();

    function buildGraph(g) {
      disposeSceneObjects(graphGroup);
      graphGroup.clear();
      clearMarkers();
      prevPos = null;
      lastActId = null;
      hop.start = -9;
      nodeMeshes.clear();
      edgeMeshes = [];
      nodePositions.clear();

      const W = g.width || 640;
      const H = g.height || 360;
      const directed = !!g.directed;

      const glowMap = contactGlow();
      const radius = g.nodes.some(node => node.label !== undefined) ? 0.39 : 0.57;
      const sphereGeo = new THREE.SphereGeometry(radius, 48, 32);
      const baseGeo = new THREE.CylinderGeometry(radius * 1.12, radius * 1.21, 0.13, 64);
      const baseMat = new THREE.MeshStandardMaterial({ color: 0x304464, metalness: 0.72, roughness: 0.28 });
      const ringGeo = new THREE.TorusGeometry(radius * 1.08, 0.022, 10, 64);
      const glowGeo = new THREE.PlaneGeometry(radius * 5, radius * 5);

      g.nodes.forEach(n => {
        const x = ((n.x - W / 2) / W) * 11.6;
        const reserve=Array.isArray(stateRef.current.step.resultRegisters);
        const z = ((n.y - H / 2) / H) * (reserve?5.4:6.7) - (reserve?.55:0);
        const y = radius - 0.52;
        const pos = new THREE.Vector3(x, y, z);
        nodePositions.set(n.id, pos);
        const mat = new THREE.MeshPhysicalMaterial({
          color: 0x0a59cf, roughness: 0.27, metalness: 0.26,
          clearcoat: 0.82, clearcoatRoughness: 0.17,
        });
        const sphere = new THREE.Mesh(sphereGeo, mat);
        sphere.position.copy(pos);
        sphere.castShadow = true;
        const base = new THREE.Mesh(baseGeo, baseMat);
        base.position.set(x, -0.65, z);
        base.receiveShadow = base.castShadow = true;
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ toneMapped: false }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, -0.57, z);
        const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({
          map: glowMap, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        }));
        glow.rotation.x = -Math.PI / 2;
        glow.position.set(x, -0.71, z);
        const lbl = makeBadgeSprite(n.label ?? n.id, '#ffffff', null, 85);
        lbl.scale.set(radius * 2.8, radius * 1.4, 1);
        lbl.position.copy(pos);
        lbl.renderOrder = 10;
        graphGroup.add(sphere, base, ring, glow, lbl);
        nodeMeshes.set(n.id, { sphere, mat, ring, glow });
      });

      g.edges.forEach((e) => {
        const pA = nodePositions.get(e.u);
        const pB = nodePositions.get(e.v);
        if (!pA || !pB) return;
        const dirVec = new THREE.Vector3().subVectors(pB, pA);
        const fullLen = dirVec.length();
        const unit = dirVec.clone().normalize();
        // Offset reciprocal arrows to opposite sides of their shared axis.
        const paired = directed && g.edges.some(other => other.u === e.v && other.v === e.u);
        const offset = new THREE.Vector3(-unit.z, 0, unit.x).multiplyScalar(paired ? 0.17 : 0);
        const start = pA.clone().addScaledVector(unit, radius * 0.94).add(offset);
        const end = pB.clone().addScaledVector(unit, -radius * 0.94).add(offset);
        const len = Math.max(0.01, fullLen - radius * 1.88);
        const mat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: 0x000000,
          emissiveIntensity: 0.2,
          metalness: 0.55, roughness: 0.26,
        });
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, len, 20), mat);
        cyl.position.copy(start).lerp(end, 0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
        cyl.castShadow = true;
        graphGroup.add(cyl);

        let arrow = null;
        if (directed) {
          arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 20), mat);
          arrow.position.copy(end).addScaledVector(unit, -0.14);
          arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
          graphGroup.add(arrow);
        }

        if (e.w !== undefined && e.w !== null) {
          const wSprite = makeBadgeSprite(e.w, '#fde047', 'rgba(15, 23, 42, 0.88)', 64);
          wSprite.scale.set(1.06, 0.53, 1);
          wSprite.position.copy(cyl.position).addScaledVector(offset, 1.8);
          graphGroup.add(wSprite);
        }

        edgeMeshes.push({ edge: e, cyl, arrow, mat, directed });
      });
    }

    let animId = 0;
    const clock = new THREE.Clock();

    function animate() {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const { step: st, skin: sk } = stateRef.current;

      if (st && st.graph) {
        resultBlock.update(recordedResult(st));
        const g = st.graph;
        if (g !== lastGraph) {
          buildGraph(g);
          lastGraph = g;
        }

        const visited = new Set(st.visited || []);
        const active = new Set(st.active || []);
        const same = (e, p, dir) => (e.u === p[0] && e.v === p[1]) || (!dir && e.u === p[1] && e.v === p[0]);

        nodeMeshes.forEach(({ sphere, mat, ring, glow }, id) => {
          const current = active.has(id);
          const group = st.vars.color?.[id];
          const color = current ? 0xff940b : group === 2 ? 0x8f42eb : visited.has(id) ? 0x05a972 : 0x0a59cf;
          const light = current ? 0xffb430 : group === 2 ? 0xc78afe : visited.has(id) ? 0x31ffc0 : 0x419dff;
          mat.color.setHex(color);
          mat.emissive.setHex(color);
          mat.emissiveIntensity = current ? 0.24 : 0.1;
          ring.material.color.setHex(light);
          glow.material.color.setHex(light);
          glow.material.opacity = current ? 0.95 : 0.48;
          sphere.scale.setScalar(current ? 1.06 + Math.sin(t * 4) * 0.018 : 1);
        });

        edgeMeshes.forEach(({ edge, cyl, mat, directed }) => {
          const hot = (st.edges || []).some((p) => same(edge, p, directed));
          const tree = (st.treeEdges || []).some((p) => same(edge, p, directed));
          const col = hot ? 0xffb123 : tree ? 0x19e9a9 : 0x81abe1;
          mat.color.lerp(new THREE.Color(col), Math.min(1, dt * 10));
          mat.emissive.lerp(new THREE.Color(hot ? 0xd97706 : tree ? 0x12b883 : 0x2866a6), Math.min(1, dt * 10));
          mat.emissiveIntensity = hot ? 0.7 : 0.45;
          const radiusScale = hot ? 1.7 : tree ? 1.45 : 1.0;
          cyl.scale.x = radiusScale;
          cyl.scale.z = radiusScale;
        });

        const actId = st.active && st.active[0];
        const actPos = actId !== undefined && actId !== null ? nodePositions.get(actId) : null;

        // ---- detect a move from one node to the next ----
        if (actId !== lastActId) {
          if (actPos && prevPos) {
            hop = { from: prevPos.clone(), to: actPos.clone(), start: t, dur: Math.min(0.75, stateRef.current.stepDuration ?? 0.6) };
          }
          if (actPos) prevPos = actPos.clone();
          lastActId = actId;
        }
        const hp = Math.min(1, Math.max(0, (t - hop.start) / hop.dur));
        const he = hp < 0.5 ? 4 * hp * hp * hp : 1 - Math.pow(-2 * hp + 2, 3) / 2;
        const moving = hp < 1;
        const hopPos = moving ? hop.from.clone().lerp(hop.to, he) : actPos ? actPos.clone() : null;
        const heading = moving ? Math.atan2(hop.to.x - hop.from.x, hop.to.z - hop.from.z) : null;

        // ---- trail markers: web rings (WebShift), paw prints (Cat), buried bones (Dog) ----
        if (markerSkin !== sk.id) {
          clearMarkers();
          markerSkin = sk.id;
        }
        markers.forEach((m, id) => {
          if (!visited.has(id)) {
            scene.remove(m);
            disposeSceneObjects(m);
            markers.delete(id);
          }
        });
        if (sk.id !== 'exam') {
          visited.forEach((id) => {
            const np = nodePositions.get(id);
            if (!np) return;
            let m = markers.get(id);
            if (!m) {
              m = makeMarker(sk.id);
              if (!m) return;
              m.userData.born = t;
              scene.add(m);
              markers.set(id, m);
            }
            const grow = Math.min(1, (t - m.userData.born) * 3);
            if (sk.id === 'spider') {
              m.position.set(np.x, np.y, np.z);
              m.scale.setScalar(grow);
              m.rotation.y = t * 0.4;
            } else {
              m.position.set(np.x, np.y + 0.75 + Math.sin(t * 2 + np.x) * 0.04, np.z);
              m.rotation.y = t * 1.2;
              m.scale.setScalar((sk.id === 'cat' ? 0.85 : 0.9) * grow);
            }
          });
        }

        if (sk.id === 'cat') cat ??= attach(createCat3D, 1.25);
        if (sk.id === 'puppy') puppy ??= attach(createPuppy3D, 1.1);
        if (sk.id === 'spider') spider ??= attach(createWebShift3D, 0.85);
        if (sk.id === 'robot') robot ??= attach(createRobot3D, 1.00);
        if (spider) spider.root.visible = sk.id === 'spider';
        if (robot) robot.root.visible = sk.id === 'robot' && !!actPos;
        if (cat) cat.root.visible = sk.id === 'cat' && !!actPos;
        if (puppy) puppy.root.visible = sk.id === 'puppy' && !!actPos;
        examA.visible = sk.id === 'exam' && !!actPos;
        webBeam.visible = false;
        scanField.root.visible=false;

        if (sk.id === 'spider') {
          // Web-Swing: swings in a pendulum arc from node to node on a silk line, trailing web rings
          spider.rope.visible = true;
          spider.body.rotation.z = Math.PI;
          const base = hopPos
            ? new THREE.Vector3(hopPos.x, hopPos.y + 2.6 + (moving ? Math.sin(Math.PI * hp) * 0.7 : 0), hopPos.z)
            : new THREE.Vector3(0, 2.8, 0);
          spider.root.position.lerp(base, dt * 10);
          spider.body.rotation.x = moving ? Math.sin(Math.PI * hp) * 0.55 * (hop.to.x >= hop.from.x ? 1 : -1) : 0;
          spider.legL.hip.rotation.x = -0.45;
          spider.legL.knee.rotation.x = 0.95;
          spider.legR.hip.rotation.x = -0.25;
          spider.legR.knee.rotation.x = 0.65;
          spider.rightArm.shoulder.rotation.z = 0.55;
          spider.rightArm.elbow.rotation.x = -0.4;
          if (actPos) {
            spider.root.updateMatrixWorld(true);
            const hR = new THREE.Vector3();
            spider.rightHand.getWorldPosition(hR);
            const dirv = new THREE.Vector3().subVectors(actPos, hR);
            const len = dirv.length();
            if (len > 0.05) {
              webBeam.visible = true;
              webBeam.position.copy(hR).addScaledVector(dirv, 0.5);
              webBeam.scale.set(1, len, 1);
              webBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirv.normalize());
            }
          }
        } else if (sk.id === 'robot' && actPos) {
          const p = hopPos || actPos;
          walkRobot(robot, new THREE.Vector3(p.x + .72, -.71, p.z + .64), {
            dt, time: t, active: true, working: false,
          });
          // Visiting a node is a scan, never a fictitious change of graph data.
          if(!moving){
            const pulse=.45+.25*Math.sin(t*5);
            poseMagnoGrip(robot,{grip:pulse,lift:0,slide:.5,hasSecond:false,working:false,heading:-1.4});
            updateMagnoGripField(scanField,{x:actPos.x,y:actPos.y-.36,z:actPos.z,height:.72,width:.67,grip:pulse,lift:0,time:t});
          }
        } else if (sk.id === 'cat' && actPos) {
          const arc = moving ? Math.sin(Math.PI * hp) * .75 : 0;
          const p = hopPos || actPos;
          cat.root.position.lerp(new THREE.Vector3(p.x, p.y + 0.52 + arc, p.z), dt * 14);
          if (heading !== null) cat.root.rotation.y = THREE.MathUtils.lerp(cat.root.rotation.y, heading, dt * 10);
          cat.body.rotation.x = moving ? .30*Math.cos(Math.PI*hp) : .035;
          const reach = moving ? -0.66 * Math.sin(Math.PI * hp) : 0;
          cat.frontLegL.rotation.x = reach;
          cat.frontLegR.rotation.x = reach * 0.82;
          cat.backLegL.rotation.x = -reach * 0.6;
          cat.backLegR.rotation.x = -reach * 0.5;
          cat.headGroup.rotation.x = moving ? -0.15 : 0.35 + Math.sin(t * 6) * 0.05;
          cat.tail.rotation.z = Math.sin(t * 6) * 0.35;
        } else if (sk.id === 'puppy' && actPos) {
          const arc = moving ? Math.abs(Math.sin(hp * Math.PI * 5)) * 0.085 : 0;
          const p = hopPos || actPos;
          puppy.root.position.lerp(new THREE.Vector3(p.x, p.y + 0.52 + arc, p.z), dt * 14);
          if (heading !== null) puppy.root.rotation.y = THREE.MathUtils.lerp(puppy.root.rotation.y, heading, dt * 10);
          const gait = moving ? Math.sin(hp*Math.PI*6)*.58 : 0;
          puppy.frontLegL.rotation.x = gait;
          puppy.frontLegR.rotation.x = -gait;
          puppy.backLegR.rotation.x = gait * 0.85;
          puppy.backLegL.rotation.x = -gait * 0.85;
          puppy.body.rotation.x = moving ? 0.06 : 0;
          puppy.headGroup.rotation.x = moving ? 0.0 : 0.5 + Math.sin(t * 9) * 0.12;
          puppy.tail.rotation.z = Math.sin(t*(moving?10:5))*.34;
          if(puppy.ears)puppy.ears.forEach((ear,i)=>{ear.rotation.x=moving?Math.sin(hp*Math.PI*6+i)*.19:.04;});
          if (puppy.tongue) puppy.tongue.rotation.x = 0.35 + Math.sin(t * 14) * 0.15;
        } else if (sk.id === 'exam' && actPos) {
          examA.position.copy(actPos);
          examA.position.y += 1.17 + Math.sin(t * 4) * 0.06;
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    const observer = observeViewport(container, camera, renderer, graphFov);

    return () => {
      cancelAnimationFrame(animId);
      observer.disconnect();
      stopRobotVisual(robot);
      [cat,puppy,spider].forEach(stopActorVisual);
      disposeSceneObjects(scene);
      dir.shadow.dispose();
      environment.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="py-12">
        <GraphStage step={step} skin={skin} stepKey={stepKey} />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="canvas-host"
      aria-label="3D Graph visualisation"
    />
  );
}
