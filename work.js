'use strict';
// ===== Cảnh làm việc có hoạt ảnh và thao tác cho từng nghề =====
// Work.open(el, {kind, step, need, tool, commit, moveOn, say})
//   commit(): gọi server cho 1 công đoạn, trả {step, need, pay, broken} hoặc null nếu lỗi
const Work = (() => {
  const W = 480, H = 300;
  let S = null, raf = 0;
  const ease = p => p * p * (3 - 2 * p), lerp = (a, b, p) => a + (b - a) * p, clamp = p => Math.max(0, Math.min(1, p));
  const code = () => 'HS-' + (1000 + Math.random() * 9000 | 0);

  // hạt bắn: đất, nước, vụn rau…
  const burst = (x, y, color, n = 9, up = 170, r = 4) => { for (let i = 0; i < n; i++) S.parts.push({ x, y, vx: (Math.random() - .5) * 170, vy: -Math.random() * up - 40, r: r * (.6 + Math.random()), c: color, life: .8 }); };
  const floatText = (t, x, y, c = '#fff') => S.parts.push({ x, y, vx: 0, vy: -46, text: t, c, life: 1.1, g: 0 });
  function particles(dt) {
    S.parts = S.parts.filter(p => (p.life -= dt) > 0);
    for (const p of S.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.g ?? 420) * dt; if (p.text) text(p.text, p.x, p.y, 20, p.c, INK); else dot(p.x, p.y, p.r, p.c); }
  }
  const sky = (a, b) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, a); gr.addColorStop(1, b); box(0, 0, W, H, gr, 0); };
  const cloud = (x, y) => { dot(x, y, 26, '#ffffffcc', 13); dot(x + 20, y - 8, 18, '#ffffffcc', 14); dot(x + 38, y + 2, 22, '#ffffffcc', 11); };
  const me = (x, y, o) => person(x, y, { kind: S.kind, t: S.t, s: 1.45, ...o });
  // đổi toạ độ cục bộ của nhân vật (tỉ lệ 1.45) ra toạ độ cảnh
  const at = (x, y, [dx, dy]) => [x + dx * 1.45, y + dy * 1.45];
  // tiến độ cú ra tay đang diễn ra (0..1) hoặc -1 nếu đang nghỉ
  const swing = () => S.anim < 0 ? -1 : clamp(S.anim / S.round.dur);

  // ----- Định nghĩa các công đoạn: draw(n = số lần đã làm xong, a = tiến độ cú đang làm) -----
  const soil = () => { sky('#9fdcff', '#e8f7ff'); cloud(60 + (S.t / 90) % 420, 45); dot(90, 190, 170, '#86c96a', 70); dot(390, 196, 190, '#79bd62', 66); box(0, 190, W, 110, '#a8754a', 0); for (let i = 0; i < 5; i++) box(200, 206 + i * 19, 260, 9, '#8a5c38', 5); };
  const sprouts = (grow, ripe) => { for (let i = 0; i < 5; i++) { const x = 225 + i * 52, y = 232, h = 4 + grow * 40; line([[x, y], [x, y - h]], '#3f8f3a', 4); if (grow > .15) { dot(x - 9, y - h * .6, 10 * grow, '#59b04a', 5 * grow); dot(x + 9, y - h * .75, 10 * grow, '#59b04a', 5 * grow); } if (ripe) { dot(x, y - h - 6, 7, '#ffd23f', 11, INK, 2); } } };
  const hoe = ang => () => { g.rotate(ang); line([[0, 6], [0, -36]], '#8d5a3b', 4); poly([[-1, -36], [18, -38], [16, -27], [-1, -30]], '#9aa3b5', INK, 2); };
  const FARM = [
    { label: 'Cuốc đất', btn: '⛏️ Cuốc', taps: 4, dur: 520, hit: .55, fx: () => burst(215, 225, '#7a4f2e', 11),
      draw(n, a) { soil(); for (let i = 0; i < n; i++) dot(222 + i * 62, 230, 20, '#6e4527', 9);
        const up = a < 0 ? .25 : a < .4 ? lerp(.25, 1, a / .4) : a < .55 ? lerp(1, 0, (a - .4) / .15) : .0;
        const h = [lerp(27, 4, up), lerp(-24, -66, up)]; me(140, 250, { hand: h, hand2: [h[0] - 7, h[1] + 5], held: hoe(lerp(2.0, -.5, up)) }); } },
    { label: 'Gieo hạt', btn: '🌱 Gieo', taps: 3, dur: 600, hit: .5, fx: n => floatText('+ hạt giống', 260 + n * 60, 180, '#ffe58a'),
      draw(n, a) { soil(); const h = a < 0 ? [18, -38] : [lerp(-6, 28, ease(a)), -38 - Math.sin(a * Math.PI) * 18]; me(130, 250, { hand: h, held: () => dot(0, 0, 8, '#d9a066', 8, INK, 2) });
        for (let i = 0; i < n * 3; i++) dot(225 + (i % 9) * 28, 232 + (i % 2) * 6, 4, '#f4e1a1', 3, INK, 1);
        if (a > .35) for (let i = 0; i < 9; i++) { const p = clamp((a - .35) * 1.7 - i * .02); dot(lerp(175, 230 + i * 26, p), lerp(180, 232, p) - Math.sin(p * Math.PI) * 40, 3.5, '#f4e1a1', 3, INK, 1); } } },
    { label: 'Tưới nước', btn: '💧 Tưới', taps: 4, dur: 650, hit: .7, fx: n => floatText('Cây lớn!', 340, 170 - n * 4, '#bdf5a0'),
      draw(n, a) { soil(); sprouts((n + (a > 0 ? a : 0)) / 4 * .75); const tip = a < 0 ? 0 : Math.sin(a * Math.PI) * .55;
        me(130 + Math.min(n, 3) * 26, 250, { hand: [30, -42], held: () => { g.rotate(tip); box(-4, -6, 24, 19, '#4aa3df', 5, INK, 2); line([[18, -2], [34, -12]], '#4aa3df', 5); line([[2, -6], [8, -15], [18, -7]], '#2f78b0', 3); } });
        if (a > .15 && a < .9) { const x = 130 + Math.min(n, 3) * 26 + 93; for (let i = 0; i < 16; i++) { const p = (S.t / 340 + i / 16) % 1; dot(x + p * 46 + (i % 3) * 6, 170 + p * p * 62, 3, '#8fdcff'); } } } },
    { label: 'Thu hoạch', btn: '🌾 Gặt', taps: 5, dur: 480, hit: .5, fx: n => { burst(225 + (n % 5) * 52, 190, '#ffd23f', 8); floatText('+1 bông lúa', 225 + (n % 5) * 52, 160, '#ffe58a'); },
      draw(n, a) { soil(); for (let i = n; i < 5; i++) { const x = 225 + i * 52; line([[x, 232], [x, 186]], '#8fa83a', 4); dot(x - 8, 204, 9, '#b9b84a', 5); dot(x + 8, 198, 9, '#b9b84a', 5); dot(x, 180, 8, '#ffd23f', 13, INK, 2); }
        const x = 180 + Math.min(n, 4) * 52, c = a < 0 ? 0 : Math.sin(a * Math.PI);
        me(x, 252, { hand: [22 + c * 10, -30], held: () => { g.rotate(-.6 + c * 1.5); line([[0, 4], [3, -8]], '#8d5a3b', 5); curve(3, -8, 26, -30, 30, -2, '#aab3c5', 4); } });
        if (a > .45) { const p = (a - .45) / .55; dot(lerp(x + 45, 60, p), lerp(185, 240, p) - Math.sin(p * Math.PI) * 90, 8, '#ffd23f', 13, INK, 2); }
        box(30, 232, 70, 36, '#c48a58', 8, INK, 3); for (let i = 0; i < n; i++) dot(42 + i * 12, 230, 6, '#ffd23f', 12, INK, 2); } }
  ];

  const kitchen = () => { sky('#ffe7c7', '#ffd3a8'); for (let x = 0; x < W; x += 40) for (let y = 0; y < 170; y += 40) box(x + 2, y + 2, 36, 36, '#ffffff55', 5); box(330, 20, 110, 70, '#bfe6ff', 8, INK, 3); line([[385, 20], [385, 90]], INK, 3); box(0, 210, W, 90, '#b98152', 0); box(0, 204, W, 14, '#e8d8c3', 4, INK, 2); };
  const pot = (x, boiling, fill) => { box(x - 56, 196, 112, 12, '#4a4458', 4); if (boiling) for (let i = 0; i < 6; i++) { const f = 10 + Math.sin(S.t / 80 + i * 2) * 5; poly([[x - 46 + i * 17, 204], [x - 38 + i * 17, 204 - f], [x - 30 + i * 17, 204]], i % 2 ? '#ff9f43' : '#ffd23f'); } box(x - 52, 130, 104, 66, '#9aa3b5', 14, INK, 3); dot(x, 132, 52, '#6d7488', 13, INK, 3); dot(x, 133, 45, fill, 9);
    if (boiling) { for (let i = 0; i < 7; i++) { const p = (S.t / 700 + i / 7) % 1; dot(x - 34 + i * 11, 133 - p * 7, 3 + p * 3, '#ffffffaa'); } for (let i = 0; i < 4; i++) { const p = (S.t / 1600 + i / 4) % 1; dot(x - 25 + i * 17 + Math.sin(p * 9) * 7, 120 - p * 80, 8 + p * 12, `rgba(255,255,255,${.6 - p * .6})`); } } };
  const CHEF = [
    { label: 'Thái nguyên liệu', btn: '🔪 Thái', taps: 6, dur: 300, hit: .6, fx: () => burst(268, 195, '#59b04a', 5, 110, 3),
      draw(n, a) { kitchen(); box(180, 190, 190, 16, '#d9a066', 6, INK, 3); const cut = n * 17; box(200 + cut, 178, 130 - cut, 14, '#59b04a', 7, INK, 2); for (let i = 0; i < n; i++) dot(196 + i * 13, 186 - (i % 2) * 5, 7, '#8bdb8a', 6, INK, 2);
        const d = a < 0 ? 0 : Math.sin(a * Math.PI); const h = [lerp(52, 56, d), lerp(-58, -36, d)];
        me(125, 262, { hand: h, hand2: [46, -40], held: () => { line([[-6, 0], [6, 0]], '#5b3b2a', 6); poly([[6, -4], [34, -3], [30, 8], [6, 6]], '#dfe3ee', INK, 2); } }); } },
    { label: 'Nấu nước dùng', btn: '🥄 Khuấy', taps: 5, dur: 520, hit: .5, fx: () => floatText('Thơm quá!', 270, 80, '#ffe58a'),
      draw(n, a) { kitchen(); pot(270, true, '#d9a441'); const r = a < 0 ? 0 : a * TAU;
        me(170, 262, { hand: [52 + Math.cos(r) * 14, -82 + Math.sin(r) * 4], held: () => line([[0, -4], [20, 26]], '#8d5a3b', 5) }); } },
    { label: 'Nêm gia vị', btn: '🧂 Nêm', taps: 3, dur: 600, hit: .6, fx: n => floatText(['+ muối', '+ quế hồi', '+ hành'][n] || '+ gia vị', 270, 90),
      draw(n, a) { kitchen(); pot(270, true, '#d9a441'); const sh = a < 0 ? 0 : Math.sin(a * 6 * Math.PI) * 5;
        me(170, 262, { hand: [48, -90 + sh], held: () => { g.rotate(a < 0 ? .3 : 2.2); box(-7, -11, 14, 22, '#fff', 4, INK, 2); box(-7, -15, 14, 6, '#e2556b', 2, INK, 2); } });
        if (a > .1) for (let i = 0; i < 12; i++) { const p = (S.t / 300 + i / 12) % 1; dot(250 + (i % 4) * 5, 100 + p * 32, 2, '#fff'); } } },
    { label: 'Múc ra tô', btn: '🍜 Múc', taps: 3, dur: 700, hit: .75, fx: n => { if (n === 2) floatText('Phở xong!', 390, 130, '#ffe58a'); },
      draw(n, a) { kitchen(); pot(250, false, '#d9a441'); g.beginPath(); g.ellipse(390, 184, 52, 26, 0, 0, Math.PI); g.closePath(); fillStroke('#fff', INK, 3); dot(390, 184, 52, '#fff', 10, INK, 3); const lv = n + (a > .75 ? 1 : 0); if (lv) { dot(390, 184, 16 + lv * 11, '#d9a441', 3 + lv * 1.6); if (lv > 1) { dot(376, 182, 9, '#c96a4a', 4); dot(404, 182, 8, '#59b04a', 3); } }
        const p = a < 0 ? 0 : ease(a < .7 ? a / .7 : 1 - (a - .7) / .3), h = [lerp(36, 112, p), -82 - Math.sin(p * Math.PI) * 30];
        me(175, 262, { hand: h, held: () => { line([[0, 0], [16, 16]], '#8b90a6', 4); dot(20, 19, 11, '#8b90a6', 8, INK, 2); } });
        if (a > .6) for (let i = 0; i < 6; i++) dot(388 + i % 3 * 4, 150 + ((S.t / 200 + i / 6) % 1) * 32, 4, '#d9a441'); } }
  ];

  const ward = () => { sky('#dff4ff', '#f4fbff'); box(0, 215, W, 85, '#cfe0ea', 0); box(20, 30, 100, 80, '#bfe6ff', 8, INK, 3); box(385, 30, 62, 62, '#fff', 10, INK, 3); box(409, 40, 14, 42, '#d9534f', 2); box(395, 54, 42, 14, '#d9534f', 2); box(230, 188, 200, 22, '#fff', 8, INK, 3); line([[245, 210], [245, 245]], '#62748c', 7); line([[415, 210], [415, 245]], '#62748c', 7); };
  const patient = mood => person(330, 214, { s: 1.35, face: -1, sit: 1, t: S.t + 900, top: '#a7d7c5', hair: '#6b432c', hairStyle: 1, mood });
  const DOCTOR = [
    { label: 'Nghe tim phổi', btn: '🩺 Đặt ống nghe', taps: 4, dur: 650, hit: .5, fx: () => floatText('thình thịch', 320, 100, '#ff7d9c'),
      draw(n, a) { ward(); patient(); const p = a < 0 ? 0 : Math.sin(a * Math.PI), h = [lerp(34, 76, p), lerp(-40, -47, p)];
        me(185, 255, { hand: h, held: () => { curve(-2, -2, -30, 30, -22, -14, '#3c3552', 3); dot(2, 0, 7, '#cfd6e4', 7, INK, 2); } });
        box(130, 30, 210, 56, '#14253a', 8, INK, 3); const pts = []; for (let x = 0; x <= 196; x += 4) { const u = (x + S.t / 6) % 70; pts.push([137 + x, 58 - (n || a > 0 ? (u < 6 ? u * 3 : u < 14 ? 18 - (u - 6) * 5 : u < 18 ? -22 + (u - 14) * 5.5 : 0) : 0)]); } line(pts, '#5dffa8', 2.5); } },
    { label: 'Đo nhiệt độ', btn: '🌡️ Đo', taps: 3, dur: 700, hit: .8, fx: n => floatText(['37.4°', '38.1°', '38.6° Sốt nhẹ'][n] || '38.6°', 330, 100, '#ffb03a'),
      draw(n, a) { ward(); patient('wow'); const p = a < 0 ? 0 : Math.sin(a * Math.PI);
        me(185, 255, { hand: [lerp(34, 70, p), lerp(-48, -70, p)], held: () => { line([[0, 0], [20, -3]], INK, 7); line([[1, 0], [19, -3]], '#fff', 4); dot(21, -3, 3, '#d9534f'); } });
        const lv = clamp((n + (a > 0 ? a : 0)) / 3); box(150, 30, 20, 120, '#fff', 10, INK, 3); box(156, 140 - lv * 96, 8, lv * 96 + 4, '#d9534f', 4); dot(160, 148, 14, '#d9534f', 14, INK, 3); } },
    { label: 'Phát thuốc', btn: '💊 Đưa thuốc', taps: 3, dur: 750, hit: .7, fx: () => floatText('+1 viên', 310, 130, '#8fdcff'),
      draw(n, a) { ward(); patient(n > 1 ? 'happy' : ''); const p = a < 0 ? 0 : ease(clamp(a / .7));
        me(185, 255, { hand: [lerp(20, 58, p), -48] }); if (a >= 0 && a < .75) { const x = lerp(214, 292, p), y = 184 - Math.sin(p * Math.PI) * 30; box(x - 11, y - 6, 22, 12, '#ff7d9c', 6, INK, 2); box(x, y - 6, 11, 12, '#fff', 5, INK, 2); }
        box(150, 110, 46, 58, '#fff8e6', 8, INK, 3); box(156, 100, 34, 12, '#d9534f', 3, INK, 2); for (let i = 0; i < 3 - n; i++) dot(164 + i * 10, 148, 5, '#ff7d9c', 7, INK, 1.5); } },
    { label: 'Ghi bệnh án', btn: '📝 Ghi', taps: 4, dur: 450, hit: .5, fx: n => { if (n === 3) floatText('Khoẻ rồi!', 320, 100, '#bdf5a0'); },
      draw(n, a) { ward(); patient('happy'); const w = a < 0 ? 0 : Math.sin(a * 8 * Math.PI) * 4;
        me(150, 255, { hand: [42 + w, -52], hand2: [30, -44], held: () => line([[0, 0], [8, -16]], '#3d5a98', 4) });
        box(130, 20, 120, 100, '#fff', 8, INK, 3); box(165, 12, 50, 16, '#8b90a6', 4, INK, 2); for (let i = 0; i < 4; i++) { const f = i < n ? 1 : i === n && a > 0 ? a : 0; if (f) line([[142, 44 + i * 19], [142 + f * 94, 44 + i * 19]], '#3d5a98', 3); } } }
  ];

  const street = () => { sky('#a8defc', '#eef9ff'); for (let i = 0; i < 6; i++) box(i * 88 - (S.t / 60) % 88, 80 + noise(i) * 50, 62, 130, ['#d7c3f2', '#ffd6c2', '#c9ecd8'][i % 3], 6); box(0, 205, W, 25, '#e9dcc3', 0); box(0, 228, W, 72, '#8a86a0', 0); for (let x = 0; x < W; x += 70) box(x, 265, 36, 6, '#fff', 3); };
  const parcel = (x, y) => { box(x - 17, y - 15, 34, 30, '#e8b86d', 4, INK, 2.5); line([[x, y - 15], [x, y + 15]], '#c5543f', 5); };
  const frontDoor = open => { box(350, 80, 100, 135, '#ffd9c2', 6, INK, 3); poly([[340, 84], [400, 38], [460, 84]], '#e2556b', INK, 3); box(374, 120, 52, 95, '#3a2c44', 4, INK, 3); if (open < 1) box(374, 120, 52 * (1 - open), 95, '#7a4f86', 4, INK, 3); };
  const SHIPPER = [
    { label: 'Chất đơn hàng lên xe', btn: '📦 Bê hàng', taps: 3, dur: 900, hit: .9, fx: n => floatText('Kiện ' + (n + 1) + '/3', 330, 120, '#ffe58a'),
      draw(n, a) { street(); box(10, 100, 90, 115, '#d9a066', 6, INK, 3); text('KHO', 55, 128, 20); vehicle(350, 250, 'motorbike', 1, 0);
        for (let i = 0; i < n; i++) parcel(318, 195 - i * 30); for (let i = 0; i < 2 - n; i++) parcel(62, 230 - i * 30);
        const p = a < 0 ? 0 : ease(a), x = lerp(105, 260, p), h = [24, -44]; me(x, 262, { walk: a > 0 && a < .75 ? S.t : 0, hand: h, hand2: [14, -44] });
        if (a < .75 && n < 3) parcel(...at(x, 262, [30, -48])); else if (a >= .75) { const q = (a - .75) / .25; parcel(lerp(303, 318, q), lerp(192, 195 - n * 30, q) - Math.sin(q * Math.PI) * 25); } } },
    { label: 'Giao tận tay khách', btn: '🔔 Gõ cửa / Đưa hàng', taps: 3, dur: 700, hit: .6, fx: n => floatText(['Cốc cốc!', 'Chào anh chị!', 'Cảm ơn nhé!'][n], 350, 70, '#ffe58a'),
      draw(n, a) { street(); frontDoor(n >= 1 ? 1 : a < 0 ? 0 : a); vehicle(70, 255, 'motorbike', 1, 0);
        if (n >= 1) person(398, 215, { s: 1.3, face: -1, t: S.t, top: '#b58cff', hairStyle: 2, mood: n > 2 ? 'happy' : '', hand: n > 2 ? [22, -44] : undefined });
        const p = a < 0 ? 0 : Math.sin(a * Math.PI), h = n === 0 ? [28 + p * 16, -60] : [24 + p * 26, -44]; me(290, 258, { hand: h });
        if (n < 2) parcel(n === 0 ? 270 : 335 + p * 12, n === 0 ? 240 : 194); else if (n === 2) parcel(lerp(335, 372, a < 0 ? 0 : ease(a)), 194); else parcel(372, 194); } }
  ];
  const DRIVER = [
    { label: 'Đón khách lên xe', btn: '🚕 Bấm còi / Mở cửa', taps: 3, dur: 850, hit: .5, fx: n => floatText(['Bíp bíp!', 'Mời lên xe', 'Đi thôi!'][n], 190, 90, '#ffe58a'),
      draw(n, a) { street(); const shake = a >= 0 ? Math.sin(a * 30) * 1.5 : 0; g.save(); g.translate(190, 262 + shake); g.scale(1.5, 1.5); vehicle(0, 0, 'car', 1, 0, { kind: 'driver', t: S.t }); g.restore();
        if (n < 3) { const x = n === 0 ? 420 : n === 1 ? lerp(420, 330, a < 0 ? 0 : ease(a)) : 330 - (a < 0 ? 0 : ease(a)) * 80; if (n === 1 && a < 0) person(330, 258, { s: 1.3, face: -1, t: S.t, top: '#e2556b', hairStyle: 1 }); else person(x, 258, { s: 1.3, face: -1, t: S.t, walk: a > 0 ? S.t : 0, top: '#e2556b', hairStyle: 1, hand: n === 0 ? [18, -92 + Math.sin(S.t / 150) * 6] : undefined }); } } },
    { label: 'Trả khách đúng nơi', btn: '🛑 Dừng xe / Chào', taps: 3, dur: 850, hit: .5, fx: n => floatText(['Đến nơi rồi!', 'Gửi tiền ạ', 'Tạm biệt!'][n], 320, 100, '#bdf5a0'),
      draw(n, a) { street(); const x = n === 0 && a >= 0 ? lerp(20, 170, ease(a)) : n === 0 ? 20 : 170; g.save(); g.translate(x, 262); g.scale(1.5, 1.5); vehicle(0, 0, 'car', 1, n === 0 && a > 0 ? S.t / 60 : 0, { kind: 'driver', t: S.t }); g.restore();
        if (n >= 1) { const px = n === 1 ? lerp(250, 340, a < 0 ? 0 : ease(a)) : n === 2 ? 340 + (a < 0 ? 0 : a) * 50 : 390; person(px, 258, { s: 1.3, t: S.t, walk: a > 0 ? S.t : 0, top: '#e2556b', hairStyle: 1, mood: 'happy', hand: n === 2 ? [14, -90 + Math.sin(S.t / 90) * 7] : undefined }); } } }
  ];
  const OTHER = [{ label: 'Hoàn thành công việc', btn: '🔨 Làm việc', taps: 4, dur: 500, hit: .6, fx: () => burst(268, 195, '#ffd23f', 8),
    draw(n, a) { sky('#dbeafe', '#fef3c7'); box(0, 230, W, 70, '#b8a58c', 0); box(220, 196, 120, 34, '#8d5a3b', 5, INK, 3); for (let i = 0; i < 4; i++) box(238 + i * 24, 184 + (i < n ? 8 : 0), 8, 14, '#8b90a6', 2, INK, 1.5);
      const p = a < 0 ? .4 : a < .5 ? lerp(.4, 1, a * 2) : lerp(1, 0, clamp((a - .5) * 8)); me(170, 258, { hand: [34, lerp(-40, -66, p)], held: () => { g.rotate(lerp(1.9, -.3, p)); line([[0, 6], [0, -26]], '#8d5a3b', 5); box(-11, -36, 24, 13, '#62748c', 3, INK, 2); } }); } }];

  const ROUNDS = { farmer: FARM, chef: CHEF, doctor: DOCTOR, shipper: SHIPPER, driver: DRIVER, other: OTHER };

  // ----- Câu cá: ném cần → chờ → cá rỉa (bọt bong bóng) → cá cắn → giật → kéo lên -----
  const fishing = {
    setup() { this.to('idle'); },
    to(p) { S.phase = p; S.pt = 0; if (p === 'wait') S.wait = 1500 + Math.random() * 2200;
      const btn = { idle: '🎣 Thả cần', cast: 'Đang ném…', wait: '⏳ Chờ cá…', nibble: '🫧 Cá đang rỉa…', bite: '❗ GIẬT CẦN!', reel: '🌀 Kéo cá lên!', miss: '…', land: 'Được rồi!' }[p];
      S.btn.textContent = btn; S.btn.className = 'main' + (p === 'bite' ? ' alert' : ''); },
    press() {
      const p = S.phase;
      if (p === 'idle') { S.useCheck(() => this.to('cast')); }
      else if (p === 'wait' || p === 'nibble') { floatText('Sớm quá!', 340, 160, '#ffb3c0'); this.to('miss'); }
      else if (p === 'bite') { burst(340, 222, '#d8f4ff', 16); this.pull = 0; this.to('reel'); }
      else if (p === 'reel') { this.pull++; this.tug = 220; burst(S.bx || 340, 225, '#d8f4ff', 7, 110, 3); if (this.pull >= 4) this.to('land'); }
    },
    update() {
      const p = S.phase, t = S.pt;
      if (p === 'cast' && t > 850) { burst(340, 222, '#d8f4ff', 12, 120); this.to('wait'); }
      else if (p === 'wait' && t > S.wait) this.to('nibble');
      else if (p === 'nibble' && t > 1700) { floatText('❗', 340, 180, '#ff4d6d'); this.to('bite'); }
      else if (p === 'bite' && t > 1500) { floatText('Cá chạy mất!', 340, 170, '#ffb3c0'); this.to('miss'); }
      else if (p === 'miss' && t > 1100) this.to('idle');
      else if (p === 'land' && t > 900 && !S.busy) this.caught();
    },
    async caught() { S.busy = true; floatText('+1 con cá', 100, 150, '#ffe58a'); if (await S.commitRound()) this.to('idle'); },
    draw() {
      const p = S.phase, t = S.pt;
      sky('#9fd8ff', '#ffe9c2'); dot(400, 55, 28, '#ffd76a'); cloud(30 + (S.t / 80) % 460, 40); dot(130, 196, 210, '#79bd62', 55); dot(420, 200, 150, '#5fae5c', 40);
      box(0, 200, W, 100, '#38a5da', 0); box(0, 250, W, 50, '#2b8fc4', 0);
      for (let i = 0; i < 9; i++) { const x = (i * 67 + S.t / 35) % W; curve(x - 14, 232 + i % 3 * 22, x, 226 + i % 3 * 22, x + 14, 232 + i % 3 * 22, '#ffffff77', 3); }
      box(0, 218, 170, 20, '#c48a58', 4, INK, 3); for (const x of [30, 90, 150]) box(x - 7, 236, 14, 60, '#8a5a3b', 3, INK, 2);
      // góc cần câu theo từng pha
      let ang = -.55;
      if (p === 'cast') ang = t < 350 ? lerp(-.55, -2.2, ease(t / 350)) : lerp(-2.2, -.15, ease(clamp((t - 350) / 220)));
      if (p === 'bite') ang = -.4 + Math.sin(S.t / 40) * .05;
      if (p === 'reel') ang = -1.15 - (this.tug > 0 ? .25 : 0) + Math.sin(S.t / 60) * .06;
      if (p === 'land') ang = lerp(-1.2, -1.9, ease(clamp(t / 500)));
      const hand = [30, -46], [hx, hy] = at(100, 222, hand), len = 130, bend = p === 'reel' ? 30 : p === 'bite' ? 18 : 0;
      const tx = hx + Math.cos(ang) * len, ty = hy + Math.sin(ang) * len + bend;
      me(100, 222, { hand, hand2: [20, -38], mood: p === 'bite' || p === 'reel' ? 'wow' : p === 'land' ? 'happy' : '' });
      curve(hx - Math.cos(ang) * 14, hy - Math.sin(ang) * 14, hx + Math.cos(ang) * len * .6, hy + Math.sin(ang) * len * .6 - bend * .2, tx, ty, '#8d5a3b', 5); dot(hx, hy, 6, '#c9ced9', 6, INK, 2);
      // phao
      let bx = 340, by = 224 + Math.sin(S.t / 380) * 2.5;
      if (p === 'idle') { bx = tx + Math.sin(S.t / 500) * 5; by = ty + 38; }
      if (p === 'cast') { const q = clamp((t - 440) / 410); bx = q ? lerp(tx, 340, q) : tx - 8; by = q ? lerp(ty, 224, q) - Math.sin(q * Math.PI) * 70 : ty + 20; }
      if (p === 'nibble') by += Math.max(0, Math.sin(t / 110)) * 9;
      if (p === 'bite') by += 16 + Math.sin(S.t / 45) * 4;
      if (p === 'reel') { bx = 340 - (this.pull || 0) * 28 + Math.sin(S.t / 90) * 9; by = 232 + Math.sin(S.t / 55) * 6; this.tug -= 16; }
      if (p === 'land') { const q = ease(clamp(t / 800)); bx = lerp(228, 120, q); by = lerp(230, 130, q) - Math.sin(q * Math.PI) * 80; }
      S.bx = bx;
      curve(tx, ty, (tx + bx) / 2, (ty + by) / 2 + (p === 'reel' || p === 'bite' ? 0 : 22), bx, by - 6, '#ffffff', 1.5);
      // bóng cá và bong bóng
      if (p === 'wait' || p === 'nibble') { const q = p === 'wait' ? clamp(t / S.wait) : 1; g.globalAlpha = .45; fishShape(lerp(470, p === 'nibble' ? 322 - Math.sin(t / 110) * 8 : 292, q), 262, 19, '#173d5c'); g.globalAlpha = 1; }
      if (p === 'nibble' || p === 'bite' || p === 'reel') for (let i = 0; i < 9; i++) { const q = (S.t / 650 + i / 9) % 1; dot(bx - 26 + (i * 37) % 52, 262 - q * 40, 2 + q * 5, '#ffffff22', 2 + q * 5, '#e6fbff', 1.5); }
      if (p === 'bite' || p === 'reel') { for (let i = 1; i <= 2; i++) { const r = ((S.t / 500 + i / 2) % 1) * 46; g.beginPath(); g.ellipse(bx, 228, r, r * .28, 0, 0, TAU); g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; g.stroke(); } }
      if (p === 'land') { g.save(); g.translate(bx, by + 16); g.rotate(Math.sin(S.t / 60) * .5 - 1.3); fishShape(0, 0, 22, '#ffb03a'); g.restore(); }
      else { dot(bx, by, 8, '#ff4d6d', 8, INK, 2); box(bx - 7, by, 14, 5, '#fff', 3); }
      if (p === 'bite') { text('!', bx, by - 34 - Math.abs(Math.sin(S.t / 90)) * 8, 46, '#ff4d6d', '#fff'); }
      if (p === 'reel') { box(150, 20, 180, 16, '#fff', 8, INK, 2); box(153, 23, 174 * (this.pull / 4), 10, '#ffd23f', 5); text('Bấm liên tục để kéo!', 240, 56, 17, '#fff', INK); }
      box(20, 188, 34, 30, '#8b90a6', 6, INK, 2.5); for (let i = 0; i < S.step; i++) fishShape(34 + i * 6, 186 - i * 5, 9, '#ffb03a');
    }
  };

  // ----- Văn phòng: đi vào công ty → ngồi máy → gõ hồ sơ -----
  const officeScene = (sit, a, typed, codeText) => {
    sky('#dfe8ff', '#eef3ff'); for (let i = 0; i < 3; i++) { box(30 + i * 150, 26, 116, 90, '#a9dcff', 6, INK, 3); line([[88 + i * 150, 26], [88 + i * 150, 116]], INK, 3); for (let k = 0; k < 3; k++) box(42 + i * 150 + k * 34, 78 + noise(i * 3 + k) * 20, 24, 36 - noise(i * 3 + k) * 20, '#7f9fc9', 2); }
    box(0, 228, W, 72, '#b7a58f', 0); for (let x = 0; x < W; x += 60) line([[x, 228], [x - 30, 300]], '#a59379', 2);
    dot(36, 190, 26, '#3f9d57', 34, INK, 3); box(22, 205, 30, 34, '#c96a4a', 5, INK, 3);
  };
  const desk = (on, typed, codeText, a) => {
    box(246, 172, 200, 16, '#d9a066', 5, INK, 3); for (const x of [262, 430]) box(x - 6, 188, 12, 62, '#8a5a3b', 3, INK, 2);
    poly([[286, 170], [334, 170], [330, 164], [290, 164]], '#8b90a6', INK, 2); // bàn phím laptop
    poly([[334, 170], [350, 96], [442, 96], [430, 170]], '#4a4f66', INK, 3); poly([[343, 162], [356, 104], [433, 104], [423, 162]], on ? '#10233a' : '#23232c');
    if (on) { for (let i = 0; i < 4; i++) line([[362 - i * 2, 116 + i * 10], [362 - i * 2 + 20 + noise(i + Math.floor(S.t / 500)) * 40, 116 + i * 10]], '#4de3a1', 2); text(typed || (S.t % 800 < 400 ? '_' : ' '), 390, 158, 13, '#fff'); }
    if (codeText) { box(160, 8, 180, 38, '#1d2340', 9, INK, 3); text(codeText, 250, 36, 26, '#7dffb0'); }
    box(424, 156, 16, 18, '#fff', 3, INK, 2); curve(430, 152, 424, 142, 432, 134, '#ffffffcc', 2);
  };
  const office = {
    setup() { S.phase = 'walk'; S.pt = 0; S.code = code(); S.stroke = -999; S.btn.textContent = '🚶 Đang đi vào bàn làm việc…'; S.input.hidden = true; },
    update() {
      if (S.phase === 'walk' && S.pt > 1500) { S.phase = 'boot'; S.pt = 0; S.btn.textContent = '💻 Đang khởi động máy…'; }
      else if (S.phase === 'boot' && S.pt > 900) this.ready();
      else if (S.phase === 'save' && S.pt > 1100 && !S.busy) this.saved();
    },
    ready() { S.phase = 'type'; S.pt = 0; S.code = code(); S.input.hidden = false; S.input.value = ''; S.btn.textContent = `💾 Lưu hồ sơ ${S.step + 1}/${S.need}`; if (matchMedia('(pointer:fine)').matches) S.input.focus(); },
    press() {
      if (S.phase !== 'type') return;
      if (S.input.value.trim().toUpperCase() !== S.code) { floatText('Sai mã, gõ lại', 260, 90, '#ffb3c0'); return; }
      S.useCheck(() => { S.phase = 'save'; S.pt = 0; S.input.hidden = true; S.btn.textContent = 'Đang lưu…'; });
    },
    key() { S.stroke = S.t; burst(300, 162, '#ffe58a', 2, 60, 2.5); },
    async saved() { S.busy = true; if (await S.commitRound()) this.ready(); },
    draw() {
      officeScene(); const walking = S.phase === 'walk', p = walking ? clamp(S.pt / 1500) : 1;
      const typing = S.phase === 'type' && S.t - S.stroke < 180, k = typing ? Math.sin(S.t / 28) * 4 : 0;
      if (!walking) { box(204, 196, 58, 12, '#4a4f66', 5, INK, 2); box(200, 140, 12, 66, '#4a4f66', 5, INK, 2); line([[232, 208], [232, 246]], '#33384c', 7); }
      if (walking) { desk(false); me(lerp(70, 232, p), 262, { walk: S.t }); }
      else { me(232, 244, { sit: 1, hand: [44 + k, -54 - Math.abs(k)], hand2: [38 - k, -52], mood: S.phase === 'save' ? 'happy' : '' }); desk(S.phase !== 'boot' || S.pt > 450, S.input.value.toUpperCase().slice(0, 9), S.phase === 'type' ? S.code : '', 0); }
      if (S.phase === 'save') { const q = clamp(S.pt / 1100); box(180, 110, 130, 14, '#fff', 7, INK, 2); box(183, 113, 124 * q, 8, '#4de3a1', 4); const x = lerp(390, 70, q), y = 90 - Math.sin(q * Math.PI) * 50; box(x - 14, y - 18, 28, 36, '#fff', 4, INK, 2); for (let i = 0; i < 3; i++) line([[x - 8, y - 8 + i * 9], [x + 8, y - 8 + i * 9]], '#8b90a6', 2); }
    }
  };

  // ----- Kiểu "bấm để làm động tác" dùng cho các nghề còn lại -----
  const action = {
    setup() { this.load(); },
    load() { const list = ROUNDS[S.kind] || OTHER; S.round = list[Math.min(S.step, list.length - 1)]; S.n = 0; S.anim = -1; S.hitDone = false; S.queue = false; this.label(); },
    label() { S.btn.textContent = `${S.round.btn} (${S.n}/${S.round.taps})`; S.title.textContent = `Công đoạn ${S.step + 1}/${S.need}: ${S.round.label}`; },
    press() { if (S.busy) return; if (S.anim >= 0) return; const start = () => { S.anim = 0; S.hitDone = false; }; if (S.n === 0) S.useCheck(start); else start(); },
    update(dt) {
      if (S.anim < 0) return; S.anim += dt; const r = S.round;
      if (!S.hitDone && S.anim >= r.dur * r.hit) { S.hitDone = true; r.fx?.(S.n); }
      if (S.anim >= r.dur) { S.anim = -1; S.n++; this.label(); if (S.n >= r.taps) this.finish(); }
    },
    async finish() {
      S.busy = true; S.btn.textContent = '✅ Xong công đoạn'; const s = S;
      await new Promise(r => setTimeout(r, 600)); if (s !== S) return;
      if (await S.commitRound()) this.load();
    },
    draw() { S.round.draw(S.n, swing()); for (let i = 0; i < S.round.taps; i++) dot(W / 2 - (S.round.taps - 1) * 11 + i * 22, H - 14, 7, i < S.n ? '#ffd23f' : '#ffffffcc', 7, INK, 2); }
  };

  function frame(now) {
    if (!S) return;
    const dt = Math.min(50, now - (S.last || now)); S.last = now; S.t += dt; S.pt += dt;
    if (!S.canvas.isConnected) return close();
    S.logic.update?.(dt); if (!S) return;
    useCtx(S.ctx); S.ctx.setTransform(2, 0, 0, 2, 0, 0); S.logic.draw(); particles(dt / 1000);
    raf = requestAnimationFrame(frame);
  }
  function close() { cancelAnimationFrame(raf); S = null; }
  function open(el, o) {
    close();
    el.innerHTML = `<h3 class="wtitle"></h3><canvas class="stage" width="${W * 2}" height="${H * 2}"></canvas><div class="toolbar"></div><input class="typing" hidden autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Gõ mã trên màn hình"><button class="main"></button>`;
    const logic = o.kind === 'fisher' ? fishing : o.kind === 'office' ? office : action;
    S = { ...o, logic, t: 0, pt: 0, parts: [], busy: false, canvas: el.querySelector('canvas'), btn: el.querySelector('.main'), input: el.querySelector('input'), title: el.querySelector('.wtitle'), bar: el.querySelector('.toolbar') };
    S.ctx = S.canvas.getContext('2d');
    const s = S;
    const showTool = () => { s.bar.innerHTML = o.toolHtml(); };
    showTool();
    s.title.textContent = o.kind === 'fisher' ? `Câu cá ${s.step}/${s.need}` : o.kind === 'office' ? 'Bàn làm việc' : '';
    // trước khi bắt đầu động tác: phải còn đồ nghề
    s.useCheck = fn => { if (o.hasTool()) fn(); else { o.noTool(); } };
    s.commitRound = async () => {
      const r = await o.commit(); if (S !== s) return false;
      s.busy = false;
      if (!r) { logic.setup.call(logic); return false; } // lỗi mạng/server: làm lại công đoạn này
      s.step = r.step; showTool();
      if (o.kind === 'fisher') s.title.textContent = `Câu cá ${s.step}/${s.need}`;
      if (r.pay !== undefined) { o.done(r); return false; }
      if (o.moveOn) { o.moveOn(r); return false; }
      return true;
    };
    s.btn.onclick = () => logic.press.call(logic);
    s.canvas.onpointerdown = () => { if (o.kind !== 'office') logic.press.call(logic); };
    s.input.oninput = () => logic.key?.();
    s.input.onkeydown = e => { if (e.key === 'Enter') logic.press.call(logic); };
    logic.setup.call(logic);
    raf = requestAnimationFrame(frame);
  }
  return { open, close, press: () => S && S.logic.press.call(S.logic) };
})();
