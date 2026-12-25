'use strict';
// ===== Đồ hoạ City of Life: nhân vật, xe, công trình, bản đồ (vẽ hoàn toàn bằng canvas) =====
const INK = '#2a2140';
let g; // canvas đang vẽ (bản đồ hoặc cảnh làm việc)
const useCtx = c => { g = c; };
const TAU = Math.PI * 2;
const fillStroke = (c, s, w) => { g.fillStyle = c; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = w; g.stroke(); } };
const box = (x, y, w, h, c, r = 10, s, lw = 2.5) => { g.beginPath(); g.roundRect(x, y, w, h, r); fillStroke(c, s, lw); };
const dot = (x, y, r, c, ry = r, s, lw = 2.5) => { g.beginPath(); g.ellipse(x, y, Math.max(0, r), Math.max(0, ry), 0, 0, TAU); fillStroke(c, s, lw); };
const poly = (pts, c, s, lw = 2.5) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.lineJoin = 'round'; fillStroke(c, s, lw); };
const line = (pts, c, w = 4) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const curve = (x1, y1, cx, cy, x2, y2, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke(); };
const text = (t, x, y, s = 16, c = INK, halo) => { g.font = `700 ${s}px 'Baloo 2',sans-serif`; g.textAlign = 'center'; if (halo) { g.lineWidth = 4; g.strokeStyle = halo; g.lineJoin = 'round'; g.strokeText(t, x, y); } g.fillStyle = c; g.fillText(t, x, y); };
// Số giả ngẫu nhiên cố định để cảnh vật không nhấp nháy
const noise = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------- Nhân vật ----------
const OUTFIT = {
  driver: { top: '#27536b', leg: '#1f2a44', hat: 'cap' }, shipper: { top: '#1fae66', leg: '#2b3348', hat: 'helmet' },
  office: { top: '#f4f7ff', leg: '#33415c', tie: '#e2556b' }, fisher: { top: '#2a9d8f', leg: '#5b6b4b', hat: 'bucket' },
  farmer: { top: '#8a5a44', leg: '#4a3b32', hat: 'conical' }, chef: { top: '#ffffff', leg: '#3a3a46', hat: 'toque', apron: '#e2556b' },
  doctor: { top: '#f8fbff', leg: '#4d6f8f', hat: 'mirror' }, player: { top: '#ff8a5b', leg: '#3d4a7a' }
};
/* Vẽ người, gốc (x,y) là bàn chân.
   o: {kind, face, walk(thời gian đi, 0 = đứng), t, sit, hand:[dx,dy] tay phía trước, hand2, held(fn vẽ đồ ở tay trước), hair, skin, hairStyle, top, s, mood} */
