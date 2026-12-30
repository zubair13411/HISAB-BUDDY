import * as THREE from 'three';

export interface SceneDisposables {
  geometries: THREE.BufferGeometry[];
  materials: THREE.Material[];
  textures: THREE.Texture[];
}

export interface AccountingTextures {
  deskAlbedo: THREE.CanvasTexture;
  deskBump: THREE.CanvasTexture;
  ledgerLeft: THREE.CanvasTexture;
  ledgerRight: THREE.CanvasTexture;
  calcScreen: THREE.CanvasTexture;
  invoiceCard: THREE.CanvasTexture;
  coinTop: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable');
  }
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  disposables: SceneDisposables,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  disposables.textures.push(texture);
  return texture;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createAccountingTextures(
  anisotropy: number,
  disposables: SceneDisposables,
): AccountingTextures {
  // 1. Executive desk mat (obsidian leather grain + subtle accounting grid)
  const [deskCanvas, dCtx] = makeCanvas(512, 512);
  dCtx.fillStyle = '#151311';
  dCtx.fillRect(0, 0, 512, 512);

  // Fine warm noise grain
  for (let i = 0; i < 900; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 512;
    const alpha = 0.03 + (i % 5) * 0.009;
    dCtx.fillStyle = i % 2 === 0 ? `rgba(205, 180, 158, ${alpha})` : `rgba(0, 0, 0, ${alpha})`;
    dCtx.fillRect(px, py, 2, 2);
  }

  // Subtle architectural grid lines
  dCtx.strokeStyle = 'rgba(173, 125, 86, 0.14)';
  dCtx.lineWidth = 1;
  for (let p = 32; p < 512; p += 32) {
    dCtx.beginPath();
    dCtx.moveTo(p, 0);
    dCtx.lineTo(p, 512);
    dCtx.stroke();
    dCtx.beginPath();
    dCtx.moveTo(0, p);
    dCtx.lineTo(512, p);
    dCtx.stroke();
  }

  // Outer stitched brass hairline frame
  dCtx.strokeStyle = 'rgba(173, 125, 86, 0.34)';
  dCtx.lineWidth = 3;
  dCtx.setLineDash([10, 6]);
  dCtx.strokeRect(18, 18, 476, 476);
  dCtx.setLineDash([]);

  const deskAlbedo = configureTexture(deskCanvas, anisotropy, true, disposables);

  // Matching desk bump map
  const [bumpCanvas, bCtx] = makeCanvas(256, 256);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const px = Math.abs((Math.sin(i * 41.31) * 9127.13) % 1) * 256;
    const py = Math.abs((Math.sin(i * 19.77) * 5421.71) % 1) * 256;
    bCtx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.14)';
    bCtx.fillRect(px, py, 2, 2);
  }
  const deskBump = configureTexture(bumpCanvas, anisotropy, false, disposables);

  // 2. Open Ledger — Left Page (ruled sales entries)
  const [leftCanvas, lCtx] = makeCanvas(512, 640);
  lCtx.fillStyle = '#F8F4F0';
  lCtx.fillRect(0, 0, 512, 640);

  // Subtle inner gutter shadow gradient
  const leftGutter = lCtx.createLinearGradient(440, 0, 512, 0);
  leftGutter.addColorStop(0, 'rgba(94, 83, 72, 0)');
  leftGutter.addColorStop(1, 'rgba(30, 24, 18, 0.22)');
  lCtx.fillStyle = leftGutter;
  lCtx.fillRect(440, 0, 72, 640);

  // Header
  lCtx.fillStyle = '#0B0B0B';
  lCtx.font = 'bold 28px "Comic Sans MS", "Trebuchet MS", sans-serif';
  lCtx.fillText('HISAB LEDGER', 42, 66);

  lCtx.fillStyle = '#AD7D56';
  lCtx.fillRect(42, 82, 160, 4);

  lCtx.fillStyle = '#5E5348';
  lCtx.font = '600 16px "Trebuchet MS", sans-serif';
  lCtx.fillText('PLATFORM', 42, 122);
  lCtx.fillText('ITEM', 176, 122);
  lCtx.textAlign = 'right';
  lCtx.fillText('PROFIT', 446, 122);
  lCtx.textAlign = 'left';

  // Ruled header divider
  lCtx.strokeStyle = '#0B0B0B';
  lCtx.lineWidth = 2;
  lCtx.beginPath();
  lCtx.moveTo(40, 134);
  lCtx.lineTo(448, 134);
  lCtx.stroke();

  const rows: Array<[string, string, string]> = [
    ['TikTok', 'Silk Kurti', '+৳ 850'],
    ['Facebook', 'Watch Box', '+৳ 1,240'],
    ['Website', 'Leather Bag', '+৳ 2,100'],
    ['Instagram', 'Scarf Set', '+৳ 620'],
    ['WhatsApp', 'Perfume 50ml', '+৳ 980'],
    ['Facebook', 'Denim Jacket', '+৳ 1,450'],
    ['TikTok', 'Gift Hamper', '+৳ 740'],
    ['Website', 'Linen Shirt', '+৳ 1,120'],
  ];

  let ry = 176;
  rows.forEach(([platform, item, profit], idx) => {
    // Alternating warm paper stripe
    if (idx % 2 === 1) {
      lCtx.fillStyle = 'rgba(205, 180, 158, 0.16)';
      lCtx.fillRect(40, ry - 26, 408, 40);
    }
    lCtx.fillStyle = '#5E5348';
    lCtx.font = '600 16px "Trebuchet MS", sans-serif';
    lCtx.fillText(platform, 44, ry);

    lCtx.fillStyle = '#0B0B0B';
    lCtx.font = '16px "Trebuchet MS", sans-serif';
    lCtx.fillText(item, 176, ry);

    lCtx.fillStyle = '#8C5C36';
    lCtx.font = 'bold 16px "Trebuchet MS", sans-serif';
    lCtx.textAlign = 'right';
    lCtx.fillText(profit, 444, ry);
    lCtx.textAlign = 'left';

    lCtx.strokeStyle = '#D9C9B8';
    lCtx.lineWidth = 1.2;
    lCtx.beginPath();
    lCtx.moveTo(40, ry + 16);
    lCtx.lineTo(448, ry + 16);
    lCtx.stroke();
    ry += 46;
  });

  // Footer total line
  lCtx.fillStyle = '#0B0B0B';
  lCtx.fillRect(40, 550, 408, 3);
  lCtx.font = 'bold 19px "Trebuchet MS", sans-serif';
  lCtx.fillText('TOTAL NET', 44, 588);
  lCtx.textAlign = 'right';
  lCtx.fillStyle = '#AD7D56';
  lCtx.fillText('৳ 9,100', 444, 588);
  lCtx.textAlign = 'left';

  const ledgerLeft = configureTexture(leftCanvas, anisotropy, true, disposables);

  // 3. Open Ledger — Right Page (monthly profit bars & summary)
  const [rightCanvas, rCtx] = makeCanvas(512, 640);
  rCtx.fillStyle = '#F8F4F0';
  rCtx.fillRect(0, 0, 512, 640);

  const rightGutter = rCtx.createLinearGradient(0, 0, 74, 0);
  rightGutter.addColorStop(0, 'rgba(30, 24, 18, 0.22)');
  rightGutter.addColorStop(1, 'rgba(94, 83, 72, 0)');
  rCtx.fillStyle = rightGutter;
  rCtx.fillRect(0, 0, 74, 640);

  rCtx.fillStyle = '#0B0B0B';
  rCtx.font = 'bold 26px "Comic Sans MS", "Trebuchet MS", sans-serif';
  rCtx.fillText('MONTHLY SUMMARY', 64, 66);

  rCtx.fillStyle = '#CDB49E';
  rCtx.fillRect(64, 82, 180, 4);

  // Bar chart frame
  const barHeights = [96, 134, 118, 178, 152, 224];
  const labels = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN'];
  const chartBaseY = 382;
  rCtx.strokeStyle = '#D9C9B8';
  rCtx.lineWidth = 1.5;
  for (let g = 0; g < 4; g++) {
    const gy = chartBaseY - g * 64;
    rCtx.beginPath();
    rCtx.moveTo(64, gy);
    rCtx.lineTo(462, gy);
    rCtx.stroke();
  }

  barHeights.forEach((h, i) => {
    const bx = 76 + i * 64;
    const by = chartBaseY - h;
    rCtx.fillStyle = i === barHeights.length - 1 ? '#AD7D56' : i % 2 === 0 ? '#0B0B0B' : '#CDB49E';
    drawRoundedRect(rCtx, bx, by, 40, h, 5);
    rCtx.fill();

    rCtx.fillStyle = '#5E5348';
    rCtx.font = 'bold 13px "Trebuchet MS", sans-serif';
    rCtx.textAlign = 'center';
    rCtx.fillText(labels[i], bx + 20, chartBaseY + 24);
  });
  rCtx.textAlign = 'left';

  // Summary boxed cards
  const drawSummaryRow = (y: number, label: string, val: string, accent: boolean) => {
    drawRoundedRect(rCtx, 64, y, 398, 52, 8);
    rCtx.fillStyle = accent ? '#0B0B0B' : '#EFE7DE';
    rCtx.fill();

    rCtx.fillStyle = accent ? '#CDB49E' : '#5E5348';
    rCtx.font = 'bold 16px "Trebuchet MS", sans-serif';
    rCtx.fillText(label, 84, y + 32);

    rCtx.fillStyle = accent ? '#F8F4F0' : '#0B0B0B';
    rCtx.font = 'bold 20px "Trebuchet MS", sans-serif';
    rCtx.textAlign = 'right';
    rCtx.fillText(val, 442, y + 33);
    rCtx.textAlign = 'left';
  };

  drawSummaryRow(434, 'GROSS REVENUE', '৳ 62,400', false);
  drawSummaryRow(498, 'RETURNS MATCHED', '-৳ 4,150', false);
  drawSummaryRow(562, 'LOCKED PROFIT', '৳ 48,250', true);

  const ledgerRight = configureTexture(rightCanvas, anisotropy, true, disposables);

  // 4. Calculator LCD screen
  const [lcdCanvas, cCtx] = makeCanvas(512, 160);
  const lcdGrad = cCtx.createLinearGradient(0, 0, 0, 160);
  lcdGrad.addColorStop(0, '#DFCEBE');
  lcdGrad.addColorStop(1, '#CDB49E');
  cCtx.fillStyle = lcdGrad;
  cCtx.fillRect(0, 0, 512, 160);

  // Subtle LCD border groove
  cCtx.strokeStyle = 'rgba(11, 11, 11, 0.25)';
  cCtx.lineWidth = 6;
  cCtx.strokeRect(4, 4, 504, 152);

  // Subtle horizontal scan lines
  cCtx.fillStyle = 'rgba(11, 11, 11, 0.04)';
  for (let sy = 8; sy < 156; sy += 6) {
    cCtx.fillRect(8, sy, 496, 1.5);
  }

  cCtx.fillStyle = '#5E5348';
  cCtx.font = 'bold 20px "Trebuchet MS", sans-serif';
  cCtx.fillText('NET PROFIT  ·  BDT', 26, 40);

  cCtx.fillStyle = '#0B0B0B';
  cCtx.font = 'bold 68px "Courier New", monospace';
  cCtx.textAlign = 'right';
  cCtx.fillText('48,250.00', 484, 124);
  cCtx.textAlign = 'left';

  cCtx.fillStyle = '#0B0B0B';
  cCtx.font = 'bold 46px "Trebuchet MS", sans-serif';
  cCtx.fillText('৳', 26, 118);

  const calcScreen = configureTexture(lcdCanvas, anisotropy, true, disposables);

  // 5. Parcel Receipt / Invoice Card
  const [invCanvas, iCtx] = makeCanvas(448, 560);
  iCtx.fillStyle = '#F8F4F0';
  iCtx.fillRect(0, 0, 448, 560);

  // Top dark header strip
  iCtx.fillStyle = '#0B0B0B';
  iCtx.fillRect(0, 0, 448, 76);

  iCtx.fillStyle = '#F8F4F0';
  iCtx.font = 'bold 26px "Comic Sans MS", "Trebuchet MS", sans-serif';
  iCtx.fillText('HISAB BUDDY', 28, 48);

  iCtx.fillStyle = '#AD7D56';
  iCtx.font = 'bold 16px "Trebuchet MS", sans-serif';
  iCtx.textAlign = 'right';
  iCtx.fillText('INVOICE', 420, 46);
  iCtx.textAlign = 'left';

  iCtx.fillStyle = '#5E5348';
  iCtx.font = 'bold 14px "Trebuchet MS", sans-serif';
  iCtx.fillText('INVOICE NO', 28, 118);
  iCtx.fillText('PARCEL ID', 240, 118);

  iCtx.fillStyle = '#0B0B0B';
  iCtx.font = 'bold 19px "Courier New", monospace';
  iCtx.fillText('#HB-204', 28, 146);
  iCtx.fillText('P-88421', 240, 146);

  iCtx.strokeStyle = '#D9C9B8';
  iCtx.lineWidth = 2;
  iCtx.setLineDash([7, 5]);
  iCtx.beginPath();
  iCtx.moveTo(28, 174);
  iCtx.lineTo(420, 174);
  iCtx.stroke();
  iCtx.setLineDash([]);

  const drawReceiptLine = (y: number, name: string, amt: string) => {
    iCtx.fillStyle = '#0B0B0B';
    iCtx.font = '18px "Trebuchet MS", sans-serif';
    iCtx.fillText(name, 28, y);
    iCtx.textAlign = 'right';
    iCtx.font = 'bold 18px "Courier New", monospace';
    iCtx.fillText(amt, 420, y);
    iCtx.textAlign = 'left';
  };

  drawReceiptLine(218, 'Silk Kurti × 1', '৳ 1,850');
  drawReceiptLine(258, 'Linen Scarf × 2', '৳ 1,400');
  drawReceiptLine(298, 'Courier Fee', '৳ 120');

  iCtx.strokeStyle = '#0B0B0B';
  iCtx.lineWidth = 2.5;
  iCtx.beginPath();
  iCtx.moveTo(28, 330);
  iCtx.lineTo(420, 330);
  iCtx.stroke();

  iCtx.fillStyle = '#0B0B0B';
  iCtx.font = 'bold 20px "Trebuchet MS", sans-serif';
  iCtx.fillText('TOTAL TO PAY', 28, 372);
  iCtx.fillStyle = '#AD7D56';
  iCtx.font = 'bold 28px "Courier New", monospace';
  iCtx.textAlign = 'right';
  iCtx.fillText('৳ 3,370', 420, 374);
  iCtx.textAlign = 'left';

  // Vector barcode bars
  const barPattern = [4, 2, 6, 3, 2, 5, 4, 2, 3, 6, 2, 4, 5, 2, 3, 4, 2, 6, 3, 2, 5, 2, 4, 3, 6];
  let bx = 56;
  iCtx.fillStyle = '#0B0B0B';
  barPattern.forEach((w, idx) => {
    if (idx % 2 === 0) {
      iCtx.fillRect(bx, 426, w * 2.2, 66);
    }
    bx += w * 3.1;
  });

  iCtx.fillStyle = '#5E5348';
  iCtx.font = 'bold 14px "Trebuchet MS", sans-serif';
  iCtx.textAlign = 'center';
  iCtx.fillText('THANK YOU FOR YOUR ORDER', 224, 524);
  iCtx.textAlign = 'left';

  const invoiceCard = configureTexture(invCanvas, anisotropy, true, disposables);

  // 6. Embossed Brass Coin Top Face
  const [coinCanvas, oCtx] = makeCanvas(256, 256);
  oCtx.fillStyle = '#AD7D56';
  oCtx.fillRect(0, 0, 256, 256);

  oCtx.strokeStyle = '#DFCBB9';
  oCtx.lineWidth = 10;
  oCtx.beginPath();
  oCtx.arc(128, 128, 108, 0, Math.PI * 2);
  oCtx.stroke();

  oCtx.strokeStyle = '#6E4B2F';
  oCtx.lineWidth = 4;
  oCtx.beginPath();
  oCtx.arc(128, 128, 92, 0, Math.PI * 2);
  oCtx.stroke();

  oCtx.fillStyle = '#F3E5D7';
  oCtx.font = 'bold 104px "Trebuchet MS", sans-serif';
  oCtx.textAlign = 'center';
  oCtx.textBaseline = 'middle';
  oCtx.fillText('৳', 128, 132);

  const coinTop = configureTexture(coinCanvas, anisotropy, true, disposables);

  // 7. Soft radial contact shadow plane texture
  const [shadowCanvas, sCtx] = makeCanvas(256, 256);
  const sGrad = sCtx.createRadialGradient(128, 128, 18, 128, 128, 124);
  sGrad.addColorStop(0, 'rgba(0, 0, 0, 0.7)');
  sGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0.34)');
  sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 256, 256);

  const contactShadow = configureTexture(shadowCanvas, anisotropy, true, disposables);

  return {
    deskAlbedo,
    deskBump,
    ledgerLeft,
    ledgerRight,
    calcScreen,
    invoiceCard,
    coinTop,
    contactShadow,
  };
}
