import * as THREE from 'three';
import type { AccountingTextures, SceneDisposables } from './textures';

export interface AccountingSceneHandles {
  root: THREE.Group;
  profitBars: THREE.Mesh[];
  profitBarBaseY: number[];
  calcGroup: THREE.Group;
  coinStacks: THREE.Group[];
  invoiceGroup: THREE.Group;
  hoverables: THREE.Object3D[];
}

function trackGeo<T extends THREE.BufferGeometry>(geo: T, disposables: SceneDisposables): T {
  disposables.geometries.push(geo);
  return geo;
}

function trackMat<T extends THREE.Material>(mat: T, disposables: SceneDisposables): T {
  disposables.materials.push(mat);
  return mat;
}

function createRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const radius = Math.min(r, hw, hh);
  shape.moveTo(-hw + radius, -hh);
  shape.lineTo(hw - radius, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
  shape.lineTo(hw, hh - radius);
  shape.quadraticCurveTo(hw, hh, hw - radius, hh);
  shape.lineTo(-hw + radius, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
  shape.lineTo(-hw, -hh + radius);
  shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);
  return shape;
}

function makeRoundedSlab(
  w: number,
  d: number,
  thickness: number,
  cornerRadius: number,
  bevel: number,
  disposables: SceneDisposables,
): THREE.ExtrudeGeometry {
  const shape = createRoundedRectShape(w, d, cornerRadius);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.01, thickness - bevel * 2),
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.center();
  return trackGeo(geo, disposables);
}

/** Builds a gently arched page plane so the open ledger feels physical. */
function makeCurvedPageGeometry(
  width: number,
  depth: number,
  side: -1 | 1,
  disposables: SceneDisposables,
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 18, 1);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    // Distance from gutter edge (0 at spine, 1 at outer page edge)
    const t = side === -1 ? (width / 2 - x) / width : (x + width / 2) / width;
    const arch = Math.sin(t * Math.PI * 0.85) * 0.09;
    pos.setY(i, arch);
  }
  geo.computeVertexNormals();
  return trackGeo(geo, disposables);
}