function person(x, y, o = {}) {
  const f = o.face || 1, fit = OUTFIT[o.kind] || OUTFIT.player, top = o.top || fit.top, skin = o.skin || '#f6c9a4', hair = o.hair || '#2f2233';
  const t = o.t || 0, w = o.walk ? Math.sin(o.walk / 95) : 0, bob = o.walk ? Math.abs(w) * -3 : Math.sin(t / 420) * 1.2;
  g.save(); g.translate(x, y); g.scale((o.s || 1) * f, o.s || 1);
  // chân
  const leg = (dx, phase) => {
    if (o.sit) { line([[dx, -24], [dx + 14, -23], [dx + 15, -5]], fit.leg, 10); box(dx + 9, -7, 17, 8, '#4a3658', 4, INK, 2); return; }
    const lift = Math.max(0, phase) * 6, fx = dx + phase * 8;
    line([[dx, -24 + bob], [fx, -6 - lift]], fit.leg, 10); box(fx - 6, -7 - lift, 16, 8, '#4a3658', 4, INK, 2);
  };
  leg(-6, -w); leg(6, w);
  g.translate(0, bob);
  const arm = (sx, hand, back) => {
    const [hx, hy] = hand, ex = (sx + hx) / 2 + (back ? -3 : 3), ey = (-50 + hy) / 2 + 4;
    line([[sx, -50], [ex, ey], [hx, hy]], INK, 11); line([[sx, -50], [ex, ey], [hx, hy]], top, 7.5); dot(hx, hy, 4.5, skin, 4.5, INK, 1.8);
  };
  arm(-9, o.hand2 || [-15 + w * 9, -30], true);
  // thân áo
  poly([[-12, -55], [12, -55], [15, -22], [-15, -22]], top, INK);
  if (fit.apron) { poly([[-8, -42], [10, -42], [13, -18], [-11, -18]], fit.apron, INK, 2); }
  if (fit.tie) { poly([[-6, -55], [2, -45], [10, -55]], '#dfe6f7'); poly([[1, -50], [5, -47], [4, -33], [1, -29], [-2, -33], [-1, -47]], fit.tie, INK, 1.5); }
  if (o.kind === 'doctor') { line([[1, -55], [1, -23]], '#c8d6ea', 2); box(5, -46, 8, 8, '#e2556b', 2); line([[9, -44], [9, -40]], '#fff', 1.5); line([[7, -42], [11, -42]], '#fff', 1.5); }
  if (o.kind === 'shipper') { box(-13, -40, 27, 6, '#ffd23f', 2); }
  if (!o.kind || o.kind === 'player') { box(-12, -37, 25, 5, '#ffe3b0', 2); line([[-6, -55], [0, -48], [6, -55]], '#fff', 2.5); }
  // đầu
  const hs = o.hairStyle || 0;
  if (hs === 1) { dot(-10, -66, 14, hair, 19, INK); }                              // tóc dài
  if (hs === 2) { dot(-18, -74, 9, hair, 9, INK); }                                // búi tóc
  dot(1, -72, 17, skin, 17.5, INK);
  g.beginPath(); g.moveTo(-17, -68); g.bezierCurveTo(-22, -96, 20, -100, 19, -76);
  g.quadraticCurveTo(10, -78, 5, -84); g.quadraticCurveTo(0, -74, -9, -74); g.quadraticCurveTo(-11, -66, -17, -68); g.closePath(); fillStroke(hair, INK, 2.5);
  const blink = (t % 3300) < 130;
  for (const ex of [2, 12]) {
    if (blink || o.mood === 'happy') curve(ex - 3, -70, ex, -73, ex + 3, -70, INK, 2);
    else { dot(ex, -71, 2.6, INK, 3.4); dot(ex + .9, -72.4, 1, '#fff'); }
  }
  dot(-2, -64, 3.2, '#ff8f8f88', 2.2); dot(15, -65, 2.6, '#ff8f8f88', 2);
  if (o.mood === 'wow') dot(8, -62, 2.6, INK, 3.4); else curve(4, -63, 8, -59.5, 12, -63, INK, 1.8);
  // mũ
  if (fit.hat === 'conical') { poly([[-31, -79], [2, -110], [35, -79]], '#f1d189', INK); curve(-31, -79, 2, -72, 35, -79, INK, 2.5); line([[-12, -92], [16, -92]], '#c9a45c', 2); }
  if (fit.hat === 'bucket') { box(-15, -99, 32, 17, '#e9b44c', 8, INK); box(-24, -86, 50, 7, '#e9b44c', 4, INK); box(-15, -89, 32, 4, '#2a9d8f', 1); }
  if (fit.hat === 'cap') { box(-16, -97, 33, 17, '#163a4d', 9, INK); box(8, -85, 22, 6, '#163a4d', 3, INK); dot(4, -91, 3.5, '#ffd23f'); }
  if (fit.hat === 'helmet') { g.beginPath(); g.arc(1, -77, 21, Math.PI, 0); g.closePath(); fillStroke('#1fae66', INK, 2.5); box(-4, -84, 28, 6, '#bfeaff', 3, INK, 2); line([[-16, -77], [-10, -60]], INK, 2); }
  if (fit.hat === 'toque') { for (const [dx, dy, r] of [[-9, -101, 10], [4, -106, 12], [15, -100, 9]]) dot(dx, dy, r, '#fff', r, INK); box(-13, -98, 29, 13, '#fff', 3, INK); }
  if (fit.hat === 'mirror') { line([[-15, -82], [17, -84]], '#62748c', 4); dot(9, -87, 6, '#cfe4f5', 6, INK, 2); }
  // tay trước + đồ cầm
  const hand = o.hand || [15 - w * 9, -30];
  if (o.held) { g.save(); g.translate(hand[0], hand[1]); o.held(); g.restore(); }
  arm(9, hand);
  g.restore();
}
function nameTag(x, y, name, mine) {
  g.font = "700 15px 'Baloo 2',sans-serif"; const w = g.measureText(name).width + 18;
  box(x - w / 2, y, w, 21, mine ? '#ffd23f' : '#fffffff0', 10, INK, 2); text(name, x, y + 16, 15);
}

// ---------- Xe ----------
function wheel(x, y, r, spin) { dot(x, y, r, '#2b2b38', r, INK); dot(x, y, r * .55, '#dfe3ee'); for (let i = 0; i < 3; i++) { const a = spin + i * TAU / 3; line([[x, y], [x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5]], '#8b90a6', 2); } }
function vehicle(x, y, v, face, spin, rider) {
  g.save(); g.translate(x, y); g.scale(face || 1, 1);
  if (v === 'car') {
    poly([[-34, -40], [-20, -78], [22, -78], [40, -40]], '#bfeaffaa', INK);
    if (rider) person(2, -8, { ...rider, face: 1, sit: 1, s: .8, walk: 0 });
    line([[-34, -40], [-20, -80], [22, -80], [40, -40]], '#e2556b', 6);
    box(-64, -44, 128, 34, '#ff6b7d', 16, INK); box(-60, -28, 120, 7, '#ffd0d8', 3); box(-6, -37, 14, 4, '#fff', 2); dot(60, -30, 6, '#fff6a0', 8, INK, 2); dot(-61, -31, 4, '#ffb300', 7);
    wheel(-37, -10, 15, spin); wheel(38, -10, 15, spin);
  } else {
    if (v === 'bicycle') { for (const k of [-28, 28]) { g.beginPath(); g.arc(k, -15, 16, 0, TAU); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); line([[k, -15], [k + Math.cos(spin) * 14, -15 + Math.sin(spin) * 14]], '#8b90a6', 2); } }
    if (rider) person(-8, -8, { ...rider, face: 1, sit: 1, walk: 0, hand: [26, -38], hand2: [22, -38] });
    if (v === 'bicycle') { line([[-28, -15], [-10, -35], [18, -35], [0, -15], [-28, -15]], '#12a594', 5); line([[28, -15], [16, -48], [27, -50]], '#12a594', 5); box(-19, -41, 17, 6, INK, 3); }
    else {
      box(-40, -34, 52, 22, '#4f7cff', 11, INK); box(-30, -41, 34, 9, INK, 4); line([[28, -14], [18, -50], [9, -52]], '#2f54c4', 8);
      box(16, -46, 14, 30, '#4f7cff', 7, INK); dot(29, -43, 5, '#fff6a0', 5, INK, 2); wheel(-27, -12, 13, spin); wheel(29, -12, 13, spin);
    }
  }
  g.restore();
}

