import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  createSpiderMan3D,
  createCat3D,
  createPuppy3D,
  createExamCone3D,
  createPawBadge3D,
  createBoneBadge3D,
  createWebRing3D,
} from '../skins/actors3d.js';
import { createPetModel } from '../skins/petModels.js';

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
  ctx.fillText(String(text), 128, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  return new THREE.Sprite(mat);
}

export default function GraphStage3D({ step, skin, resetNonce }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ step, skin });
  stateRef.current = { step, skin };

  const cameraRef = useRef(null);
  const controlsRef = useRef(null);
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    if (!resetNonce || !cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(0, 5.2, 10.5);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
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
    const height = 340;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.38;
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(0, 5.2, 10.5);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4;
    controls.maxDistance = 20;
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xe9eef7, 0x68574c, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 1.3);
    dir.position.set(5, 10, 7);
    scene.add(dir);
    const rim = new THREE.DirectionalLight(0xc8e3ff, 0.8);
    rim.position.set(-6, 4, -6);
    scene.add(rim);

    // Subtle 3D floor grid
    const grid = new THREE.GridHelper(14, 14, 0x334155, 0x1e293b);
    grid.position.y = -1.6;
    scene.add(grid);

    const graphGroup = new THREE.Group();
    scene.add(graphGroup);

    const spider = createSpiderMan3D();
    const cat = createCat3D();
    const puppy = createPuppy3D();
    const catModel = createPetModel(cat, 'cat');
    const dogModel = createPetModel(puppy, 'puppy');
    const examA = createExamCone3D(0x38bdf8);
    spider.root.scale.setScalar(0.85);
    cat.root.scale.setScalar(1.25);
    puppy.root.scale.setScalar(1.1);
    scene.add(spider.root, cat.root, puppy.root, examA);

    const webBeamMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.9 });
    const webBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), webBeamMat);
    scene.add(webBeam);

    // per-actor trail markers on visited nodes + travel animation between active nodes
    const markers = new Map();
    let markerSkin = '';
    let lastActId = null;
    let prevPos = null;
    let hop = { from: new THREE.Vector3(), to: new THREE.Vector3(), start: -9, dur: 0.8 };
    const clearMarkers = () => {
      markers.forEach((m) => scene.remove(m));
      markers.clear();
    };
    const makeMarker = (id) => {
      if (id === 'spider') return createWebRing3D();
      if (id === 'cat') { const m = createPawBadge3D(); m.scale.setScalar(0.85); return m; }
      if (id === 'puppy') { const m = createBoneBadge3D(); m.scale.setScalar(0.9); return m; }
      return null;
    };

    let lastSig = '';
    let nodeMeshes = new Map();
    let edgeMeshes = [];
    let nodePositions = new Map();

    function buildGraph(g) {
      while (graphGroup.children.length) graphGroup.remove(graphGroup.children[0]);
      nodeMeshes.clear();
      edgeMeshes = [];
      nodePositions.clear();

      const W = g.width || 640;
      const H = g.height || 360;
      const directed = !!g.directed;

      g.nodes.forEach((n, idx) => {
        const x = ((n.x - W / 2) / W) * 10.2;
        const z = ((n.y - H / 2) / H) * 5.6;
        const y = Math.sin(idx * 1.1) * 0.35; // gentle 3D depth wave
        const pos = new THREE.Vector3(x, y, z);
        nodePositions.set(n.id, pos);

        const mat = new THREE.MeshStandardMaterial({
          color: 0x334155,
          emissive: 0x0f172a,
          emissiveIntensity: 0.3,
          roughness: 0.35,
          metalness: 0.2,
        });
        const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), mat);
        sphere.position.copy(pos);
        graphGroup.add(sphere);

        const lbl = makeBadgeSprite(n.label !== undefined ? n.label : n.id, '#ffffff', null, 82);
        lbl.scale.set(0.95, 0.48, 1);
        lbl.position.set(x, y + 0.65, z);
        graphGroup.add(lbl);

        nodeMeshes.set(n.id, { sphere, mat, pos });
      });

      g.edges.forEach((e) => {
        const pA = nodePositions.get(e.u);
        const pB = nodePositions.get(e.v);
        if (!pA || !pB) return;
        const dirVec = new THREE.Vector3().subVectors(pB, pA);
        const fullLen = dirVec.length();
        const unit = dirVec.clone().normalize();
        const start = pA.clone().addScaledVector(unit, 0.44);
        const end = pB.clone().addScaledVector(unit, -0.44);
        const len = Math.max(0.1, fullLen - 0.88);

        const mat = new THREE.MeshStandardMaterial({
          color: 0x64748b,
          emissive: 0x000000,
          emissiveIntensity: 0.2,
          roughness: 0.4,
        });
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 10), mat);
        cyl.position.copy(start).lerp(end, 0.5);
        cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
        graphGroup.add(cyl);

        let arrow = null;
        if (directed) {
          arrow = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.32, 12), mat);
          arrow.position.copy(end).addScaledVector(unit, -0.14);
          arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
          graphGroup.add(arrow);
        }

        if (e.w !== undefined && e.w !== null) {
          const wSprite = makeBadgeSprite(e.w, '#fde047', 'rgba(15, 23, 42, 0.88)', 64);
          wSprite.scale.set(0.75, 0.38, 1);
          wSprite.position.copy(pA).lerp(pB, 0.5).add(new THREE.Vector3(0, 0.32, 0));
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
        const g = st.graph;
        const sig = g.nodes.map((n) => n.id).join(',') + '|' + g.edges.length + '|' + (g.directed ? 1 : 0);
        if (sig !== lastSig) {
          buildGraph(g);
          lastSig = sig;
        }

        const visited = new Set(st.visited || []);
        const active = new Set(st.active || []);
        const same = (e, p, dir) => (e.u === p[0] && e.v === p[1]) || (!dir && e.u === p[1] && e.v === p[0]);

        nodeMeshes.forEach(({ sphere, mat }, id) => {
          const isAct = active.has(id);
          const isVis = visited.has(id);
          const targetCol = isAct ? 0xf59e0b : isVis ? 0x22c55e : 0x3b4963;
          const targetEm = isAct ? 0xd97706 : isVis ? 0x15803d : 0x0f172a;
          mat.color.lerp(new THREE.Color(targetCol), Math.min(1, dt * 10));
          mat.emissive.lerp(new THREE.Color(targetEm), Math.min(1, dt * 10));
          mat.emissiveIntensity = isAct ? 0.65 : isVis ? 0.35 : 0.2;
          const s = isAct ? 1.2 + Math.sin(t * 6) * 0.06 : 1.0;
          sphere.scale.setScalar(s);
        });

        edgeMeshes.forEach(({ edge, cyl, mat, directed }) => {
          const hot = (st.edges || []).some((p) => same(edge, p, directed));
          const tree = (st.treeEdges || []).some((p) => same(edge, p, directed));
          const col = hot ? 0xfbbf24 : tree ? 0x22c55e : 0x64748b;
          mat.color.lerp(new THREE.Color(col), Math.min(1, dt * 10));
          mat.emissive.lerp(new THREE.Color(hot ? 0xd97706 : tree ? 0x15803d : 0x000000), Math.min(1, dt * 10));
          mat.emissiveIntensity = hot ? 0.7 : tree ? 0.45 : 0.1;
          const radiusScale = hot ? 1.7 : tree ? 1.45 : 1.0;
          cyl.scale.x = radiusScale;
          cyl.scale.z = radiusScale;
        });

        const actId = st.active && st.active[0];
        const actPos = actId !== undefined && actId !== null ? nodePositions.get(actId) : null;

        // ---- detect a move from one node to the next ----
        if (actId !== lastActId) {
          if (actPos && prevPos) {
            hop = { from: prevPos.clone(), to: actPos.clone(), start: t, dur: sk.id === 'spider' ? 0.9 : sk.id === 'cat' ? 0.75 : 1.0 };
          }
          if (actPos) prevPos = actPos.clone();
          lastActId = actId;
        }
        const hp = Math.min(1, Math.max(0, (t - hop.start) / hop.dur));
        const he = hp < 0.5 ? 4 * hp * hp * hp : 1 - Math.pow(-2 * hp + 2, 3) / 2;
        const moving = hp < 1;
        const hopPos = moving ? hop.from.clone().lerp(hop.to, he) : actPos ? actPos.clone() : null;
        const heading = moving ? Math.atan2(hop.to.x - hop.from.x, hop.to.z - hop.from.z) : null;

        // ---- trail markers: web rings (Spider-Man), paw prints (Cat), buried bones (Dog) ----
        if (markerSkin !== sk.id) {
          clearMarkers();
          markerSkin = sk.id;
        }
        markers.forEach((m, id) => {
          if (!visited.has(id)) {
            scene.remove(m);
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

        spider.root.visible = sk.id === 'spider';
        cat.root.visible = sk.id === 'cat' && !!actPos;
        puppy.root.visible = sk.id === 'puppy' && !!actPos;
        examA.visible = sk.id === 'exam' && !!actPos;
        webBeam.visible = false;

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
        } else if (sk.id === 'cat' && actPos) {
          const arc = moving ? Math.sin(Math.PI * hp) * 0.56 : 0;
          const p = hopPos || actPos;
          cat.root.position.lerp(new THREE.Vector3(p.x, p.y + 0.52 + arc, p.z), dt * 14);
          if (heading !== null) cat.root.rotation.y = THREE.MathUtils.lerp(cat.root.rotation.y, heading, dt * 10);
          cat.body.rotation.x = moving ? -0.24 * Math.cos(Math.PI * hp) : 0.035;
          const reach = moving ? -0.66 * Math.sin(Math.PI * hp) : 0;
          cat.frontLegL.rotation.x = reach;
          cat.frontLegR.rotation.x = reach * 0.82;
          cat.backLegL.rotation.x = -reach * 0.6;
          cat.backLegR.rotation.x = -reach * 0.5;
          cat.headGroup.rotation.x = moving ? -0.15 : 0.35 + Math.sin(t * 6) * 0.05;
          cat.tail.rotation.z = Math.sin(t * 6) * 0.35;
          catModel.update(dt, moving ? 'Run' : 'Idle');
        } else if (sk.id === 'puppy' && actPos) {
          const arc = moving ? Math.abs(Math.sin(hp * Math.PI * 5)) * 0.085 : 0;
          const p = hopPos || actPos;
          puppy.root.position.lerp(new THREE.Vector3(p.x, p.y + 0.52 + arc, p.z), dt * 14);
          if (heading !== null) puppy.root.rotation.y = THREE.MathUtils.lerp(puppy.root.rotation.y, heading, dt * 10);
          const gait = moving ? Math.sin(t * 15) * 0.45 : 0;
          puppy.frontLegL.rotation.x = gait;
          puppy.frontLegR.rotation.x = -gait;
          puppy.backLegR.rotation.x = gait * 0.85;
          puppy.backLegL.rotation.x = -gait * 0.85;
          puppy.body.rotation.x = moving ? 0.06 : 0;
          puppy.headGroup.rotation.x = moving ? 0.0 : 0.5 + Math.sin(t * 9) * 0.12;
          puppy.tail.rotation.z = Math.sin(t * 5) * 0.24;
          if (puppy.tongue) puppy.tongue.rotation.x = 0.35 + Math.sin(t * 14) * 0.15;
          dogModel.update(dt, moving ? 'Trot' : 'Idle');
        } else if (sk.id === 'exam' && actPos) {
          examA.position.lerp(new THREE.Vector3(actPos.x, actPos.y + 1.1 + Math.sin(t * 4) * 0.06, actPos.z), dt * 12);
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      camera.aspect = w / height;
      camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', onResize);
      catModel.dispose();
      dogModel.dispose();
      envTex.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-[340px] items-center justify-center rounded-lg bg-slate-950 text-sm text-slate-300">
        WebGL 3D is unavailable in this browser environment.
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="h-[340px] w-full cursor-grab overflow-hidden rounded-lg bg-[radial-gradient(ellipse_at_top,_#172036_0%,_#060913_72%)] active:cursor-grabbing"
      aria-label="3D Graph visualisation"
    />
  );
}
