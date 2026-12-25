import * as THREE from 'three';
import type { GiftBoxSpec } from '../shared/gifts';

export interface GiftBoxHandle {
  id: string;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  lidPivot: THREE.Group;
  innerCard: THREE.Mesh;
  carolTag: THREE.Group;
  baseScale: number;
  openProgress: number;
  targetOpen: number;
  hovered: boolean;
  setOpen: (open: boolean) => void;
  setHovered: (hovered: boolean) => void;
  update: (delta: number, elapsed: number) => boolean;
  dispose: () => void;
}

function createBowGroup(ribbonMat: THREE.Material, disposables: { dispose: () => void }[]): THREE.Group {
  const bowGroup = new THREE.Group();

  const knotGeo = new THREE.OctahedronGeometry(0.036, 0);
  const knot = new THREE.Mesh(knotGeo, ribbonMat);
  knot.scale.set(1.1, 0.85, 1.1);
  knot.castShadow = true;
  bowGroup.add(knot);
  disposables.push(knotGeo);

  const loopGeo = new THREE.TorusGeometry(0.058, 0.017, 5, 10);
  disposables.push(loopGeo);

  const loopAngles = [0.35, -0.35, Math.PI + 0.35, Math.PI - 0.35];
  loopAngles.forEach((angle, idx) => {
    const loop = new THREE.Mesh(loopGeo, ribbonMat);
    loop.rotation.y = angle;
    loop.rotation.x = Math.PI / 2 - 0.35;
    loop.scale.set(1.15, 0.72, 0.75);
    loop.position.set(
      Math.cos(angle) * 0.048,
      0.018 + (idx % 2) * 0.008,
      Math.sin(angle) * 0.048,
    );
    loop.castShadow = true;
    bowGroup.add(loop);
  });

  return bowGroup;
}