// ---------- Bản đồ ----------
const MW = 6300, MH = 5200;
// x = giữa nhà, y = chân nhà
const B = (id, x, y, w, h, style, name, wall, roof) => ({ id, x, y, w, h, style, name, wall, roof });
const BUILDINGS = [
  B('home', 220, 470, 180, 130, 'house', 'Trung Tâm Thông Tin', '#ffd9c2', '#e2556b'),
  B('bank', 500, 470, 200, 190, 'bank', 'Ngân hàng', '#e8eefc', '#3d5a98'),
  B('school', 950, 470, 210, 140, 'house', 'Trường lái', '#ffe9b3', '#e8861e'),
  B('work', 1260, 470, 220, 170, 'hall', 'TT Nhiệm vụ', '#d9f2e6', '#1f8f6f'),
  B('office', 1580, 470, 210, 330, 'tower', 'Công ty', '#8fb8e8', '#2f3e6b'),
  B('stocks', 2420, 1100, 210, 240, 'tower', 'Sàn cổ phiếu', '#9fe0cf', '#146b5a'),
  B('tools', 1000, 1120, 290, 170, 'shop', 'Chợ Đồ Nghề', '#fff0d0', '#d9534f'),
  B('cars', 1600, 1120, 260, 150, 'shop', 'Cửa hàng xe', '#dfe7ef', '#4a6278'),
  B('depot', 210, 1120, 210, 140, 'depot', 'Kho hàng', '#d9a066', '#8a5a3b'),
  B('food', 480, 1120, 190, 140, 'shop', 'Quán Phở', '#ffe0d0', '#2f8f5b'),
  B('hospital', 1940, 470, 220, 230, 'hospital', 'Bệnh viện', '#f6fbff', '#d9534f'),
  B('h1', 250, 1900, 170, 130, 'house', 'Nhà cô Mây', '#ffd1e8', '#8e5bb5'),
  B('h2', 620, 1900, 170, 130, 'house', 'Nhà anh Tí', '#cfe8ff', '#2f6fb0'),
  B('h3', 1330, 1900, 170, 130, 'house', 'Nhà bé Na', '#fff1b8', '#d9822b'),
  B('h4', 1710, 1900, 180, 150, 'house', 'Nhà bác Ba', '#dcf2c4', '#4c8b3f'),
  B('d1', 940, 1900, 160, 120, 'house', 'Nhà cô Lan', '#ffe0b2', '#8d5a3b'),
  B('d2', 2330, 1900, 170, 140, 'house', 'Nhà chú Hải', '#e1d5ff', '#5b4bb0'),
  B('d3', 2580, 1900, 150, 120, 'house', 'Nhà ông Sáu', '#d4f1f4', '#2a8a8f'),
  B('kitchen', 1850, 1020, 170, 130, 'house', 'Bếp Tập Trung', '#ffe6cc', '#d9534f'),
  B('grocery', 3050, 1050, 180, 130, 'house', 'Chợ Thực Phẩm', '#e3f6d5', '#3f8f4a')
];
{ let n = 0; const FUN = 'Nhà Anh Tèo|Chú Bán Cá Viên|Cô Tư Bánh Mì|Bác Ba Phi|Nhà Bé Bông|Anh Tí Sửa Xe|Dì Năm Chè Thập Cẩm|Ông Bảy Cờ Tướng|Chị Hai Uốn Tóc|Chú Sáu Xe Ôm|Nhà Thằng Cu Tí|Bà Tám Hóng Chuyện|Anh Béo Trà Sữa|Cô Út Kẹo Kéo|Thầy Đồ Gàn|Nhà Mèo Lười|Chú Tư Vé Số|Bé Na Mít Ướt'.split('|'),
  SPEC = [['police', 'Đồn Cảnh Sát Thành Phố', 'office'], ['petshop', 'Tiệm Thú Cưng', 'shop'], ['cinema', 'Rạp Chiếu Phim', 'office'], ['mall', 'Trung Tâm Thương Mại', 'office'], ['gold', 'Tiệm Vàng', 'shop'], ['beer', 'Quán Nhậu', 'shop'], ['factory', 'Khu Công Nghiệp', 'office'], ['park', 'Công Viên', 'house']];
  const COL = [['#ffd1e8','#8e5bb5'],['#cfe8ff','#2f6fb0'],['#fff1b8','#d9822b'],['#dcf2c4','#4c8b3f'],['#ffd9c2','#e2556b']];
  for (const y of [420, 1050, 2450, 3450, 4450]) for (let x = y < 2000 ? 3050 : 240; x < 6150; x += 340) {
    if ([740, 2100, 3550, 4650, 5750].some(r => Math.abs(x - r) < 180) || (y === 2450 && x < 2800) || (y === 1050 && x === 3050)) continue;
    const [a, b] = COL[n % 5]; const sp = SPEC[n], tall = !sp && n % 3 === 0;
    BUILDINGS.push(B(sp ? sp[0] : 'n' + n, x, y, tall ? 150 : 180, tall ? 250 : 140, sp ? sp[2] : tall ? 'office' : 'house', sp ? sp[1] : FUN[n % FUN.length], a, b)); n++;
  } }
const AT = Object.fromEntries(BUILDINGS.map(b => [b.id, b]));
const door = b => [b.x, b.y + 30];
const PIER = { x: 1120, top: 1400, bottom: 1505 };
const SPOT = { fish: [1120, 1488], farm: [2400, 1850] };
const BRIDGES = [690, 2050, 3500, 4600, 5700]; // mép trái cầu, rộng 100
const BLACK = { x: 2190, y: 70, w: 460, h: 540, gate: [420, 540] }; // Chợ Kín ở góc đông bắc
const STALLS = Array.from({ length: 8 }, (_, i) => ({ x: 2300 + (i % 4) * 130, y: i < 4 ? 330 : 540 }));
const BOOTH = { x: 2660, y: 690 };

