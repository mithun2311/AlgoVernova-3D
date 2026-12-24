import * as THREE from 'three';

function ell(rx, ry, rz, mat) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat);
  mesh.scale.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Original autonomous scanning robot, separate from the three supplied actors.
export function createRobot3D() {
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const shell = new THREE.MeshPhysicalMaterial({color:0x9bcce4,metalness:.58,roughness:.27,clearcoat:.65});
  const trim = new THREE.MeshStandardMaterial({color:0x12334b,metalness:.78,roughness:.35});
  const glass = new THREE.MeshPhysicalMaterial({color:0x081a2a,metalness:.62,roughness:.17,clearcoat:1});
  const glow = new THREE.MeshStandardMaterial({color:0x8bf4e0,emissive:0x38e3d0,emissiveIntensity:1.8,roughness:.22});
  const gold = new THREE.MeshStandardMaterial({color:0xffc77a,metalness:.48,roughness:.32,emissive:0x8b4b12,emissiveIntensity:.4});
  const place=(group,mesh,x,y,z)=>{mesh.position.set(x,y,z);group.add(mesh);return mesh;};
  const capsule=(r,len,mat)=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,16),mat);m.castShadow=true;m.receiveShadow=true;return m;};
  const box=(x,y,z,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(x,y,z),mat);m.castShadow=true;return m;};
  const ring=(radius,tube,mat)=>new THREE.Mesh(new THREE.TorusGeometry(radius,tube,10,40),mat);
  place(body,ell(.33,.38,.22,shell),0,0,0);
  place(body,ell(.25,.22,.10,trim),0,.04,.18);
  place(body,ring(.135,.022,gold),0,.04,.283);
  place(body,ell(.105,.105,.028,glow),0,.04,.298);
  place(body,ell(.17,.13,.15,trim),0,-.33,0);
  const headGroup = new THREE.Group();
  headGroup.position.set(0,.48,0);body.add(headGroup);
  place(headGroup,ell(.29,.22,.225,shell),0,.10,0);
  place(headGroup,ell(.242,.126,.095,glass),0,.11,.184);
  for(const sign of [-1,1]) {
    place(headGroup,ell(.065,.031,.013,glow),sign*.085,.12,.274);
    place(headGroup,ell(.066,.09,.07,trim),sign*.275,.09,0);
    place(headGroup,ell(.038,.048,.045,gold),sign*.305,.09,0);
  }
  place(headGroup,capsule(.019,.11,trim),.11,.35,0);
  place(headGroup,ell(.045,.045,.045,glow),.11,.43,0);
  function makeArm(side) {
    const shoulder = new THREE.Group();shoulder.position.set(side*.33,.16,0);
    place(shoulder,ell(.10,.10,.10,gold),0,0,0);
    place(shoulder,capsule(.074,.20,shell),0,-.17,0);
    const elbow = new THREE.Group();elbow.position.y=-.32;shoulder.add(elbow);
    place(elbow,ell(.073,.073,.073,trim),0,0,0);
    place(elbow,capsule(.085,.18,shell),0,-.155,0);
    const hand = new THREE.Group();hand.position.y=-.32;elbow.add(hand);
    place(hand,ell(.085,.075,.065,trim),0,0,0);
    place(hand,ring(.041,.012,glow),0,-.03,.061);
    return {shoulder,elbow,hand};
  }
  const leftArm=makeArm(-1),rightArm=makeArm(1);
  body.add(leftArm.shoulder,rightArm.shoulder);
  function makeLeg(side) {
    const hip = new THREE.Group();hip.position.set(side*.126,-.35,0);
    place(hip,ell(.087,.087,.087,gold),0,0,0);
    place(hip,capsule(.075,.30,shell),0,-.22,0);
    const knee=new THREE.Group();knee.position.y=-.43;hip.add(knee);
    place(knee,ell(.08,.08,.08,trim),0,0,0);
    place(knee,capsule(.068,.27,shell),0,-.18,0);
    place(knee,ell(.105,.065,.15,trim),0,-.39,.057);
    place(knee,box(.14,.025,.11,glow),0,-.45,.065);
    return {hip,knee};
  }
  const legL=makeLeg(-1),legR=makeLeg(1);body.add(legL.hip,legR.hip);
  return {root,body,headGroup,leftArm,rightArm,leftHand:leftArm.hand,rightHand:rightArm.hand,legL,legR};
}

// Animated status ring placed over each visited graph node.
export function createRobotMarker3D() {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(.30, .035, 10, 32),
    new THREE.MeshStandardMaterial({
      color: 0x76f9e7, emissive: 0x38e3d0, emissiveIntensity: 0.8,
      metalness: 0.4, roughness: 0.3,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  const root = new THREE.Group();
  root.add(ring);
  return root;
}