export function buildGiftBox(
  spec: GiftBoxSpec,
  carolTagTexture: THREE.Texture,
  shadowTexture: THREE.Texture,
): GiftBoxHandle {
  const disposables: { dispose: () => void }[] = [];
  const group = new THREE.Group();
  group.position.set(spec.position[0], spec.position[1], spec.position[2]);
  group.rotation.y = spec.rotationY;

  const { width: w, height: h, depth: d } = spec;

  // Grounding contact shadow directly beneath the box
  const shadowGeo = new THREE.PlaneGeometry(w * 1.65, d * 1.65);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.003;
  group.add(shadowMesh);
  disposables.push(shadowGeo, shadowMat);

  // Materials
  const boxMat = new THREE.MeshStandardMaterial({
    color: spec.boxColor,
    roughness: 0.68,
    metalness: 0.03,
    flatShading: true,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0xd4cbc0,
    roughness: 0.85,
    metalness: 0.0,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: spec.ribbonColor,
    roughness: 0.34,
    metalness: 0.16,
  });
  disposables.push(boxMat, interiorMat, ribbonMat);

  // Box body (hollowed top visual via walls + recessed interior floor so opening reveals a real cavity)
  const wallThickness = 0.028;
  const bodyH = h * 0.82;

  const bottomGeo = new THREE.BoxGeometry(w, wallThickness, d);
  const bottom = new THREE.Mesh(bottomGeo, boxMat);
  bottom.position.y = wallThickness / 2;
  bottom.castShadow = true;
  bottom.receiveShadow = true;
  group.add(bottom);

  const frontBackGeo = new THREE.BoxGeometry(w, bodyH, wallThickness);
  const frontWall = new THREE.Mesh(frontBackGeo, boxMat);
  frontWall.position.set(0, bodyH / 2, d / 2 - wallThickness / 2);
  frontWall.castShadow = true;
  frontWall.receiveShadow = true;

  const backWall = new THREE.Mesh(frontBackGeo, boxMat);
  backWall.position.set(0, bodyH / 2, -d / 2 + wallThickness / 2);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const sideGeo = new THREE.BoxGeometry(wallThickness, bodyH, d - wallThickness * 2);
  const leftWall = new THREE.Mesh(sideGeo, boxMat);
  leftWall.position.set(-w / 2 + wallThickness / 2, bodyH / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(sideGeo, boxMat);
  rightWall.position.set(w / 2 - wallThickness / 2, bodyH / 2, 0);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;

  // Inner soft tissue lining
  const liningGeo = new THREE.BoxGeometry(w - wallThickness * 2, bodyH * 0.55, d - wallThickness * 2);
  const lining = new THREE.Mesh(liningGeo, interiorMat);
  lining.position.y = bodyH * 0.28;
  lining.receiveShadow = true;

  group.add(frontWall, backWall, leftWall, rightWall, lining);
  disposables.push(bottomGeo, frontBackGeo, sideGeo, liningGeo);

  // Vertical ribbons around the base
  const ribbonW = Math.min(w, d) * 0.16;
  const ribbonThick = 0.008;
  const ribbonFrontBackGeo = new THREE.BoxGeometry(ribbonW, bodyH, d + ribbonThick * 2);
  const ribbonFrontBack = new THREE.Mesh(ribbonFrontBackGeo, ribbonMat);
  ribbonFrontBack.position.y = bodyH / 2;
  ribbonFrontBack.castShadow = true;

  const ribbonLeftRightGeo = new THREE.BoxGeometry(w + ribbonThick * 2, bodyH, ribbonW);
  const ribbonLeftRight = new THREE.Mesh(ribbonLeftRightGeo, ribbonMat);
  ribbonLeftRight.position.y = bodyH / 2;
  ribbonLeftRight.castShadow = true;

  group.add(ribbonFrontBack, ribbonLeftRight);
  disposables.push(ribbonFrontBackGeo, ribbonLeftRightGeo);

  // Mini letter card inside the box that peeks up smoothly when opened
  const cardGeo = new THREE.BoxGeometry(w * 0.56, 0.018, d * 0.42);
  const cardMat = new THREE.MeshStandardMaterial({
    color: 0xfffdf8,
    roughness: 0.5,
    metalness: 0.02,
    emissive: new THREE.Color(0xfff5de),
    emissiveIntensity: 0.18,
  });
  const innerCard = new THREE.Mesh(cardGeo, cardMat);
  innerCard.position.set(0, bodyH * 0.58, 0);
  innerCard.rotation.x = -0.15;
  group.add(innerCard);
  disposables.push(cardGeo, cardMat);

  // Hinged Lid Group pivoted at back edge so opening tilts gracefully backward
  const lidH = h * 0.22;
  const lidOverhang = 0.026;
  const lidW = w + lidOverhang;
  const lidD = d + lidOverhang;

  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, bodyH - 0.01, -lidD / 2);

  const lidContent = new THREE.Group();
  lidContent.position.set(0, lidH / 2, lidD / 2);

  const lidGeo = new THREE.BoxGeometry(lidW, lidH, lidD);
  const lidMesh = new THREE.Mesh(lidGeo, boxMat);
  lidMesh.castShadow = true;
  lidMesh.receiveShadow = true;
  lidContent.add(lidMesh);
  disposables.push(lidGeo);

  // Lid cross ribbons
  const lidRibbonZGeo = new THREE.BoxGeometry(ribbonW, lidH + 0.008, lidD + 0.008);
  const lidRibbonZ = new THREE.Mesh(lidRibbonZGeo, ribbonMat);
  const lidRibbonXGeo = new THREE.BoxGeometry(lidW + 0.008, lidH + 0.008, ribbonW);
  const lidRibbonX = new THREE.Mesh(lidRibbonXGeo, ribbonMat);
  lidContent.add(lidRibbonZ, lidRibbonX);
  disposables.push(lidRibbonZGeo, lidRibbonXGeo);

  // 3D sculpted bow on top of the lid
  const bow = createBowGroup(ribbonMat, disposables);
  bow.position.y = lidH / 2 + 0.016;
  bow.scale.setScalar(Math.min(w, d) * 1.45);
  lidContent.add(bow);

  lidPivot.add(lidContent);
  group.add(lidPivot);

  // Hanging "José Gabriel / de Carol" paper tag positioned cleanly on the front face/corner of the box
  const carolTag = new THREE.Group();
  const tagWidth = 0.31;
  const tagHeight = 0.166;
  const tagGeo = new THREE.BoxGeometry(tagWidth, tagHeight, 0.007);
  const tagEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xf4ede0,
    roughness: 0.72,
  });
  const tagFaceMat = new THREE.MeshStandardMaterial({
    map: carolTagTexture,
    roughness: 0.65,
    metalness: 0.02,
  });
  const tagMesh = new THREE.Mesh(tagGeo, [
    tagEdgeMat,
    tagEdgeMat,
    tagEdgeMat,
    tagEdgeMat,
    tagFaceMat,
    tagFaceMat,
  ]);
  tagMesh.castShadow = true;
  disposables.push(tagGeo, tagEdgeMat, tagFaceMat);

  // Tiny cord connecting the tag to the ribbon
  const cordGeo = new THREE.CylinderGeometry(0.003, 0.003, 0.075, 5);
  const cordMat = new THREE.MeshStandardMaterial({
    color: 0xcab998,
    roughness: 0.6,
  });
  const cordMesh = new THREE.Mesh(cordGeo, cordMat);
  cordMesh.position.set(-tagWidth * 0.38, tagHeight * 0.45, 0);
  cordMesh.rotation.z = 0.35;
  disposables.push(cordGeo, cordMat);

  carolTag.add(tagMesh, cordMesh);
  carolTag.position.set(w * 0.24, bodyH * 0.58, d / 2 + 0.028);
  carolTag.rotation.set(-0.08, 0.06, -0.16);
  group.add(carolTag);

  // Invisible simplified touch hit-box for reliable mobile raycasting
  const hitGeo = new THREE.BoxGeometry(w + 0.18, h + 0.22, d + 0.18);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitMesh = new THREE.Mesh(hitGeo, hitMat);
  hitMesh.position.y = h / 2 + 0.04;
  hitMesh.userData.giftId = spec.id;
  group.add(hitMesh);
  disposables.push(hitGeo, hitMat);

  let targetOpen = 0;
  let openProgress = 0;
  let hovered = false;
  let scaleCurrent = 1;

  return {
    id: spec.id,
    group,
    hitMesh,
    lidPivot,
    innerCard,
    carolTag,
    baseScale: 1,
    openProgress,
    targetOpen,
    hovered,
    setOpen(open: boolean) {
      targetOpen = open ? 1 : 0;
    },
    setHovered(isHovered: boolean) {
      hovered = isHovered;
    },
    update(delta: number, elapsed: number) {
      const prevOpen = openProgress;
      openProgress = THREE.MathUtils.damp(openProgress, targetOpen, 7.5, delta);

      const targetScale = hovered && targetOpen === 0 ? 1.045 : 1;
      scaleCurrent = THREE.MathUtils.damp(scaleCurrent, targetScale, 12, delta);
      group.scale.setScalar(scaleCurrent);

      // Stage 1: lid lifts slightly; Stage 2: lid hinges open backward
      const lift = Math.sin(Math.min(openProgress * 1.4, 1) * Math.PI * 0.5) * 0.075;
      lidPivot.position.y = bodyH - 0.01 + lift;
      lidPivot.rotation.x = -openProgress * 1.28;

      // Mini-letter card glides upward as box opens
      innerCard.position.y = bodyH * 0.56 + openProgress * (h * 0.38);
      innerCard.rotation.x = -0.15 - openProgress * 0.42;

      // Gentle sway on the hanging Carol tag
      carolTag.rotation.z = -0.16 + Math.sin(elapsed * 1.7 + spec.position[0] * 2) * 0.035;

      const settled =
        Math.abs(openProgress - targetOpen) < 0.001 &&
        Math.abs(scaleCurrent - targetScale) < 0.001 &&
        Math.abs(openProgress - prevOpen) < 0.0005;
      return !settled;
    },
    dispose() {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