function walkable(x, y) {
  if (x < 36 || x > MW - 36 || y < 110 || y > MH - 36) return false;
  if (BUILDINGS.some(b => Math.abs(x - b.x) < b.w / 2 + 12 && y < b.y + 8 && y > b.y - 55)) return false;
  if (y > 1432 && y < 1600) return BRIDGES.some(bx => x > bx + 6 && x < bx + 94) || (Math.abs(x - PIER.x) < 34 && y < PIER.bottom);
  if (y > 4995) return false;
  const M = BLACK, inX = x > M.x - 14 && x < M.x + M.w + 14;
  if (Math.abs(x - M.x) < 16 && y < M.y + M.h && (y < M.gate[0] || y > M.gate[1])) return false;
  if (Math.abs(x - M.x - M.w) < 16 && y < M.y + M.h + 16) return false;
  if (inX && (Math.abs(y - M.y - M.h) < 16 || Math.abs(y - M.y - 60) < 16)) return false;
  if (Math.abs(x - 2420) < 45 && y < 334 && y > 280) return false; // người bán
  if (((x - 1300) / 105) ** 2 + ((y - 800) / 62) ** 2 < 1) return false; // đài phun nước
  return true;
}

function windowPane(x, y, w, h, lit) { box(x, y, w, h, lit ? '#ffe58a' : '#bfe6ff', 4, INK, 2); line([[x + w / 2, y], [x + w / 2, y + h]], '#ffffffaa', 2); line([[x + 3, y + h * .6], [x + w * .4, y + 4]], '#ffffffcc', 2.5); }
function drawBuilding(b, t, fade) {
  const { x, y, w, h, style, wall, roof, name } = b, l = x - w / 2, top = y - h;
  dot(x + 14, y + 2, w / 2 + 18, '#1d12302e', 20);
  g.globalAlpha = fade ? .45 : 1;
  box(l, top, w, h, wall, 8, INK, 3); box(x + w / 2 - 22, top + 3, 19, h - 6, '#00000014', 5);
  box(l - 4, y - 12, w + 8, 14, '#9b8fa8', 4, INK, 2);
  if (style === 'house') {
    poly([[l - 20, top + 6], [x, top - 66], [x + w / 2 + 20, top + 6]], roof, INK, 3);
    for (let i = 1; i < 4; i++) line([[l - 20 + i * (w + 40) / 8, top + 6 - i * 18], [x + w / 2 + 20 - i * (w + 40) / 8, top + 6 - i * 18]], '#ffffff40', 3);
    box(x + w / 4, top - 66, 20, 34, '#a8574a', 3, INK, 2);
    for (let i = 0; i < 3; i++) { const p = (t / 1800 + i / 3) % 1; dot(x + w / 4 + 10 + p * 18, top - 74 - p * 46, 5 + p * 9, `rgba(255,255,255,${.8 - p * .8})`); }
    dot(x, top - 22, 13, '#bfe6ff', 13, INK, 2);
    for (const dx of [-w / 2 + 18, w / 2 - 52]) { windowPane(x + dx, y - 80, 34, 34); box(x + dx - 3, y - 45, 40, 9, '#8a5a3b', 3); for (let i = 0; i < 4; i++) dot(x + dx + 3 + i * 10, y - 47, 4.5, i % 2 ? '#ff6b8b' : '#ffd23f'); }
  } else if (style === 'bank') {
    poly([[l - 16, top + 4], [x, top - 58], [x + w / 2 + 16, top + 4]], roof, INK, 3); dot(x, top - 18, 17, '#ffd23f', 17, INK); text('₫', x, top - 10, 24);
    for (let i = 0; i < 4; i++) { const cx = l + 20 + i * (w - 40) / 3; box(cx - 10, top + 20, 20, h - 34, '#fff', 5, INK, 2); box(cx - 15, top + 14, 30, 10, '#c9d3ee', 2, INK, 2); }
  } else if (style === 'tower') {
    box(l - 8, top - 16, w + 16, 22, roof, 6, INK, 3); box(x - 36, top - 40, 72, 24, roof, 5, INK, 3); line([[x, top - 40], [x, top - 84]], INK, 4); dot(x, top - 88, 6, t % 1200 < 600 ? '#ff4d6d' : '#ffb3c0', 6, INK, 2);
    for (let r = 0; r < Math.floor((h - 90) / 46); r++) for (let k = 0; k < 4; k++) windowPane(l + 14 + k * (w - 28) / 4, top + 20 + r * 46, (w - 28) / 4 - 10, 32, noise(r * 7 + k + w) > .75);
  } else if (style === 'hall') {
    g.beginPath(); g.ellipse(x, top + 4, w / 2 + 12, 58, 0, Math.PI, 0); g.closePath(); fillStroke(roof, INK, 3); dot(x, top - 24, 19, '#fff', 19, INK); text('💼', x, top - 16, 22);
    for (let k = 0; k < 4; k++) windowPane(l + 16 + k * (w - 32) / 4, top + 22, (w - 32) / 4 - 10, 40);
  } else if (style === 'hospital') {
    box(l - 6, top - 14, w + 12, 20, roof, 6, INK, 3); box(x - 28, top - 66, 56, 52, '#fff', 8, INK, 3); box(x - 8, top - 58, 16, 36, '#d9534f', 2); box(x - 18, top - 48, 36, 16, '#d9534f', 2);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) windowPane(l + 18 + k * (w - 36) / 4, top + 20 + r * 44, (w - 36) / 4 - 12, 28);
  } else if (style === 'depot') {
    g.beginPath(); g.ellipse(x, top + 4, w / 2 + 8, 40, 0, Math.PI, 0); g.closePath(); fillStroke(roof, INK, 3);
    for (let i = 1; i < 9; i++) line([[l + i * w / 9, top + 8], [l + i * w / 9, y - 72]], '#00000022', 3);
    for (const [dx, dy] of [[-92, -26], [-68, -26], [-80, -50], [66, -26]]) { box(x + dx, y + dy, 26, 26, '#e8b86d', 3, INK, 2); line([[x + dx, y + dy], [x + dx + 26, y + dy + 26]], '#a9763f', 2); }
  } else { // cửa hàng: mái hiên sọc
    box(l - 6, top - 30, w + 12, 36, roof, 8, INK, 3); const n = Math.round(w / 30);
    for (let i = 0; i < n; i++) { const sx = l - 8 + i * (w + 16) / n, sw = (w + 16) / n; box(sx, top + 30, sw, 22, i % 2 ? '#fff' : roof, 0); dot(sx + sw / 2, top + 52, sw / 2, i % 2 ? '#fff' : roof, 8); }
    for (const dx of [-w / 2 + 14, w / 2 - 74]) { windowPane(x + dx, y - 78, 60, 52); }
    text(b.id === 'tools' ? '🎣  🔧  💻' : b.id === 'cars' ? '🚲  🛵  🚗' : '🍜  🥢', x, top - 6, 18);
  }
  box(x - 25, y - 60, 50, 60, '#7a4f86', 9, INK, 3); line([[x, y - 56], [x, y - 2]], INK, 2); dot(x - 6, y - 28, 3, '#ffd23f'); dot(x + 6, y - 28, 3, '#ffd23f');
  box(x - 36, y - 2, 72, 9, '#cfc4d8', 3, INK, 2);
  g.font = "700 15px 'Baloo 2',sans-serif"; const nw = g.measureText(name).width + 20;
  box(x - nw / 2, y - 88, nw, 23, '#fff8e6', 8, INK, 2.5); text(name, x, y - 71, 15);
  g.globalAlpha = 1;
}
function tree(x, y, t, k) {
  if (offScreen(x, y, 130)) return;
  const s = Math.sin(t / 900 + x) * 2.5, P = k % 3 === 1 ? ['#b94f7a', '#e879a0', '#ffb3cd'] : k % 3 ? ['#1f6b3a', '#2f9150', '#63c270'] : ['#2b6e2f', '#469a3c', '#86c95a'];
  g.save(); g.fillStyle = '#00000030'; g.beginPath(); g.ellipse(x + 10, y + 2, 34, 10, 0, 0, 7); g.fill();
  poly([[x - 9, y], [x - 5, y - 38], [x + 5, y - 38], [x + 9, y]], '#7a4a2a', '#3d2414', 2); line([[x - 1, y - 6], [x - 2, y - 34]], '#a8704a', 3); line([[x, y - 30], [x - 16, y - 48]], '#6b3f22', 4); line([[x, y - 34], [x + 15, y - 52]], '#6b3f22', 4);
  for (const [dx, dy, r, c] of [[0, -62, 33, 0], [-22, -52, 22, 0], [23, -55, 23, 0], [-13, -70, 22, 1], [13, -68, 24, 1], [0, -52, 23, 1], [-9, -79, 15, 2], [-22, -61, 9, 2], [12, -80, 9, 2]]) { g.fillStyle = P[c]; g.beginPath(); g.arc(x + dx + s, y + dy, r, 0, 7); g.fill(); }
  for (let i = 0; i < 9; i++) { g.fillStyle = P[(i % 2) * 2]; g.beginPath(); g.ellipse(x + s + ((i * 17) % 50) - 25, y - 42 - ((i * 23) % 40), 4, 2.5, i, 0, 7); g.fill(); }
  g.restore();
}
function lamp(x, y) { dot(x, y, 12, '#1d12302e', 5); line([[x, y], [x, y - 76]], '#3c3552', 6); box(x - 10, y - 94, 20, 20, '#fff2a8', 6, INK, 2.5); poly([[x - 14, y - 94], [x, y - 108], [x + 14, y - 94]], '#3c3552'); dot(x, y - 84, 30, '#fff2a822'); }
function drawStall(s, i, t, item) {
  const { x, y } = s;
  dot(x, y + 4, 66, '#00000050', 14);
  box(x - 56, y - 44, 112, 44, '#7b5a43', 3, INK, 3);
  for (let k = 0; k < 5; k++) line([[x - 34 + k * 17, y - 42], [x - 34 + k * 17, y - 4]], '#4d3629', 2);
  line([[x - 52, y - 44], [x - 56, y - 104]], '#4d3629', 6); line([[x + 52, y - 44], [x + 54, y - 98]], '#4d3629', 6);
  // mái tôn rỉ, mỗi sạp lệch một kiểu
  const tilt = noise(i) * 12 - 6, col = ['#8d8f91', '#a2674a', '#5f7d80', '#8a7a58'][i % 4];
  poly([[x - 70, y - 108 + tilt], [x + 68, y - 108 - tilt], [x + 62, y - 88 - tilt], [x - 64, y - 88 + tilt]], col, INK, 3);
  for (let k = 0; k < 8; k++) line([[x - 60 + k * 17, y - 106 + tilt * (1 - k / 3.5)], [x - 58 + k * 17, y - 90 + tilt * (1 - k / 3.5)]], '#00000035', 3);
  box(x - 30 + noise(i + 3) * 40, y - 104, 20, 11, '#c5543f99', 2);
  if (item) {
    box(x - 24, y - 80, 48, 36, '#d9c9a3', 3, INK, 2); text(item.type === 'video' ? '🎞️' : item.type === 'audio' ? '🎵' : '🖼️', x, y - 54, 24);
    const n = item.title.length > 14 ? item.title.slice(0, 13) + '…' : item.title; text(n, x, y - 24, 13, '#fff4d6', '#2b1d12');
  } else text('Sạp trống', x, y - 18, 13, '#cbb79a');
}
function drawPerson(o) { // cư dân / người chơi trên bản đồ
  dot(o.x, o.y + 2, o.v && o.v !== 'walk' ? 52 : 19, '#1d123040', 8);
  if (o.v && o.v !== 'walk') vehicle(o.x, o.y, o.v, o.face, o.moving ? o.moving / 70 : 0, { kind: o.kind, t: o.t });
  else person(o.x, o.y, { kind: o.kind, face: o.face, walk: o.moving, t: o.t, top: o.top, hair: o.hair, hairStyle: o.hairStyle });
  if (o.name) nameTag(o.x, o.y - 138, o.name, o.mine);
}