export function buildAccountingDeskScene(
  textures: AccountingTextures,
  disposables: SceneDisposables,
): AccountingSceneHandles {
  const root = new THREE.Group();
  const hoverables: THREE.Object3D[] = [];

  // Shared PBR material palette (distinct roughness/metalness contrast)
  const obsidianDeskMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.deskAlbedo,
      bumpMap: textures.deskBump,
      bumpScale: 0.018,
      roughness: 0.72,
      metalness: 0.08,
    }),
    disposables,
  );

  const matteBlackMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161412,
      roughness: 0.62,
      metalness: 0.15,
    }),
    disposables,
  );

  const leatherCoverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1815,
      roughness: 0.78,
      metalness: 0.05,
    }),
    disposables,
  );

  const brushedBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xad7d56,
      roughness: 0.28,
      metalness: 0.82,
    }),
    disposables,
  );

  const satinRodeoMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcdb49e,
      roughness: 0.34,
      metalness: 0.68,
    }),
    disposables,
  );

  const ivoryPaperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4ede4,
      roughness: 0.9,
      metalness: 0.0,
    }),
    disposables,
  );

  const pageEdgeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdfd3c4,
      roughness: 0.88,
      metalness: 0.0,
    }),
    disposables,
  );

  // 1. Chamfered executive desk plinth (grounded top surface at y = 0)
  const plinthHeight = 0.24;
  const plinthGeo = makeRoundedSlab(6.8, 4.7, plinthHeight, 0.36, 0.045, disposables);
  const plinth = new THREE.Mesh(plinthGeo, obsidianDeskMat);
  plinth.position.y = -plinthHeight / 2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  root.add(plinth);

  // Brushed French Beige trim collar hugging the desk plinth
  const trimGeo = makeRoundedSlab(6.92, 4.82, 0.07, 0.4, 0.02, disposables);
  const trim = new THREE.Mesh(trimGeo, brushedBrassMat);
  trim.position.y = -plinthHeight + 0.04;
  trim.receiveShadow = true;
  root.add(trim);

  // Soft radial contact shadow beneath plinth
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(8.8, 6.4), disposables);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
    disposables,
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.position.y = -plinthHeight - 0.04;
  root.add(shadowPlane);

  // 2. Open Hardcover Hisab Ledger Book (left-center hero anchor)
  const bookGroup = new THREE.Group();
  bookGroup.position.set(-0.78, 0, 0.42);
  bookGroup.rotation.y = 0.16;

  const coverGeo = makeRoundedSlab(3.75, 2.55, 0.09, 0.1, 0.02, disposables);
  const coverMesh = new THREE.Mesh(coverGeo, leatherCoverMat);
  coverMesh.position.y = 0.045;
  coverMesh.castShadow = true;
  coverMesh.receiveShadow = true;
  bookGroup.add(coverMesh);

  // Brass spine accent bar
  const spineGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.11, 2.58), disposables);
  const spine = new THREE.Mesh(spineGeo, brushedBrassMat);
  spine.position.y = 0.055;
  bookGroup.add(spine);

  // Thick page stacks (left & right blocks)
  const blockGeo = trackGeo(new THREE.BoxGeometry(1.74, 0.16, 2.34), disposables);
  const leftBlock = new THREE.Mesh(blockGeo, pageEdgeMat);
  leftBlock.position.set(-0.91, 0.16, 0);
  leftBlock.castShadow = true;
  leftBlock.receiveShadow = true;
  bookGroup.add(leftBlock);

  const rightBlock = new THREE.Mesh(blockGeo, pageEdgeMat);
  rightBlock.position.set(0.91, 0.16, 0);
  rightBlock.castShadow = true;
  rightBlock.receiveShadow = true;
  bookGroup.add(rightBlock);

  // Curved top printed pages
  const leftPageGeo = makeCurvedPageGeometry(1.74, 2.34, -1, disposables);
  const leftPageMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ledgerLeft,
      roughness: 0.86,
      metalness: 0.0,
    }),
    disposables,
  );
  const leftPage = new THREE.Mesh(leftPageGeo, leftPageMat);
  leftPage.position.set(-0.91, 0.242, 0);
  leftPage.receiveShadow = true;
  bookGroup.add(leftPage);

  const rightPageGeo = makeCurvedPageGeometry(1.74, 2.34, 1, disposables);
  const rightPageMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.ledgerRight,
      roughness: 0.86,
      metalness: 0.0,
    }),
    disposables,
  );
  const rightPage = new THREE.Mesh(rightPageGeo, rightPageMat);
  rightPage.position.set(0.91, 0.242, 0);
  rightPage.receiveShadow = true;
  bookGroup.add(rightPage);

  // Draped French Beige silk ribbon bookmark
  const ribbonCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.25, -0.3),
    new THREE.Vector3(0.02, 0.26, 0.65),
    new THREE.Vector3(0.05, 0.24, 1.18),
    new THREE.Vector3(0.11, 0.12, 1.32),
    new THREE.Vector3(0.18, 0.02, 1.56),
  ]);
  const ribbonGeo = trackGeo(new THREE.TubeGeometry(ribbonCurve, 24, 0.032, 6, false), disposables);
  const ribbon = new THREE.Mesh(ribbonGeo, brushedBrassMat);
  ribbon.scale.set(1.8, 0.35, 1);
  ribbon.castShadow = true;
  bookGroup.add(ribbon);

  root.add(bookGroup);

  // 3. Tactile Modern-Retro Accounting Calculator (front-right hero object)
  const calcGroup = new THREE.Group();
  calcGroup.position.set(1.88, 0, 0.72);
  calcGroup.rotation.y = -0.34;

  // Inner angled cradle group so front sits low and screen angles toward viewer
  const calcTilt = new THREE.Group();
  calcTilt.position.y = 0.30;
  calcTilt.rotation.x = 0.16;

  // Beveled matte-black calculator body
  const calcBodyGeo = makeRoundedSlab(1.62, 2.18, 0.24, 0.16, 0.04, disposables);
  const calcBody = new THREE.Mesh(calcBodyGeo, matteBlackMat);
  calcBody.castShadow = true;
  calcBody.receiveShadow = true;
  calcTilt.add(calcBody);

  // Brushed brass perimeter bezel around top screen
  const screenBezelGeo = makeRoundedSlab(1.36, 0.56, 0.06, 0.06, 0.015, disposables);
  const screenBezel = new THREE.Mesh(screenBezelGeo, brushedBrassMat);
  screenBezel.position.set(0, 0.125, -0.68);
  calcTilt.add(screenBezel);

  // Warm backlit LCD canvas plane
  const lcdGeo = trackGeo(new THREE.PlaneGeometry(1.22, 0.42), disposables);
  lcdGeo.rotateX(-Math.PI / 2);
  const lcdMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.calcScreen,
      roughness: 0.25,
      metalness: 0.1,
      emissive: 0xcab095,
      emissiveMap: textures.calcScreen,
      emissiveIntensity: 0.32,
    }),
    disposables,
  );
  const lcdMesh = new THREE.Mesh(lcdGeo, lcdMat);
  lcdMesh.position.set(0, 0.158, -0.68);
  calcTilt.add(lcdMesh);

  // Instanced beveled tactile number keys (4 rows × 3 cols) + right accent column
  const keyGeo = makeRoundedSlab(0.26, 0.22, 0.09, 0.04, 0.018, disposables);
  const darkKeyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2521,
      roughness: 0.48,
      metalness: 0.14,
    }),
    disposables,
  );
  const numKeys = new THREE.InstancedMesh(keyGeo, darkKeyMat, 12);
  const dummy = new THREE.Object3D();
  let ki = 0;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      dummy.position.set(-0.44 + col * 0.31, 0.145, -0.14 + row * 0.31);
      dummy.updateMatrix();
      numKeys.setMatrixAt(ki++, dummy.matrix);
    }
  }
  numKeys.instanceMatrix.needsUpdate = true;
  numKeys.castShadow = true;
  calcTilt.add(numKeys);

  // Rodeo Dust operator keys (+, -, ×)
  const opKeys = new THREE.InstancedMesh(keyGeo, satinRodeoMat, 2);
  dummy.position.set(0.49, 0.145, -0.14);
  dummy.updateMatrix();
  opKeys.setMatrixAt(0, dummy.matrix);
  dummy.position.set(0.49, 0.145, 0.17);
  dummy.updateMatrix();
  opKeys.setMatrixAt(1, dummy.matrix);
  opKeys.instanceMatrix.needsUpdate = true;
  opKeys.castShadow = true;
  calcTilt.add(opKeys);

  // Prominent tall French Beige '=' key
  const eqGeo = makeRoundedSlab(0.26, 0.53, 0.11, 0.04, 0.018, disposables);
  const eqKey = new THREE.Mesh(eqGeo, brushedBrassMat);
  eqKey.position.set(0.49, 0.155, 0.635);
  eqKey.castShadow = true;
  calcTilt.add(eqKey);

  // Wedge rear support stand grounding calculator on plinth
  const standGeo = makeRoundedSlab(1.2, 0.72, 0.3, 0.08, 0.02, disposables);
  const stand = new THREE.Mesh(standGeo, matteBlackMat);
  stand.position.set(0, 0.15, -0.62);
  stand.castShadow = true;
  stand.receiveShadow = true;
  calcGroup.add(stand);

  calcGroup.add(calcTilt);
  calcGroup.userData.interactiveType = 'calculator';
  hoverables.push(calcGroup);
  root.add(calcGroup);

  // 4. Upright Parcel Invoice / Receipt Card on minimalist brass clip stand (back-right)
  const invoiceGroup = new THREE.Group();
  invoiceGroup.position.set(1.52, 0, -1.26);
  invoiceGroup.rotation.y = -0.26;

  // Solid base holder
  const holderGeo = makeRoundedSlab(1.36, 0.34, 0.12, 0.06, 0.02, disposables);
  const holder = new THREE.Mesh(holderGeo, matteBlackMat);
  holder.position.y = 0.06;
  holder.castShadow = true;
  holder.receiveShadow = true;
  invoiceGroup.add(holder);

  // Slot rail trim
  const slotGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.06, 0.12), disposables);
  const slot = new THREE.Mesh(slotGeo, brushedBrassMat);
  slot.position.set(0, 0.14, 0);
  invoiceGroup.add(slot);

  // Angled paper card
  const cardBodyGeo = trackGeo(new THREE.BoxGeometry(1.22, 1.54, 0.025), disposables);
  const cardMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.invoiceCard,
      roughness: 0.85,
      metalness: 0.0,
    }),
    disposables,
  );
  const cardMesh = new THREE.Mesh(cardBodyGeo, [
    ivoryPaperMat,
    ivoryPaperMat,
    ivoryPaperMat,
    ivoryPaperMat,
    cardMat,
    ivoryPaperMat,
  ]);
  cardMesh.position.set(0, 0.86, -0.06);
  cardMesh.rotation.x = -0.14;
  cardMesh.castShadow = true;
  cardMesh.receiveShadow = true;
  invoiceGroup.add(cardMesh);

  // Top brushed brass binder clip accent
  const clipGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.1, 0.075), disposables);
  const clip = new THREE.Mesh(clipGeo, brushedBrassMat);
  clip.position.set(0, 1.62, -0.165);
  clip.rotation.x = -0.14;
  clip.castShadow = true;
  invoiceGroup.add(clip);

  invoiceGroup.userData.interactiveType = 'invoice';
  hoverables.push(invoiceGroup);
  root.add(invoiceGroup);

  // 5. Real 3D Rising Profit Bar Chart Stage (back-left centerpiece behind ledger)
  const chartStage = new THREE.Group();
  chartStage.position.set(-1.55, 0, -1.32);
  chartStage.rotation.y = 0.24;

  const stageBaseGeo = makeRoundedSlab(2.38, 0.92, 0.14, 0.12, 0.025, disposables);
  const stageBase = new THREE.Mesh(stageBaseGeo, matteBlackMat);
  stageBase.position.y = 0.07;
  stageBase.castShadow = true;
  stageBase.receiveShadow = true;
  chartStage.add(stageBase);

  const stageTrimGeo = makeRoundedSlab(2.42, 0.96, 0.035, 0.12, 0.01, disposables);
  const stageTrim = new THREE.Mesh(stageTrimGeo, satinRodeoMat);
  stageTrim.position.y = 0.14;
  chartStage.add(stageTrim);

  const barSpecs = [
    { x: -0.78, h: 0.56, mat: matteBlackMat },
    { x: -0.26, h: 0.88, mat: satinRodeoMat },
    { x: 0.26, h: 1.24, mat: brushedBrassMat },
    { x: 0.78, h: 1.68, mat: brushedBrassMat },
  ];

  const profitBars: THREE.Mesh[] = [];
  const profitBarBaseY: number[] = [];

  barSpecs.forEach((spec, idx) => {
    const barGeo = makeRoundedSlab(0.36, 0.36, spec.h, 0.06, 0.02, disposables);
    const bar = new THREE.Mesh(barGeo, spec.mat);
    const baseY = 0.155 + spec.h / 2;
    bar.position.set(spec.x, baseY, 0);
    bar.castShadow = true;
    bar.receiveShadow = true;
    bar.userData.interactiveType = 'bar';
    bar.userData.barIndex = idx;
    hoverables.push(bar);
    profitBars.push(bar);
    profitBarBaseY.push(baseY);
    chartStage.add(bar);
  });

  // Ascending brass trend rod + tip sphere gliding cleanly along the bar tops
  const trendCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, 0.82, 0.26),
    new THREE.Vector3(-0.26, 1.15, 0.26),
    new THREE.Vector3(0.26, 1.52, 0.26),
    new THREE.Vector3(0.78, 1.98, 0.26),
  ]);
  const trendGeo = trackGeo(new THREE.TubeGeometry(trendCurve, 28, 0.026, 8, false), disposables);
  const trendRod = new THREE.Mesh(trendGeo, satinRodeoMat);
  trendRod.castShadow = true;
  chartStage.add(trendRod);

  const tipGeo = trackGeo(new THREE.SphereGeometry(0.068, 18, 18), disposables);
  const tipSphere = new THREE.Mesh(tipGeo, brushedBrassMat);
  tipSphere.position.set(0.78, 1.98, 0.26);
  tipSphere.castShadow = true;
  chartStage.add(tipSphere);

  root.add(chartStage);

  // 6. Embossed Brass Coin Stacks (accounting wealth/balance tactile cue)
  const coinStacks: THREE.Group[] = [];
  const coinRadius = 0.27;
  const coinThickness = 0.065;
  const coinGeo = trackGeo(
    new THREE.CylinderGeometry(coinRadius, coinRadius, coinThickness, 28),
    disposables,
  );
  const coinSideMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b6e49,
      roughness: 0.3,
      metalness: 0.85,
    }),
    disposables,
  );
  const coinFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.coinTop,
      roughness: 0.26,
      metalness: 0.82,
    }),
    disposables,
  );
  const coinMats = [coinSideMat, coinFaceMat, coinFaceMat];

  const stackDefs = [
    { x: -2.42, z: -0.05, count: 6, rotY: 0.3 },
    { x: -2.88, z: 0.42, count: 4, rotY: -0.45 },
    { x: 0.42, z: -1.52, count: 5, rotY: 0.15 },
  ];

  stackDefs.forEach((def) => {
    const stack = new THREE.Group();
    stack.position.set(def.x, 0, def.z);
    for (let i = 0; i < def.count; i++) {
      const coin = new THREE.Mesh(coinGeo, coinMats);
      const jitterX = Math.sin(i * 2.1 + def.x) * 0.012;
      const jitterZ = Math.cos(i * 1.7 + def.z) * 0.012;
      coin.position.set(jitterX, coinThickness / 2 + i * (coinThickness + 0.002), jitterZ);
      coin.rotation.y = def.rotY + i * 0.28;
      coin.castShadow = true;
      coin.receiveShadow = true;
      stack.add(coin);
    }
    stack.userData.interactiveType = 'coins';
    hoverables.push(stack);
    coinStacks.push(stack);
    root.add(stack);
  });

  // One leaning brass coin resting beside the front-left stack
  const leaningCoin = new THREE.Mesh(coinGeo, coinMats);
  leaningCoin.position.set(-2.46, 0.16, 0.56);
  leaningCoin.rotation.set(0.95, 0.4, 0.25);
  leaningCoin.castShadow = true;
  leaningCoin.receiveShadow = true;
  root.add(leaningCoin);

  // 7. Multi-part Fountain Pen (LatheGeometry barrel + brass trim + nib)
  const penGroup = new THREE.Group();
  penGroup.position.set(0.32, 0.095, 1.88);
  penGroup.rotation.set(0, -0.14, Math.PI / 2);

  const penProfile = [
    new THREE.Vector2(0.0, -1.25),
    new THREE.Vector2(0.055, -1.16),
    new THREE.Vector2(0.088, -0.9),
    new THREE.Vector2(0.094, 0.35),
    new THREE.Vector2(0.088, 0.55),
    new THREE.Vector2(0.068, 0.72),
    new THREE.Vector2(0.058, 0.88),
    new THREE.Vector2(0.04, 0.94),
    new THREE.Vector2(0.0, 0.94),
  ];
  const barrelGeo = trackGeo(new THREE.LatheGeometry(penProfile, 22), disposables);
  const barrel = new THREE.Mesh(barrelGeo, matteBlackMat);
  barrel.castShadow = true;
  barrel.receiveShadow = true;
  penGroup.add(barrel);

  // Brass cap ring & center band
  const ringGeo = trackGeo(new THREE.CylinderGeometry(0.099, 0.099, 0.09, 20), disposables);
  const centerRing = new THREE.Mesh(ringGeo, brushedBrassMat);
  centerRing.position.y = 0.25;
  penGroup.add(centerRing);

  const endRing = new THREE.Mesh(ringGeo, satinRodeoMat);
  endRing.scale.set(0.94, 0.65, 0.94);
  endRing.position.y = -0.96;
  penGroup.add(endRing);

  // Metallic nib cone silhouette
  const nibGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.34, 4), disposables);
  const nib = new THREE.Mesh(nibGeo, brushedBrassMat);
  nib.position.y = 1.08;
  nib.scale.set(1.0, 1.0, 0.45);
  nib.castShadow = true;
  penGroup.add(nib);

  // Pocket clip bar along the pen barrel
  const penClipGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.68, 0.032), disposables);
  const penClip = new THREE.Mesh(penClipGeo, satinRodeoMat);
  penClip.position.set(0.105, -0.35, 0);
  penGroup.add(penClip);

  root.add(penGroup);

  return {
    root,
    profitBars,
    profitBarBaseY,
    calcGroup,
    coinStacks,
    invoiceGroup,
    hoverables,
  };
}
