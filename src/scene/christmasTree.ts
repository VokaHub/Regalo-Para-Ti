import * as THREE from 'three';

export interface FairyBulb {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  phase: number;
  speed: number;
  baseColor: THREE.Color;
}

export interface LowPolyTreeHandle {
  group: THREE.Group;
  bulbs: FairyBulb[];
  star: THREE.Mesh;
  update: (elapsed: number) => void;
  dispose: () => void;
}

function jitterConeGeometry(
  radius: number,
  height: number,
  radialSegments: number,
  seed: number,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegments, 2, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Keep tip centered, gently sculpt skirt vertices for low-poly charm
    if (y < height * 0.35) {
      const angle = Math.atan2(z, x);
      const wave = Math.sin(angle * 3 + seed) * 0.045 + Math.cos(angle * 5 - seed) * 0.025;
      const factor = 1 + wave;
      pos.setXYZ(i, x * factor, y + Math.sin(angle * 4 + seed) * 0.025, z * factor);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createStarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const points = 5;
  const outerRadius = 0.21;
  const innerRadius = 0.088;

  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = -Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.018,
    bevelSegments: 1,
  });
  geo.center();
  return geo;
}

export function buildLowPolyTree(shadowTexture: THREE.Texture): LowPolyTreeHandle {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  // Subtle grounded contact shadow beneath the tree
  const shadowGeo = new THREE.PlaneGeometry(2.6, 2.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.002;
  group.add(shadowPlane);
  disposables.push(shadowGeo, shadowMat);

  // Trunk
  const trunkGeo = new THREE.CylinderGeometry(0.14, 0.21, 0.68, 7);
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x7e5d43,
    roughness: 0.85,
    metalness: 0.02,
    flatShading: true,
  });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = 0.34;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);
  disposables.push(trunkGeo, trunkMat);

  // Saturated soft sage/pine green foliage tiers (solid, rich low-poly cones)
  const tiers = [
    { radius: 1.08, height: 1.02, y: 0.92, rotY: 0.1, color: 0x4f8b6b, seed: 1.1 },
    { radius: 0.9, height: 0.94, y: 1.44, rotY: 0.55, color: 0x5c9878, seed: 2.4 },
    { radius: 0.72, height: 0.85, y: 1.94, rotY: 1.05, color: 0x498264, seed: 3.7 },
    { radius: 0.54, height: 0.74, y: 2.38, rotY: 1.6, color: 0x65a282, seed: 4.9 },
    { radius: 0.36, height: 0.58, y: 2.78, rotY: 2.1, color: 0x72ae8e, seed: 6.2 },
  ];

  tiers.forEach((tier) => {
    const geo = jitterConeGeometry(tier.radius, tier.height, 8, tier.seed);
    const mat = new THREE.MeshStandardMaterial({
      color: tier.color,
      roughness: 0.76,
      metalness: 0.03,
      flatShading: true,
    });
    const cone = new THREE.Mesh(geo, mat);
    cone.position.y = tier.y;
    cone.rotation.y = tier.rotY;
    cone.castShadow = true;
    cone.receiveShadow = true;
    group.add(cone);
    disposables.push(geo, mat);
  });

  // Topper star
  const starGeo = createStarGeometry();
  const starMat = new THREE.MeshStandardMaterial({
    color: 0xdfb24c,
    roughness: 0.24,
    metalness: 0.78,
    emissive: new THREE.Color(0xf2ca63),
    emissiveIntensity: 0.32,
    flatShading: true,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  star.position.y = 3.22;
  star.castShadow = true;
  group.add(star);
  disposables.push(starGeo, starMat);

  // Low-poly ornaments ("bombitas") with richer, solid colors
  const ornamentGeo = new THREE.IcosahedronGeometry(0.068, 1);
  const ornamentCapGeo = new THREE.CylinderGeometry(0.016, 0.02, 0.024, 6);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0xd4ad55,
    roughness: 0.25,
    metalness: 0.85,
  });
  disposables.push(ornamentGeo, ornamentCapGeo, capMat);

  const ornamentColors = [
    { color: 0xf4eee3, roughness: 0.38, metalness: 0.1 },  // Warm pearl
    { color: 0xd9a845, roughness: 0.22, metalness: 0.82 }, // Rich champagne gold
    { color: 0xd88c86, roughness: 0.34, metalness: 0.22 }, // Soft coral blush
    { color: 0x8cc0a8, roughness: 0.34, metalness: 0.18 }, // Saturated sage mint
  ];

  const ornamentMaterials = ornamentColors.map(
    (spec) =>
      new THREE.MeshStandardMaterial({
        color: spec.color,
        roughness: spec.roughness,
        metalness: spec.metalness,
        flatShading: true,
      }),
  );
  disposables.push(...ornamentMaterials);

  const ornamentAnchors = [
    { y: 0.62, r: 0.96, a: 0.3, s: 1.08 },
    { y: 0.66, r: 0.95, a: 1.55, s: 0.95 },
    { y: 0.60, r: 0.98, a: 2.75, s: 1.05 },
    { y: 0.64, r: 0.96, a: 4.05, s: 0.92 },
    { y: 0.62, r: 0.97, a: 5.3, s: 1.04 },
    { y: 1.12, r: 0.80, a: 0.85, s: 1.0 },
    { y: 1.18, r: 0.78, a: 2.1, s: 0.9 },
    { y: 1.14, r: 0.80, a: 3.45, s: 1.05 },
    { y: 1.16, r: 0.79, a: 4.75, s: 0.94 },
    { y: 1.10, r: 0.81, a: 5.9, s: 0.96 },
    { y: 1.62, r: 0.63, a: 0.25, s: 0.92 },
    { y: 1.68, r: 0.61, a: 1.65, s: 0.88 },
    { y: 1.64, r: 0.63, a: 3.05, s: 0.95 },
    { y: 1.66, r: 0.62, a: 4.5, s: 0.86 },
    { y: 2.12, r: 0.45, a: 0.95, s: 0.82 },
    { y: 2.16, r: 0.44, a: 2.6, s: 0.8 },
    { y: 2.14, r: 0.45, a: 4.35, s: 0.84 },
    { y: 2.55, r: 0.28, a: 1.8, s: 0.72 },
    { y: 2.58, r: 0.27, a: 4.9, s: 0.74 },
  ];

  ornamentAnchors.forEach((anchor, idx) => {
    const ornament = new THREE.Group();
    const ball = new THREE.Mesh(
      ornamentGeo,
      ornamentMaterials[idx % ornamentMaterials.length],
    );
    ball.castShadow = true;
    const cap = new THREE.Mesh(ornamentCapGeo, capMat);
    cap.position.y = 0.064;
    ornament.add(ball, cap);

    ornament.position.set(
      Math.cos(anchor.a) * anchor.r,
      anchor.y,
      Math.sin(anchor.a) * anchor.r,
    );
    ornament.scale.setScalar(anchor.s);
    group.add(ornament);
  });

  // Spiral fairy light garland + twinkling warm bulbs
  const spiralPoints: THREE.Vector3[] = [];
  const totalSteps = 84;
  const turns = 4.2;
  for (let i = 0; i <= totalSteps; i += 1) {
    const t = i / totalSteps;
    const y = 0.56 + t * 2.38;
    const radius = THREE.MathUtils.lerp(1.06, 0.21, t) + Math.sin(t * Math.PI * 8) * 0.018;
    const angle = t * Math.PI * 2 * turns;
    spiralPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(spiralPoints);
  const wireGeo = new THREE.TubeGeometry(curve, 96, 0.0085, 5, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0xc2a97a,
    roughness: 0.45,
    metalness: 0.45,
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  group.add(wireMesh);
  disposables.push(wireGeo, wireMat);

  const bulbGeo = new THREE.SphereGeometry(0.029, 8, 8);
  disposables.push(bulbGeo);

  const bulbColors = [0xffcf6b, 0xffe49c, 0xffc65c];
  const bulbs: FairyBulb[] = [];
  const bulbCount = 30;

  for (let i = 0; i < bulbCount; i += 1) {
    const t = (i + 0.5) / bulbCount;
    const pt = curve.getPointAt(t);
    const hex = bulbColors[i % bulbColors.length];
    const baseColor = new THREE.Color(hex);
    const mat = new THREE.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.05,
    });
    const bulb = new THREE.Mesh(bulbGeo, mat);
    bulb.position.copy(pt);
    group.add(bulb);
    disposables.push(mat);

    bulbs.push({
      mesh: bulb,
      material: mat,
      phase: i * 0.92,
      speed: 1.8 + (i % 4) * 0.45,
      baseColor,
    });
  }

  return {
    group,
    bulbs,
    star,
    update(elapsed: number) {
      // Gentle fairy light twinkle
      for (let i = 0; i < bulbs.length; i += 1) {
        const b = bulbs[i];
        const wave = 0.5 + 0.5 * Math.sin(elapsed * b.speed + b.phase);
        b.material.emissiveIntensity = 0.45 + wave * 1.45;
        const s = 0.9 + wave * 0.22;
        b.mesh.scale.setScalar(s);
      }

      // Subtle shimmer on the star topper
      star.rotation.y = Math.sin(elapsed * 0.6) * 0.14;
      starMat.emissiveIntensity = 0.22 + 0.12 * Math.sin(elapsed * 2.1);
    },
    dispose() {
      for (const item of disposables) {
        item.dispose();
      }
    },
  };
}