// Nền tĩnh vẽ sẵn một lần cho mượt
let ground;
const tiles = new Map();
let clip = null;
const offScreen = (x, y, pad) => { const m = g.getTransform?.(); if (!m) return false; const sx = m.a * x + m.e, sy = m.d * y + m.f, p = pad * m.a; return sx < -p || sx > g.canvas.width + p || sy < -p || sy > g.canvas.height + p; };
function paintGround() { ground = true; tiles.clear(); }
function drawGround() {
  const m = g.getTransform(), x0 = -m.e / m.a, y0 = -m.f / m.d, x1 = x0 + g.canvas.width / m.a, y1 = y0 + g.canvas.height / m.d;
  g.fillStyle = '#9bd77a'; g.fillRect(x0, y0, x1 - x0, y1 - y0); // luôn xóa khung cũ
  for (let j = Math.max(0, y0 / 640 | 0); j * 640 < Math.min(MH, y1); j++) for (let i = Math.max(0, x0 / 640 | 0); i * 640 < Math.min(MW, x1); i++) {
    const key = i + ',' + j; let c = tiles.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = c.height = 640; const keep = g; g = c.getContext('2d'); g.translate(-i * 640, -j * 640);
      clip = [i * 640, j * 640];
      try { paintWorld(); } finally { g = keep; clip = null; }
      c.addEventListener('contextlost', () => tiles.delete(key)); tiles.set(key, c);
      if (tiles.size > 24) tiles.delete(tiles.keys().next().value);
    } else { tiles.delete(key); tiles.set(key, c); }
    g.drawImage(c, i * 640, j * 640);
  }
}
for (const n of ['visibilitychange', 'fullscreenchange']) document.addEventListener?.(n, () => tiles.clear());
function paintWorld() {
  box(0, 0, MW, MH, '#9bd77a', 0);
  for (let i = 0; i < 7000; i++) { const x = noise(i) * MW, y = noise(i + 9999) * MH; if (clip && (x < clip[0] - 40 || x > clip[0] + 680 || y < clip[1] - 40 || y > clip[1] + 680)) continue; dot(x, y, 6 + noise(i + 5) * 24, i % 2 ? '#8ecd6e55' : '#aee28a55', 4 + noise(i + 6) * 9); }
  for (let i = 0; i < 3200; i++) { const x = noise(i + 50) * MW, y = noise(i + 70) * MH; if (clip && (x < clip[0] - 12 || x > clip[0] + 652 || y < clip[1] - 12 || y > clip[1] + 652)) continue; line([[x - 5, y - 7], [x, y], [x + 5, y - 8]], '#63ad55', 2); if (i % 5 === 0) { dot(x, y - 11, 4, ['#fff', '#ffd23f', '#ff8fab', '#b9a0ff'][i % 4]); dot(x, y - 11, 1.5, '#e8861e'); } }
  const road = (x, y, w, h) => { box(x - 16, y - 16, w + 32, h + 32, '#e9dcc3', 14); box(x, y, w, h, '#8a86a0', 0); };
  road(30, 570, 2140, 90); road(30, 1200, 2740, 90); road(690, 30, 100, 2040); road(2050, 30, 100, 2040);
  box(30, 570, 2140, 90, '#8a86a0', 0); box(30, 1200, 2740, 90, '#8a86a0', 0);
  for (const x of [690, 2050]) box(x, 30, 100, 2040, '#8a86a0', 0);
  for (const y of [612, 1242]) for (let x = 60; x < (y === 612 ? 2120 : 2740); x += 80) if (!(x > 650 && x < 800) && !(x > 2010 && x < 2160)) box(x, y, 40, 6, '#fff', 3);
  for (const x of [737, 2097]) for (let y = 60; y < 2040; y += 80) if (!(y > 520 && y < 670) && !(y > 1150 && y < 1300)) box(x, y, 6, 40, '#fff', 3);
  for (const x of [3500, 4600, 5700]) road(x, 30, 100, MH - 60);
  for (const x of [690, 2050]) road(x, 2040, 100, MH - 2070);
  road(2860, 570, MW - 2890, 90); road(2740, 1200, MW - 2770, 90); road(30, 2600, MW - 60, 90); road(30, 3600, MW - 60, 90);
  for (const y of [612, 1242, 2642, 3642]) for (let x = y < 2000 ? 2880 : 60; x < MW - 80; x += 80) box(x, y, 40, 6, '#fff', 3);
  box(0, 4720, MW, 290, '#f6dfa0', 0); box(0, 5010, MW, 190, '#2e9fd6', 0);
  for (let i = 0; i < 900; i++) dot(noise(i + 3) * MW, 4730 + noise(i + 8) * 265, 2.5, i % 2 ? '#e3c87e' : '#fff3c9');
  // quảng trường
  dot(1300, 845, 300, '#e9dcc3', 180, '#c9b694', 6);
  for (let r = 60; r < 290; r += 42) { g.beginPath(); g.ellipse(1300, 845, r, r * .6, 0, 0, TAU); g.strokeStyle = '#d6c5a3'; g.lineWidth = 3; g.stroke(); }
  // sông
  box(0, 1420, MW, 200, '#f0dca6', 0); box(0, 1440, MW, 160, '#4bb8e8', 0); box(0, 1480, MW, 90, '#38a5da', 0);
  for (const bx of BRIDGES) { box(bx - 8, 1410, 116, 220, '#b57b4f', 8, INK, 3); for (let y = 1424; y < 1625; y += 18) line([[bx - 4, y], [bx + 104, y]], '#8a5a3b', 3); for (const rx of [bx - 6, bx + 106]) { line([[rx, 1414], [rx, 1626]], '#6b432c', 8); for (let y = 1420; y < 1630; y += 40) dot(rx, y, 7, '#d9a066', 7, INK, 2); } }
  box(PIER.x - 40, PIER.top, 80, PIER.bottom - PIER.top + 8, '#c48a58', 5, INK, 3); for (let y = PIER.top + 14; y < PIER.bottom; y += 15) line([[PIER.x - 37, y], [PIER.x + 37, y]], '#8a5a3b', 3);
  // ruộng
  box(2180, 1680, 500, 340, '#a8754a', 18, INK, 4);
  for (let r = 0; r < 6; r++) { box(2198, 1700 + r * 52, 464, 26, '#8a5c38', 12); for (let c = 0; c < 14; c++) { const x = 2214 + c * 33, y = 1718 + r * 52; line([[x, y], [x, y - 16]], '#3f8f3a', 3); line([[x, y - 8], [x - 8, y - 18]], '#59b04a', 3); line([[x, y - 8], [x + 8, y - 18]], '#59b04a', 3); if (r % 2) dot(x, y - 19, 4, '#ffd23f'); } }
  // Chợ Kín: nền đất bẩn, vũng nước, rác
  const M = BLACK; box(M.x, M.y, M.w, M.h, '#8b7760', 10);
  for (let i = 0; i < 130; i++) dot(M.x + 20 + noise(i + 300) * (M.w - 40), M.y + 70 + noise(i + 400) * (M.h - 90), 5 + noise(i) * 26, i % 3 ? '#705e4b88' : '#a08b7088', 4 + noise(i + 2) * 8);
  for (const [x, y, r] of [[2250, 420, 34], [2480, 640, 46], [2680, 410, 28], [2390, 190, 30]]) { dot(x, y, r, '#566a70', r * .4, '#4a4038', 3); line([[x - r / 2, y - 3], [x, y - 7]], '#cfe4ea88', 3); }
  for (let i = 0; i < 46; i++) { const x = M.x + 24 + noise(i + 800) * (M.w - 48), y = M.y + 80 + noise(i + 900) * (M.h - 110); poly([[x, y], [x + 9, y - 3], [x + 7, y + 6]], ['#d9d0bd', '#c5543f', '#4f7c86', '#3c3228'][i % 4]); }
  
}
function water(t) {
  for (let i = 0; i < 70; i++) { const x = (noise(i + 20) * MW + t * .025 * (1 + i % 3)) % MW, y = 1452 + noise(i + 21) * 134; if (BRIDGES.some(b => x > b - 40 && x < b + 120) || (Math.abs(x - PIER.x) < 64 && y < PIER.bottom + 8)) continue; curve(x - 16, y, x, y - 6, x + 16, y, '#ffffff99', 3); }
  for (let i = 0; i < 6; i++) { const x = 180 + i * 470 + Math.sin(t / 1700 + i) * 30, y = 1500 + i % 3 * 30; dot(x, y, 20, '#3f9d57', 8); dot(x + 4, y - 4, 5, '#ff8fab'); }
  const jump = (t % 5200) / 700; if (jump < 1) { const x = 1500 + jump * 90, y = 1530 - Math.sin(jump * Math.PI) * 60; g.save(); g.translate(x, y); g.rotate((jump - .5) * 2); fishShape(0, 0, 14, '#ffb03a'); g.restore(); }
}
function fishShape(x, y, r, c) { poly([[x - r * .8, y], [x - r * 1.7, y - r * .7], [x - r * 1.7, y + r * .7]], c, INK, 2); dot(x, y, r, c, r * .65, INK, 2); dot(x + r * .45, y - r * .15, r * .15, INK); curve(x - r * .2, y - r * .5, x - r * .45, y, x - r * .2, y + r * .5, '#ffffffaa', 2); }
function fountain(t) {
  dot(1300, 822, 112, '#1d12302e', 58); dot(1300, 810, 104, '#d9d2e6', 56, INK, 3); dot(1300, 804, 88, '#5cc4ee', 44, INK, 2);
  box(1286, 740, 28, 62, '#d9d2e6', 8, INK); dot(1300, 740, 36, '#d9d2e6', 14, INK); dot(1300, 736, 27, '#5cc4ee', 9);
  for (let i = 0; i < 28; i++) { const p = (t / 1100 + i / 28) % 1, dir = i % 2 ? 1 : -1, sp = 30 + (i % 7) * 7; dot(1300 + dir * p * sp, 726 - Math.sin(p * Math.PI) * 52 + p * 70, 3.5, '#d8f4ff'); }
}
function blackMarketWalls(t, inside) {
  const M = BLACK, piece = (x, y, w, h, i) => {
    box(x, y, w, h, ['#7f8487', '#9a6248', '#66797c', '#857356'][i % 4], 3, INK, 2.5);
    for (let k = 8; k < w - 4; k += 12) line([[x + k, y + 4], [x + k, y + h - 4]], '#00000030', 3);
    if (i % 3 === 0) box(x + w * .2, y + h * .35, w * .4, h * .3, '#b5533c88', 2);
  };
  return [
    { y: M.y + 60, f: () => { for (let i = 0; i < 9; i++) piece(M.x + i * M.w / 9, M.y + noise(i) * 14, M.w / 9 + 2, 62 - noise(i) * 14, i); } },
    { y: M.gate[0], f: () => { for (let y = M.y + 50, i = 0; y < M.gate[0]; y += 62, i++) piece(M.x - 14, y - 26, 28, Math.min(70, M.gate[0] - y + 26), i + 1); } },
    { y: M.gate[1] + 2, f: () => { // cổng
      for (const y of [M.gate[0], M.gate[1] + 26]) box(M.x - 14, y - 112, 28, 112, '#4d3629', 4, INK, 3);
      box(M.x - 70, M.gate[0] - 150, 140, 40, '#2d2520', 4, INK, 3); line([[M.x - 4, M.gate[0] - 110], [M.x - 4, M.gate[0] - 100]], INK, 3);
      text('CHỢ KÍN', M.x, M.gate[0] - 122, 22, t % 2600 < 140 ? '#7a5a3a' : '#ffcf5c');
    } },
    { y: M.y + M.h - 2, f: () => { for (let y = M.y + 50, i = 0; y < M.y + M.h; y += 62, i++) piece(M.x + M.w - 14, y - 26, 28, 70, i + 2); } },
    { y: M.y + M.h + 4, f: () => { g.globalAlpha = inside ? .5 : 1; for (let i = 0; i < 10; i++) piece(M.x - 12 + i * (M.w + 20) / 10, M.y + M.h - 46 + noise(i + 7) * 12, (M.w + 20) / 10 + 2, 52 - noise(i + 7) * 12, i + 2); g.globalAlpha = 1; } }
  ];
}
function blackMarketClutter(t) {
  const M = BLACK, o = [];
  const barrel = (x, y, c) => ({ y, f: () => { dot(x + 3, y + 2, 18, '#00000045', 7); box(x - 15, y - 40, 30, 40, c, 7, INK, 2.5); line([[x - 15, y - 28], [x + 15, y - 28]], INK, 2); line([[x - 15, y - 12], [x + 15, y - 12]], INK, 2); } });
  o.push(barrel(2230, 210, '#7b4b36'), barrel(2264, 222, '#4f6d72'), barrel(2720, 250, '#7b4b36'), barrel(2230, 690, '#6d6a3d'));
  for (const [x, y, w] of [[2420, 190, 110], [2590, 200, 96]]) o.push({ y, f: () => { // chòi tạm
    box(x - w / 2, y - 62, w, 62, '#a98e6b', 3, INK, 3); box(x - 14, y - 38, 28, 38, '#3a2c22', 2); windowPane(x + w / 2 - 34, y - 52, 22, 20, true);
    poly([[x - w / 2 - 10, y - 58], [x - w / 2 + 6, y - 86], [x + w / 2, y - 80], [x + w / 2 + 12, y - 62]], '#6f7577', INK, 3); box(x - 20, y - 80, 30, 12, '#4a6fa5', 2);
  } });
  o.push({ y: 2000, f: () => { // dây phơi và bóng đèn
    for (const [x1, y1, x2, y2] of [[2215, 215, 2500, 195], [2440, 420, 2745, 400], [2215, 440, 2480, 455]]) {
      curve(x1, y1, (x1 + x2) / 2, (y1 + y2) / 2 + 34, x2, y2, '#2d2520', 2);
      for (let i = 1; i < 6; i++) { const u = i / 6, x = x1 + (x2 - x1) * u, y = y1 + (y2 - y1) * u + 68 * u * (1 - u), sw = Math.sin(t / 500 + i) * 3;
        if (i % 2) poly([[x - 10, y], [x + 10, y], [x + 12 + sw, y + 22], [x - 10 + sw, y + 20]], ['#c5543f', '#d9d0bd', '#4f7c86'][i % 3], INK, 1.5);
        else { dot(x, y + 9, 20, noise(i + Math.floor(t / 400)) > .1 ? '#ffd76a30' : '#ffd76a08'); dot(x, y + 7, 5, '#ffe9a0', 6, INK, 1.5); } }
    }
  } });
  return o.map(({ y, f }) => ({ y: y === 2000 ? y : 70 + (y - 70) * .82, f: () => { g.save(); g.translate(2190, 70); g.scale(.8, .82); g.translate(-2190, -70); f(); g.restore(); } }));
}
function crate(x, y) { dot(x, y, 18, '#00000030', 6); box(x - 15, y - 28, 30, 28, '#d9a066', 3, INK, 2.5); line([[x - 15, y - 28], [x + 15, y]], '#8a5a3b', 3); }
