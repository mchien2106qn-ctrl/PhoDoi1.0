const http = require('http'), fs = require('fs'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(process.env.DB || __dirname + '/game.db');
const now = () => Math.floor(Date.now() / 1000);
const rnd = () => crypto.randomBytes(24).toString('hex');
const q = (s, ...a) => db.prepare(s).all(...a);
const one = (s, ...a) => db.prepare(s).get(...a);
const run = (s, ...a) => db.prepare(s).run(...a);
const QUIZ = require('./quiz.js');
const exams = new Map(), lastGather = new Map();
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BANKS = ['CBANK', 'NBANK', 'MEOWBANK', 'CAMBANK', 'CYNBANK'];
function tx(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
}
const fail = m => { throw Object.assign(new Error(m), { user: true }); };

db.exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY, name TEXT UNIQUE, salary INT CHECK(salary>=0), cycle INT CHECK(cycle>=10));
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT UNIQUE, username TEXT UNIQUE, pass TEXT, role TEXT DEFAULT 'player', name TEXT,
 vnd INT DEFAULT 0 CHECK(vnd BETWEEN 0 AND 9000000000000000), usd INT DEFAULT 0 CHECK(usd BETWEEN 0 AND 9000000000000000),
 gifted INT DEFAULT 0, fb_at INT, job INT REFERENCES jobs(id) ON DELETE SET NULL, paid_at INT, moto INT DEFAULT 0, car INT DEFAULT 0);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, uid INT REFERENCES users(id) ON DELETE CASCADE, exp INT);
CREATE TABLE IF NOT EXISTS captchas(token TEXT PRIMARY KEY, ans INT, exp INT);
CREATE TABLE IF NOT EXISTS accounts(number TEXT PRIMARY KEY, bank TEXT, uid INT REFERENCES users(id) ON DELETE CASCADE);
CREATE TABLE IF NOT EXISTS idem(uid INT, key TEXT, at INT, PRIMARY KEY(uid,key));
CREATE TABLE IF NOT EXISTS stocks(code TEXT PRIMARY KEY, price INT CHECK(price>0), floor INT CHECK(floor>0));
CREATE TABLE IF NOT EXISTS holdings(uid INT REFERENCES users(id) ON DELETE CASCADE, code TEXT, qty INT CHECK(qty>=0), PRIMARY KEY(uid,code));
CREATE TABLE IF NOT EXISTS listings(id INTEGER PRIMARY KEY, seller INT REFERENCES users(id) ON DELETE CASCADE, owner INT REFERENCES users(id) ON DELETE SET NULL,
 type TEXT, url TEXT, price INT CHECK(price>0), expires INT, status TEXT DEFAULT 'active');
CREATE TABLE IF NOT EXISTS vehicles(id INTEGER PRIMARY KEY, kind TEXT, name TEXT, price INT CHECK(price>0), active INT DEFAULT 1);
CREATE TABLE IF NOT EXISTS owned(uid INT REFERENCES users(id) ON DELETE CASCADE, vid INT REFERENCES vehicles(id), PRIMARY KEY(uid,vid));
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT);`);

db.exec('CREATE TABLE IF NOT EXISTS tasks(uid INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, job INT, at INT)');
if (!q('PRAGMA table_info(listings)').some(c => c.name === 'title')) db.exec("ALTER TABLE listings ADD title TEXT DEFAULT 'Sản phẩm'");
const hash = (p, salt = rnd()) => salt + ':' + crypto.scryptSync(p, salt, 32).toString('hex');
const verify = (p, h) => crypto.timingSafeEqual(Buffer.from(hash(p, h.split(':')[0])), Buffer.from(h));
for (const [k, v] of Object.entries({ fee_moto: 100000, fee_car: 1000000, fee_short: 5000000, fanpage: 'https://facebook.com/' }))
  run('INSERT OR IGNORE INTO settings VALUES(?,?)', k, String(v));
if (!one('SELECT 1 x FROM stocks')) {
  'CBC NBC MWC CMC CYNC WTFC BDC DOGC CVLC VGRC'.split(' ').forEach((c, i) => run('INSERT INTO stocks VALUES(?,?,?)', c, 10000 + i * 3000, 1000));
  for (const j of [['Tài xế', 300000], ['Shipper', 200000], ['Nhân viên văn phòng', 250000]]) run('INSERT INTO jobs(name,salary,cycle) VALUES(?,?,300)', ...j);
  for (const v of [['bicycle', 'Xe đạp phố', 500000], ['motorbike', 'Xe máy Cub', 15000000], ['car', 'Ô tô mini', 300000000]]) run('INSERT INTO vehicles(kind,name,price) VALUES(?,?,?)', ...v);
}
if (one('PRAGMA user_version').user_version < 2) {
  for (const j of [['Đầu bếp', 280000], ['Nông dân', 220000], ['Ngư dân', 230000], ['Bác sĩ', 400000]]) run('INSERT OR IGNORE INTO jobs(name,salary,cycle) VALUES(?,?,300)', ...j);
  db.exec('PRAGMA user_version=2');
}
// ---- Phiên bản 3: nghề có "kind", đồ nghề có độ bền, túi đồ, ảnh tải từ máy ----
const has = (t, c) => q(`PRAGMA table_info(${t})`).some(x => x.name === c);
const addCol = (t, c, def) => { if (!has(t, c)) db.exec(`ALTER TABLE ${t} ADD ${c} ${def}`); };
addCol('jobs', 'kind', "TEXT DEFAULT 'other'");
addCol('tasks', 'step', 'INT DEFAULT 0');
addCol('tasks', 'last', 'INT DEFAULT 0');
addCol('listings', 'descr', "TEXT DEFAULT ''");
db.exec(`CREATE TABLE IF NOT EXISTS images(id INTEGER PRIMARY KEY AUTOINCREMENT, mime TEXT, data BLOB, at INT);
CREATE TABLE IF NOT EXISTS products(id INTEGER PRIMARY KEY, seller INT REFERENCES users(id) ON DELETE CASCADE, name TEXT, descr TEXT, img INT,
 kind TEXT DEFAULT '', dur INT CHECK(dur>0), max INT CHECK(max>0), price INT CHECK(price>0), status TEXT DEFAULT 'active');
CREATE TABLE IF NOT EXISTS inventory(id INTEGER PRIMARY KEY, uid INT REFERENCES users(id) ON DELETE CASCADE, name TEXT, descr TEXT, img INT,
 kind TEXT DEFAULT '', dur INT CHECK(dur>=0), max INT CHECK(max>0));`);
const KINDS = ['driver', 'shipper', 'office', 'fisher', 'farmer', 'chef', 'doctor', 'other'];
const ROUNDS = { driver: 2, shipper: 2, office: 3, fisher: 3, farmer: 4, chef: 4, doctor: 4, other: 3 };
if (one('PRAGMA user_version').user_version < 3) tx(() => {
  for (const [name, kind] of [['Tài xế', 'driver'], ['Shipper', 'shipper'], ['Nhân viên văn phòng', 'office'], ['Ngư dân', 'fisher'], ['Nông dân', 'farmer'], ['Đầu bếp', 'chef'], ['Bác sĩ', 'doctor']])
    run('UPDATE jobs SET kind=? WHERE name=?', kind, name);
  for (const [kind, name, descr, max, price] of [
    ['fisher', 'Cần câu tre', 'Cần câu cho ngư dân. Mỗi con cá kéo lên mòn 1 độ bền.', 15, 120000],
    ['office', 'Máy tính xách tay', 'Bắt buộc để làm việc ở công ty. Mỗi hồ sơ mòn 1 độ bền.', 30, 600000],
    ['farmer', 'Bộ cuốc và bình tưới', 'Dụng cụ làm ruộng. Mỗi công đoạn mòn 1 độ bền.', 20, 150000],
    ['chef', 'Bộ dao bếp', 'Dụng cụ cho đầu bếp. Mỗi công đoạn mòn 1 độ bền.', 24, 200000],
    ['doctor', 'Ống nghe y tế', 'Dụng cụ khám bệnh. Mỗi công đoạn mòn 1 độ bền.', 30, 350000],
    ['shipper', 'Thùng giao hàng', 'Đựng đơn hàng. Mỗi chặng mòn 1 độ bền.', 20, 130000],
    ['driver', 'Bộ đồ nghề tài xế', 'Đồ nghề cho chuyến xe. Mỗi chặng mòn 1 độ bền.', 20, 180000],
    ['other', 'Hộp dụng cụ đa năng', 'Dùng cho các nghề khác.', 20, 150000]])
    run('INSERT INTO products(name,descr,kind,dur,max,price) VALUES(?,?,?,?,?,?)', name, descr, kind, max, max, price);
  db.exec('PRAGMA user_version=3');
});

// Phiên bản 4: bỏ USD, quy đổi số dư cũ sang VND để không ai mất tiền
if (one('PRAGMA user_version').user_version < 4) tx(() => {
  const rate = Number(one("SELECT value FROM settings WHERE key='rate'")?.value) || 25000;
  run('UPDATE users SET vnd=MIN(9000000000000000, vnd + usd*?/100), usd=0 WHERE usd>0', rate);
  run("DELETE FROM settings WHERE key='rate'");
  db.exec('PRAGMA user_version=4');
});

// Phiên bản 5: trả tiền theo nhiệm vụ, level, uy tín, sổ nợ
if (one('PRAGMA user_version').user_version < 5) tx(() => {
  addCol('users', 'rep', 'INT DEFAULT 100'); addCol('users', 'done', 'INT DEFAULT 0'); addCol('users', 'notice', "TEXT DEFAULT ''");
  addCol('jobs', 'limit_s', 'INT DEFAULT 180'); addCol('jobs', 'penalty', 'INT DEFAULT 5'); addCol('tasks', 'special', 'INT DEFAULT 0');
  db.exec('CREATE TABLE IF NOT EXISTS debts(id INTEGER PRIMARY KEY, uid INT REFERENCES users(id) ON DELETE CASCADE, amount INT CHECK(amount>=0), reason TEXT, at INT)');
  db.exec('UPDATE jobs SET salary=salary/5');
  for (const [k, v] of [['driver', 60000], ['shipper', 40000]]) run('UPDATE jobs SET salary=? WHERE kind=?', v, k);
  run("INSERT OR IGNORE INTO settings VALUES('special_rep','10')");
  db.exec('PRAGMA user_version=5');
});
const NEED = [[3, 1], [5, 2], [10, 4], [15, 6], [20, 8], [30, 10], [50, 20], [70, 22], [100, 30], [300, 50], [500, 60]];
const levelOf = done => { let level = 1; while (level < 500) { const need = NEED.find(([to]) => level < to)[1]; if (done < need) return { level, have: done, need }; done -= need; level++; } return { level, have: 0, need: 0 }; };
const addRep = (uid, d) => run('UPDATE users SET rep=MAX(0,MIN(100,rep+?)) WHERE id=?', d, uid);

// Phiên bản 6: thể lực, bệnh viện, thức ăn
if (one('PRAGMA user_version').user_version < 6) tx(() => {
  addCol('users', 'stamina', 'INT DEFAULT 50'); addCol('users', 'stam_s', 'INT DEFAULT 0'); addCol('users', 'seen', 'INT DEFAULT 0'); addCol('users', 'hosp_until', 'INT DEFAULT 0');
  db.exec(`CREATE TABLE IF NOT EXISTS food(uid INT REFERENCES users(id) ON DELETE CASCADE, kind TEXT, cooked INT, qty INT CHECK(qty>=0), PRIMARY KEY(uid,kind,cooked));
  CREATE TABLE IF NOT EXISTS foodmarket(id INTEGER PRIMARY KEY, seller INT REFERENCES users(id) ON DELETE CASCADE, kind TEXT, cooked INT, qty INT CHECK(qty>=0), price INT CHECK(price>0));`);
  for (const [k, v] of [['price_fish', 20000], ['price_meat', 30000], ['cook_fee', 100], ['hospital_fee', 500000]]) run('INSERT OR IGNORE INTO settings VALUES(?,?)', k, String(v));
  db.exec('PRAGMA user_version=6');
});
const FISH = [
  ['Thường', 80, 'Rô Phi,Trắm Cỏ,Chép,Mè,Trôi,Rô Đồng,Diếc,Trê,Lóc,Sặc,Nục,Cơm,Trích,Bạc Má,Đối'],
  ['Hiếm', 15, 'Chình,Lăng,Tầm,Hồi,Thu,Chim Trắng,Mú,Chẽm,Bớp,Hồng'],
  ['Siêu Hiếm', 5, 'Ngừ Đại Dương,Kiếm,Hô,Tra Dầu,Anh Vũ']].map(([tier, rate, s]) => ({ tier, rate, names: s.split(',').map(n => 'Cá ' + n) }));
const DISH = { 'Cơm Trắng': [4, 10000], 'Cơm Tấm': [8, 25000], 'Cơm Gà': [10, 35000], 'Cơm Sườn': [10, 35000], 'Cháo': [5, 15000], 'Bánh Mì': [6, 20000], 'Xôi': [6, 15000], 'Rau': [2, 5000], 'Cà Rốt': [2, 5000] };
const FOOD = [...Object.keys(DISH), 'fish', 'meat', ...FISH.flatMap(f => f.names)];
function catchFish(u) {
  if (crypto.randomInt(100) >= +set('fish_chance')) return 'Đứt dây mất rồi';
  const w = ['rate_common', 'rate_rare', 'rate_super'].map(k => +set(k));
  let r = crypto.randomInt(Math.max(1, w[0] + w[1] + w[2]));
  const f = FISH.find((x, i) => (r -= w[i]) < 0) || FISH[0], name = f.names[crypto.randomInt(f.names.length)];
  addFood(u.id, name, 0, 1);
  if (f.tier === 'Siêu Hiếm') run('INSERT INTO chat(uid,name,admin,text) VALUES(?,?,2,?)', u.id, u.name, `Ngư Dân [${u.name}] Đã Câu Trúng [${name}] [${f.tier}]`);
  return `Câu được ${name} (${f.tier})`;
}
const addFood = (uid, kind, cooked, n) => run('INSERT INTO food VALUES(?,?,?,?) ON CONFLICT(uid,kind,cooked) DO UPDATE SET qty=qty+excluded.qty', uid, kind, cooked, n);
const takeFood = (uid, kind, cooked, n) => { if (!run('UPDATE food SET qty=qty-? WHERE uid=? AND kind=? AND cooked=? AND qty>=?', n, uid, kind, cooked, n).changes) fail('Không đủ thức ăn'); };
// Thể lực chỉ hao khi đang online (mỗi 10 phút 1 điểm)
function expire(u) {
  const t = one('SELECT t.special,t.at,j.limit_s,j.penalty FROM tasks t JOIN jobs j ON j.id=t.job WHERE t.uid=?', u.id);
  if (!t || t.special || now() - t.at < t.limit_s) return u;
  run('DELETE FROM tasks WHERE uid=?', u.id); addRep(u.id, -t.penalty);
  run('UPDATE users SET notice=? WHERE id=?', `Hết thời gian nhiệm vụ, -${t.penalty} uy tín`, u.id);
  return one('SELECT * FROM users WHERE id=?', u.id);
}
function tick(u) {
  u = expire(u);
  if (!u.name) return u;
  const t = now(), passed = u.seen ? Math.min(10, t - u.seen) : 0;
  run('UPDATE users SET seen=? WHERE id=?', t, u.id);
  if (u.hosp_until) {
    if (t >= u.hosp_until) {
      const fee = +set('hospital_fee'), take = Math.min(u.vnd, fee);
      money(u.id, -take);
      if (fee > take) run('INSERT INTO debts(uid,amount,reason,at) VALUES(?,?,?,?)', u.id, fee - take, 'Phí cứu chữa', t);
      safe.set(u.id, Date.now() + 8000);
      run('UPDATE users SET stamina=50,stam_s=0,hosp_until=0,notice=? WHERE id=?', `Bạn Đã Ngất Xỉu Và Được Điều Trị Tại Bệnh Viện, Phí Điều Trị ${fee.toLocaleString('vi-VN')} VND`, u.id);
    }
  } else {
    const s = u.stam_s + passed, left = Math.max(0, u.stamina - Math.floor(s / 600));
    run('UPDATE users SET stamina=?,stam_s=?,hosp_until=? WHERE id=?', left, s % 600, left ? 0 : t + 10, u.id);
  }
  return one('SELECT * FROM users WHERE id=?', u.id);
}

// Phiên bản 7: chat, thông báo, sự kiện
if (one('PRAGMA user_version').user_version < 7) tx(() => {
  addCol('users', 'daily', "TEXT DEFAULT ''");
  db.exec(`CREATE TABLE IF NOT EXISTS chat(id INTEGER PRIMARY KEY AUTOINCREMENT, uid INT, name TEXT, admin INT, text TEXT);
  CREATE TABLE IF NOT EXISTS news(id INTEGER PRIMARY KEY, title TEXT, body TEXT, at INT);
  CREATE TABLE IF NOT EXISTS claims(uid INT REFERENCES users(id) ON DELETE CASCADE, level INT, PRIMARY KEY(uid,level));`);
  db.exec('PRAGMA user_version=7');
});
const today = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // giờ Việt Nam
db.exec(`CREATE TABLE IF NOT EXISTS friends(a INT REFERENCES users(id) ON DELETE CASCADE, b INT REFERENCES users(id) ON DELETE CASCADE, ok INT DEFAULT 0, PRIMARY KEY(a,b));
CREATE TABLE IF NOT EXISTS pms(id INTEGER PRIMARY KEY, fr INT REFERENCES users(id) ON DELETE CASCADE, dest INT REFERENCES users(id) ON DELETE CASCADE, text TEXT, seen INT DEFAULT 0);`);
try { db.exec('ALTER TABLE pms ADD COLUMN at INT DEFAULT 0'); } catch {}
db.exec('CREATE TABLE IF NOT EXISTS lots(id INTEGER PRIMARY KEY, uid INT REFERENCES users(id) ON DELETE CASCADE, code TEXT, qty INT, price INT, at INT)');
const clsOf = name => one('SELECT cls FROM weapons WHERE name=?', name)?.cls;
const rate = new Map();
const online = new Map(), safe = new Map(), clues = new Map();
db.exec('CREATE TABLE IF NOT EXISTS pets(id INTEGER PRIMARY KEY, uid INT REFERENCES users(id) ON DELETE CASCADE, breed TEXT, name TEXT, shown INT DEFAULT 0)');
const CLS = ['dagger', 'sword', 'pistol', 'rifle', 'auto', 'bazooka', 'bow'];
const BREEDS = { 'Chó Cỏ': [200000, '#c98d52'], 'Chó Shiba': [1500000, '#e8913a'], 'Chó Alaska': [3000000, '#8a8f98'], 'Chó Corgi': [2000000, '#e6a85c'], 'Mèo Mướp': [200000, '#8b7355'], 'Mèo Anh Lông Ngắn': [2500000, '#9aa5b1'], 'Mèo Tam Thể': [500000, '#f0b060'], 'Mèo Đen': [400000, '#333333'] };
const pair = (x, y) => one('SELECT * FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', x, y, y, x);
const msgCount = (x, y) => one('SELECT COUNT(*) c FROM pms WHERE (fr=? AND dest=?) OR (fr=? AND dest=?)', x, y, y, x).c;
const bond = n => n > 500 ? 3 : n > 200 ? 2 : n > 50 ? 1 : 0;
const friendOf = (u, id) => { const f = pair(u.id, int(id)); if (!f?.ok) fail('Hai bạn chưa là bạn bè'); return int(id); };
function social(u, b) {
  const friends = q('SELECT f.a,f.ok,u.id,u.name FROM friends f JOIN users u ON u.id=CASE WHEN f.a=? THEN f.b ELSE f.a END WHERE f.a=? OR f.b=?', u.id, u.id, u.id).map(f => {
    const n = msgCount(u.id, f.id), level = f.ok ? bond(n) : 0, p = online.get(f.id), on = !!p && Date.now() - p.t < 5000;
    return { id: f.id, name: f.name, ok: f.ok, incoming: !f.ok && f.a !== u.id, n, level, online: on, pos: level >= 2 && on ? { zone: p.zone, x: Math.round(p.x), y: Math.round(p.y) } : null,
      unread: one('SELECT COUNT(*) c FROM pms WHERE fr=? AND dest=? AND seen=0', f.id, u.id).c };
  });
  const s = String(b.q || '').trim().slice(0, 24);
  const found = s ? q('SELECT id,name FROM users WHERE id<>? AND instr(lower(name),lower(?))>0 LIMIT 10', u.id, s) : [];
  let pm = [];
  if (b.with && pair(u.id, int(b.with))?.ok) { const id = int(b.with); run('UPDATE pms SET seen=1 WHERE fr=? AND dest=?', id, u.id); pm = q('SELECT id,fr=? mine,text,at FROM pms WHERE (fr=? AND dest=?) OR (fr=? AND dest=?) ORDER BY id DESC LIMIT ?', u.id, u.id, id, id, u.id, Math.max(40, Math.min(5000, Number(b.limit) || 40))).reverse(); }
  return { friends, found, pm };
}
const ITEMS = ['skip', 'lv1', 'lv5', 'lv10', 'power', 'speed'];
const hist = {};
function history(code, price) {
  const h = hist[code] ||= Array.from({ length: 160 }).reduce(a => [Math.max(1, Math.round(a[0] * (0.985 + Math.random() * 0.03))), ...a], [price]);
  if (h.at(-1) !== price) h.push(price);
  while (h.length > 160) h.shift();
  return h;
} // vị trí người chơi, chỉ giữ trong bộ nhớ
// ----- Server tự kiểm tra vị trí người chơi gửi lên -----
const lastPos = new Map(), boost = new Map();
const PACE = { walk: 240, bicycle: 360, motorbike: 500, car: 620 };
const SEAT_AT = Array.from({ length: 20 }, (_, i) => [150 + (i % 5) * 310 + (i % 3) * 30, 520 + Math.floor(i / 5) * 140]);
const nearBy = (p, x, y, r = 170) => Math.hypot(p.x - x, p.y - y) <= r;
const ARRIVE = { rural: [200, 320], island: [200, 320], beach: [200, 450] };
const STOP = { rural: [600, 650], beach: [600, 650], island: [420, 1385] };
function place(u, b, x, y, zone) {
  const t = Date.now(), p = lastPos.get(u.id), claim = { x, y, zone, t };
  const ride = b.ride !== 'walk' && one('SELECT 1 x FROM owned o JOIN vehicles v ON v.id=o.vid WHERE o.uid=? AND v.kind=?', u.id, String(b.ride)) ? String(b.ride) : 'walk';
  let ok;
  if (!p || p.free) ok = zone === 'city';
  else if (zone === 'city' && (t - p.t > 10000 || nearBy(claim, 740, 720, 90))) ok = true; // tải lại trang
  else if (zone !== p.zone) ok = p.zone === 'city'
    ? nearBy(p, ...STOP[zone]) && nearBy(claim, ...ARRIVE[zone])
    : zone === 'city' && nearBy(p, 120, p.zone === 'beach' ? 450 : 290) && nearBy(claim, ...STOP[p.zone]);
  else {
    const speed = (zone === 'island' ? PACE.walk * .8 : PACE[ride]) * (boost.get(u.id) > t ? 3 : 1);
    ok = nearBy(claim, p.x, p.y, speed * Math.min(3, (t - p.t) / 1000) * 1.35 + 90);
  }
  if (ok) { lastPos.set(u.id, claim); return { ...claim, ride }; }
  return p && !p.free ? { ...p, ride, fix: true } : { x: 740, y: 720, zone: 'city', ride, fix: !p };
}
function sync(u, b) {
  const t = Date.now(), n = v => Math.max(0, Math.min(1e5, Number(v) || 0));
  const at = place(u, b, n(b.x), n(b.y), ['rural', 'island', 'beach'].includes(b.zone) ? b.zone : 'city');
  if (u.hosp_until) lastPos.set(u.id, { free: true });
  if (u.name) online.set(u.id, { id: u.id, name: u.name, x: at.x, y: at.y, face: b.face < 0 ? -1 : 1, t, zone: at.zone, seat: -1, gun: String(b.gun || '').slice(0, 30), power: u.power_until > now(), speed: !!b.speed });
  const me = online.get(u.id), seat = Number(b.seat);
  if (me && me.zone === 'beach' && Number.isInteger(seat) && seat >= 0 && seat < 20 && nearBy(me, ...SEAT_AT[seat], 130) && ![...online.values()].some(p => p !== me && p.seat === seat && t - p.t <= 5000)) me.seat = seat;
  for (const [id, p] of online) if (t - p.t > 5000) online.delete(id);
  if (me) { me.dance = !!b.dance; const p = one('SELECT breed,name FROM pets WHERE uid=? AND shown=1', u.id); me.pet = p ? { color: BREEDS[p.breed][1], cat: p.breed.startsWith('Mèo'), name: p.name || p.breed } : null; }
  if (me) { me.kind = String(b.kind || '').slice(0, 12); me.ride = ['bicycle', 'motorbike', 'car'].includes(b.ride) ? at.ride : 'walk'; }
  return { fix: at.fix && !u.hosp_until ? { x: at.x, y: at.y, zone: at.zone } : null, now: Date.now(), seat: online.get(u.id)?.seat ?? -1, animals: me?.zone === 'island' ? hunt(u, me) : [], players: [...online.values()].filter(p => p.id !== u.id), chat: q('SELECT id,name,admin,text FROM chat ORDER BY id DESC LIMIT 50').reverse() };
}
const CHAT_OK = /^[\p{L}\p{M}0-9 .,'_\-():;?!=\]\[><%^\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f]+$/u;
const lastChat = new Map();

for (const n of ['Chăn nuôi', 'Trồng rau']) run("INSERT OR IGNORE INTO jobs(name,salary,cycle,kind) VALUES(?,45000,300,'farmer')", n);

// Phiên bản 8: vũ khí ở Chợ Kín và săn bắn
if (one('PRAGMA user_version').user_version < 8) tx(() => {
  addCol('inventory', 'dmg', 'INT DEFAULT 0'); addCol('products', 'dmg', 'INT DEFAULT 0');
  db.exec('CREATE TABLE IF NOT EXISTS weapons(id INTEGER PRIMARY KEY, name TEXT, descr TEXT, img INT, dur INT CHECK(dur>0), dmg INT CHECK(dmg>0), price INT CHECK(price>0))');
  for (const w of [['Cung tên', 'Cung săn cơ bản', 30, 2, 300000], ['Súng ngắn', 'Gọn, sát thương khá', 40, 4, 2000000], ['Súng dài', 'Sát thương cao', 50, 7, 5000000]])
    run('INSERT INTO weapons(name,descr,dur,dmg,price) VALUES(?,?,?,?,?)', ...w);
  for (const [k, v] of [['hp_pig', 10], ['hp_chicken', 4], ['hp_rabbit', 4], ['hp_bird', 2], ['hp_tiger', 60], ['dmg_mosquito', 1], ['dmg_snake', 3], ['dmg_tiger', 10]]) run('INSERT OR IGNORE INTO settings VALUES(?,?)', k, String(v));
  db.exec('PRAGMA user_version=8');
});
const animals = ['pig', 'pig', 'chicken', 'chicken', 'rabbit', 'rabbit', 'bird', 'bird', 'mosquito', 'mosquito', 'snake', 'snake', 'tiger', 'pig', 'pig', 'chicken', 'chicken', 'rabbit', 'rabbit', 'bird', 'bird', 'snake', 'snake', 'mosquito', 'tiger'].map((kind, id) => ({ id, kind, x: 400 + (id * 797) % 3000, y: 300 + (id * 433) % 2000, hp: null, dead: 0, vx: 0, vy: 0, turn: 0 }));
let moved = Date.now();
const lastHit = new Map(), lastShot = new Map();
const hpOf = k => +set('hp_' + k); // muỗi, rắn không săn được
const HOSTILE = { tiger: 130, snake: 40, mosquito: 70 };
function stepAnimals() {
  const t = Date.now();
  const players = [...online.values()].filter(p => p.zone === 'island' && t - p.t < 3000);
  if (!players.length) { moved = t; return; }
  const dt = Math.min(0.25, Math.max(0, (t - moved) / 1000));
  moved = t;
  if (!dt) return;
  for (const a of animals) {
    const max = hpOf(a.kind);
    if (a.dead) { if (t < a.dead) continue; a.dead = 0; a.hp = null; a.x = 500 + crypto.randomInt(2900); a.y = 300 + crypto.randomInt(2000); }
    if (a.hp === null) a.hp = max;
    const speed = HOSTILE[a.kind], near = speed && players.find(p => Math.hypot(p.x - a.x, p.y - a.y) < (a.kind === 'tiger' ? 280 : 150));
    if (near) { const d = Math.hypot(near.x - a.x, near.y - a.y) || 1; const v = Math.min(speed, d / dt); a.vx = (near.x - a.x) / d * v; a.vy = (near.y - a.y) / d * v; }
    else if (t > a.turn) { a.turn = t + 2000 + crypto.randomInt(3000); a.vx = crypto.randomInt(-40, 41); a.vy = crypto.randomInt(-40, 41); }
    a.x = Math.max(60, Math.min(3540, a.x + a.vx * dt)); a.y = Math.max(220, Math.min(2400, a.y + a.vy * dt));
  }
}
setInterval(stepAnimals, 200);
function hunt(u, me) {
  const t = Date.now(), nowS = now();
  const out = [];
  for (const a of animals) {
    if (a.dead) continue;
    const max = hpOf(a.kind);
    if (a.hp === null) a.hp = max;
    const speed = HOSTILE[a.kind];
    if (speed && u.name && !u.hosp_until && !(safe.get(u.id) > t) && !(u.power_until > nowS) && Math.hypot(me.x - a.x, me.y - a.y) < 60 && t - (lastHit.get(u.id + ':' + a.id) || 0) > 3000) {
      lastHit.set(u.id + ':' + a.id, t);
      const dmg = +set('dmg_' + a.kind);
      run('UPDATE users SET stamina=MAX(0,stamina-?),notice=? WHERE id=?', dmg, `Bạn bị ${{ tiger: 'hổ tấn công', snake: 'rắn cắn', mosquito: 'muỗi đốt' }[a.kind]}, -${dmg} thể lực`, u.id);
    }
    out.push({ id: a.id, kind: a.kind, x: Math.round(a.x), y: Math.round(a.y), hp: a.hp, max });
  }
  return out;
}

for (const [k, v] of [['pay_coconut', 20000], ['youtube', 'https://youtube.com/'], ['tiktok', 'https://tiktok.com/']]) run('INSERT OR IGNORE INTO settings VALUES(?,?)', k, String(v));

for (const [k, v] of [['fish_chance', 60], ['rate_common', 80], ['rate_rare', 15], ['rate_super', 5], ['hp_snake', 6], ['hp_mosquito', 1], ['tiger_reward', 50000]]) run('INSERT OR IGNORE INTO settings VALUES(?,?)', k, String(v));

// Phiên bản 9: vật phẩm Chợ Kín
if (one('PRAGMA user_version').user_version < 9) tx(() => {
  addCol('weapons', 'type', "TEXT DEFAULT 'weapon'"); addCol('weapons', 'qty', 'INT DEFAULT 100'); addCol('weapons', 'hidden', 'INT DEFAULT 0');
  db.exec('CREATE TABLE IF NOT EXISTS items(uid INT REFERENCES users(id) ON DELETE CASCADE, type TEXT, qty INT CHECK(qty>=0), PRIMARY KEY(uid,type))');
  for (const [name, descr, dur, dmg, price, type] of [['Súng Liên Thanh', 'Giữ nút để bắn liên tục', 100, 3, 9000000, 'weapon'],
    ['Thẻ Bỏ Qua Thời Gian', 'Bỏ qua đếm ngược khi điều trị', 1, 1, 100000, 'skip'], ['Thẻ Tăng 1 Level', 'Tăng ngay 1 level', 1, 1, 500000, 'lv1'],
    ['Thẻ Tăng 5 Level', 'Tăng ngay 5 level', 1, 1, 2000000, 'lv5'], ['Thẻ Tăng 10 Level', 'Tăng ngay 10 level', 1, 1, 3500000, 'lv10'],
    ['Thuốc Sức Mạnh', 'Miễn sát thương 10 giây', 1, 1, 200000, 'power'], ['Thuốc Tăng Tốc', 'Đi nhanh gấp 3 trong 10 giây', 1, 1, 150000, 'speed']])
    run('INSERT INTO weapons(name,descr,dur,dmg,price,type) VALUES(?,?,?,?,?,?)', name, descr, dur, dmg, price, type);
  addCol('users', 'power_until', 'INT DEFAULT 0');
  db.exec('PRAGMA user_version=9');
});

for (const [name, descr, dur, dmg, price] of [['Dao Găm', 'Vũ khí cận chiến, phải lại gần thú', 40, 4, 250000], ['Kiếm Dài', 'Cận chiến, sát thương cao', 60, 8, 1500000]])
  if (!one('SELECT 1 x FROM weapons WHERE name=?', name)) run('INSERT INTO weapons(name,descr,dur,dmg,price) VALUES(?,?,?,?,?)', name, descr, dur, dmg, price);

try { db.exec('ALTER TABLE weapons ADD COLUMN cls TEXT'); } catch {}
if (!one("SELECT 1 x FROM weapons WHERE cls='bazooka'")) run("INSERT INTO weapons(name,descr,dur,dmg,price,cls) VALUES('Súng Phóng Lựu B41','Sát thương cực lớn, nạp chậm',20,40,20000000,'bazooka')");
for (const [like, c] of [['Dao%', 'dagger'], ['Kiếm%', 'sword'], ['%ngắn', 'pistol'], ['%dài', 'rifle'], ['%Liên Thanh', 'auto'], ['Cung%', 'bow']]) run("UPDATE weapons SET cls=? WHERE cls IS NULL AND type='weapon' AND name LIKE ?", c, like);
for (let i = 1; i <= 4; i++) run('INSERT OR IGNORE INTO settings VALUES(?,?)', 'clue_pay_' + i, String([0, 30000, 60000, 120000, 250000][i]));

if (!one("SELECT 1 x FROM users WHERE role='admin'")) {
  const p = process.env.ADMIN_PASS || rnd().slice(0, 12);
  run("INSERT INTO users(email,username,pass,role) VALUES('admin@local','admin',?,'admin')", hash(p));
  console.log('Tài khoản admin / mật khẩu:', p);
}

// ---- Kiểm tra dữ liệu ----
const int = (x, min = 1, max = 1e12) => { const n = Number(x); if (x === '' || x == null || !Number.isSafeInteger(n) || n < min || n > max) fail('Số không hợp lệ'); return n; };
const str = (x, max = 60) => { x = String(x ?? '').trim(); if (!x || x.length > max) fail('Nội dung trống hoặc quá dài'); return x; };
const pick = (x, list) => list.includes(x) ? x : fail('Lựa chọn không hợp lệ');
const url = x => { x = str(x, 500); let u; try { u = new URL(x); } catch { fail('URL sai'); } if (u.protocol !== 'https:' || !u.hostname.includes('.') || u.username || u.password) fail('Chỉ nhận URL https:// hợp lệ'); return u.href; };
const set = k => one('SELECT value FROM settings WHERE key=?', k).value;
const money = (uid, delta, cur = 'vnd') => {
  if (!Number.isSafeInteger(delta)) fail('Số tiền quá lớn');
  const col = cur === 'usd' ? 'usd' : 'vnd';
  if (col === 'vnd' && delta > 0) {
    let paid = 0;
    for (const d of q('SELECT * FROM debts WHERE uid=? AND amount>0 ORDER BY id', uid)) {
      const x = Math.min(d.amount, delta); if (!x) break;
      run('UPDATE debts SET amount=amount-? WHERE id=?', x, d.id); delta -= x; paid += x;
    }
    if (paid) { run('DELETE FROM debts WHERE amount=0'); run('UPDATE users SET notice=? WHERE id=?', `Sổ nợ đã trừ ${paid.toLocaleString('vi-VN')} VND của bạn!`, uid); }
    if (!delta) return;
  }
  if (!run(`UPDATE users SET ${col}=${col}+? WHERE id=? AND ${col}+? BETWEEN 0 AND 9000000000000000`, delta, uid, delta).changes) fail('Không đủ tiền hoặc vượt hạn mức');
};
const samePrice = (expected, real) => { if (int(expected) !== real) fail('Giá vừa thay đổi, hãy mở lại mục này'); };

function captcha() {
  const op = '+-×'[crypto.randomInt(3)];
  let a = crypto.randomInt(101), b;
  if (op === '+') b = crypto.randomInt(101 - a);
  else if (op === '-') b = crypto.randomInt(a + 1);
  else { a = crypto.randomInt(11); b = crypto.randomInt(Math.floor(100 / Math.max(a, 1)) + 1); }
  const token = rnd();
  run('INSERT INTO captchas VALUES(?,?,?)', token, op === '+' ? a + b : op === '-' ? a - b : a * b, now() + 120);
  return { token, question: `${a} ${op} ${b} = ?` };
}
const login = u => { const token = rnd(); run('INSERT INTO sessions VALUES(?,?,?)', token, u.id, now() + 7 * 86400); return { token, role: u.role }; };

// Ảnh tải lên: trình duyệt đã thu nhỏ; server kiểm tra kích thước và chữ ký file
function saveImage(data) {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,([A-Za-z0-9+/]+={0,2})$/.exec(String(data || ''));
  if (!m) fail('Ảnh không hợp lệ (chỉ JPG, PNG, WEBP, GIF)');
  const buf = Buffer.from(m[2], 'base64');
  const ok = m[1] === 'image/jpeg' ? buf[0] === 0xff && buf[1] === 0xd8 : m[1] === 'image/gif' ? buf.subarray(0, 3).toString() === 'GIF' : m[1] === 'image/png' ? buf.subarray(1, 4).toString() === 'PNG' : buf.subarray(8, 12).toString() === 'WEBP';
  if (!ok || buf.length > 150000) fail('Ảnh sai định dạng hoặc quá lớn');
  return run('INSERT INTO images(mime,data,at) VALUES(?,?,?)', m[1], buf, now()).lastInsertRowid;
}
const give = (uid, p) => run('INSERT INTO inventory(uid,name,descr,img,kind,dur,max,dmg) VALUES(?,?,?,?,?,?,?,?)', uid, p.name, p.descr, p.img, p.kind, p.dur, p.max, p.dmg || 0);
const myItem = (u, id) => one('SELECT * FROM inventory WHERE id=? AND uid=?', int(id), u.id) || fail('Không có vật phẩm này trong túi');
const tool = (uid, kind) => one('SELECT * FROM inventory WHERE uid=? AND kind=? AND dur>0 ORDER BY dur,id LIMIT 1', uid, kind);
const wear = it => { run('UPDATE inventory SET dur=dur-1 WHERE id=?', it.id); return { item: { id: it.id, name: it.name, img: it.img, kind: it.kind, dur: it.dur - 1, max: it.max }, broken: it.dur === 1 }; };
const jobOf = u => one('SELECT * FROM jobs WHERE id=?', u.job) || fail('Hãy nhận việc ở Trung tâm nhiệm vụ trước');
const needTool = k => fail('Bạn cần ' + (one("SELECT name FROM products WHERE kind=? AND seller IS NULL AND status='active'", k)?.name || 'đồ nghề') + ' còn độ bền. Mua ở Chợ Đồ Nghề.');

// ---- Hành động của người chơi ----
const A = {
  register(_, b) {
    const email = str(b.email, 100).toLowerCase(), username = str(b.username, 20).toLowerCase(), p = String(b.password || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\w{3,20}$/.test(username)) fail('Email hoặc username sai định dạng');
    if (p.length < 8 || p.length > 72) fail('Mật khẩu 8–72 ký tự');
    if (one('SELECT 1 x FROM users WHERE email=? OR username=?', email, username)) fail('Email hoặc username đã tồn tại');
    const id = run('INSERT INTO users(email,username,pass) VALUES(?,?,?)', email, username, hash(p)).lastInsertRowid;
    return login({ id, role: 'player' });
  },
  login(_, b) {
    const id = String(b.id || '').trim().toLowerCase(), u = one('SELECT * FROM users WHERE email=? OR username=?', id, id);
    if (!u || !verify(String(b.password || '').slice(0, 72), u.pass)) fail('Sai tài khoản hoặc mật khẩu');
    return login(u);
  },
  logout(u) { run('DELETE FROM sessions WHERE uid=?', u.id); },
  setName(u, b) { if (u.name) fail('Đã đặt tên rồi'); const n = str(b.name, 24); if (n.length < 2) fail('Tên từ 2 ký tự');
    if (/admin/i.test(n) && u.role !== 'admin') fail('Tên không được chứa chữ admin');
    if (one('SELECT 1 x FROM users WHERE name=? COLLATE NOCASE', n)) fail('Tên đã có người dùng'); run('UPDATE users SET name=? WHERE id=?', n, u.id);
    if (!one('SELECT 1 x FROM accounts WHERE uid=?', u.id)) {
      let a; do a = String(crypto.randomInt(1e9, 1e10)); while (one('SELECT 1 x FROM accounts WHERE number=?', a));
      run("INSERT INTO accounts VALUES(?,'CBANK',?)", a, u.id);
    }
  },
  chat(u, b) {
    const text = str(b.text, 200);
    if (!CHAT_OK.test(text)) fail('Tin nhắn có ký tự không được phép');
    if (Date.now() - (lastChat.get(u.id) || 0) < 1000) fail('Bạn nhắn quá nhanh');
    lastChat.set(u.id, Date.now());
    run('INSERT INTO chat(uid,name,admin,text) VALUES(?,?,?,?)', u.id, u.name, u.role === 'admin' ? 1 : 0, text);
    run('DELETE FROM chat WHERE id <= (SELECT MAX(id) FROM chat) - 200');
  },
  daily(u) {
    if (u.daily === today()) fail('Hôm nay bạn đã nhận quà');
    const x = crypto.randomInt(1000, 100001);
    run('UPDATE users SET daily=?,notice=? WHERE id=?', today(), `Quà hôm nay: ${x.toLocaleString('vi-VN')} VND`, u.id); money(u.id, x);
  },
  levelGift(u) {
    const { level } = levelOf(u.done);
    for (let l = 5; l <= Math.min(50, level); l += 5)
      if (run('INSERT OR IGNORE INTO claims VALUES(?,?)', u.id, l).changes) return money(u.id, 50000);
    fail('Chưa đủ điều kiện');
  },
  adminNews(u, b) {
    if (b.del) return void run('DELETE FROM news WHERE id=?', int(b.id));
    const title = str(b.title, 100), body = str(b.body, 300);
    if (b.id) run('UPDATE news SET title=?,body=? WHERE id=?', title, body, int(b.id));
    else run('INSERT INTO news(title,body,at) VALUES(?,?,?)', title, body, now());
  },
  giftStart(u) { if (u.gifted) fail('Bạn đã nhận quà'); run('UPDATE users SET fb_at=? WHERE id=?', now(), u.id); },
  giftClaim(u) {
    if (u.gifted) fail('Bạn đã nhận quà');
    if (!u.fb_at) fail('Vui lòng làm nhiệm vụ sự kiện mới được nhận thưởng');
    if (now() - u.fb_at < 10) fail('Đang Kiểm Tra Theo Dõi');
    run('UPDATE users SET gifted=1 WHERE id=?', u.id); money(u.id, 500000);
  },
  openAccount(u, b) {
    const n = String(b.number || ''), bank = pick(b.bank, BANKS);
    if (!/^\d{1,14}$/.test(n)) fail('STK chỉ gồm 1–14 chữ số');
    if (one('SELECT COUNT(*) c FROM accounts WHERE uid=?', u.id).c >= 3) fail('Tối đa 3 tài khoản');
    if (one('SELECT 1 x FROM accounts WHERE number=?', n)) fail('STK đã có người dùng');
    if (n.length < 8) { samePrice(b.fee, +set('fee_short')); money(u.id, -set('fee_short')); }
    run('INSERT INTO accounts VALUES(?,?,?)', n, bank, u.id);
  },
  transfer(u, b) {
    const to = one('SELECT uid FROM accounts WHERE number=? AND bank=?', String(b.number), String(b.bank));
    if (!to) fail('Không tìm thấy tài khoản nhận');
    if (to.uid === u.id) fail('Không thể tự chuyển cho mình');
    const x = int(b.amount); money(u.id, -x); money(to.uid, x);
  },
  job(u, b) { const id = int(b.id); if (!one('SELECT 1 x FROM jobs WHERE id=?', id)) fail('Nghề không tồn tại'); if (u.job === id) fail('Bạn đang làm nghề này'); const t = one('SELECT t.*,j.limit_s,j.penalty FROM tasks t JOIN jobs j ON j.id=t.job WHERE t.uid=?', u.id);
    if (t && !t.special && now() - t.at > t.limit_s) addRep(u.id, -t.penalty); // bỏ ca đã quá giờ vẫn bị trừ
    run('DELETE FROM tasks WHERE uid=?', u.id); run('UPDATE users SET job=? WHERE id=?', id, u.id); },
  examStart(u, b) {
    const type = pick(b.type, ['moto', 'car']); if (u[type]) fail('Đã có bằng này');
    money(u.id, -set('fee_' + type));
    const qs = mix(QUIZ[type]).slice(0, type === 'moto' ? 5 : 10).map(l => { const [q, ok, ...no] = l.split('|'); return { q, ok, o: mix([ok, ...no]) }; });
    exams.set(u.id, { type, qs, at: Date.now() });
    return { questions: qs.map(({ q, o }) => ({ q, o })) };
  },
  examSubmit(u, b) {
    const e = exams.get(u.id) || fail('Bài thi đã hết hạn, hãy thi lại'); exams.delete(u.id);
    const score = e.qs.filter((x, i) => x.o[b.answers?.[i]] === x.ok).length, passed = score >= (e.type === 'moto' ? 3 : 7);
    if (passed) run(`UPDATE users SET ${e.type}=1 WHERE id=?`, u.id);
    return { score, total: e.qs.length, passed };
  },
  gather(u, b) {
    const what = pick(b.what, ['fish']);
    if (online.get(u.id)?.zone !== 'island') fail('Bạn phải ở Đảo Hoang');
    if (u.rep <= 50) fail('Uy tín quá thấp để nhận nhiệm vụ');
    
    if (what === 'fish') {
      if (!b.early) {
        if (Date.now() - (lastGather.get(u.id) || 0) < 2500) fail('Câu quá nhanh');
        lastGather.set(u.id, Date.now());
      }
      wear(tool(u.id, 'fisher') || needTool('fisher'));
      run('UPDATE users SET done=done+1 WHERE id=?', u.id); // nhiệm vụ đảo cũng tính level
      return { text: b.early ? 'Bạn giật sớm quá' : catchFish(u) };
    }
    const pay = +set('pay_coconut'); money(u.id, pay);
    run('UPDATE users SET done=done+1 WHERE id=?', u.id);
    return { text: `Hái dừa xong, nhận ${pay.toLocaleString('vi-VN')} VND` };
  },
  eat(u, b) {
    const kind = pick(b.kind, FOOD), cooked = +b.cooked ? 1 : 0;
    if (u.stamina >= 50) fail('Thể lực đã đầy');
    takeFood(u.id, kind, cooked, 1); run('UPDATE users SET stamina=MIN(50,stamina+?) WHERE id=?', DISH[kind]?.[0] ?? (cooked ? 4 : 2), u.id);
  },
  cook(u, b) { const kind = pick(b.kind, FOOD); if (DISH[kind]) fail('Món này đã chín'); takeFood(u.id, kind, 0, 1); money(u.id, -set('cook_fee')); addFood(u.id, kind, 1, 1); },
  foodShopBuy(u, b) { const kind = pick(b.kind, FOOD), price = DISH[kind]?.[1] ?? +set('price_' + kind); samePrice(b.price, price); money(u.id, -price); addFood(u.id, kind, DISH[kind] ? 1 : 0, 1); },
  foodSell(u, b) {
    const [k, c] = String(b.item).split('_'), kind = pick(k, FOOD), cooked = +c ? 1 : 0, qty = int(b.qty, 1, 1000), price = int(b.price);
    if (one('SELECT COUNT(*) c FROM foodmarket WHERE seller=? AND qty>0', u.id).c >= 20) fail('Tối đa 20 tin đang bán');
    takeFood(u.id, kind, cooked, qty); run('INSERT INTO foodmarket(seller,kind,cooked,qty,price) VALUES(?,?,?,?,?)', u.id, kind, cooked, qty, price);
  },
  foodBuy(u, b) {
    const f = one('SELECT * FROM foodmarket WHERE id=? AND qty>0', int(b.id)) || fail('Đã bán hết');
    if (f.seller === u.id) fail('Không thể mua của mình');
    samePrice(b.price, f.price); money(u.id, -f.price); money(f.seller, f.price);
    run('UPDATE foodmarket SET qty=qty-1 WHERE id=?', f.id); addFood(u.id, f.kind, f.cooked, 1);
  },
  foodCancel(u, b) {
    const f = one('SELECT * FROM foodmarket WHERE id=? AND seller=? AND qty>0', int(b.id), u.id) || fail('Không tìm thấy');
    run('UPDATE foodmarket SET qty=0 WHERE id=?', f.id); addFood(u.id, f.kind, f.cooked, f.qty);
  },
  taskStart(u, b) {
    const special = b.special ? 1 : 0;
    const j = jobOf(u);
    if (j.kind === 'driver' && !u.car) fail('Tài xế cần bằng ô tô');
    if (j.kind === 'shipper' && !u.moto) fail('Shipper cần bằng xe máy');
    if (!tool(u.id, j.kind)) needTool(j.kind);
    const t = one('SELECT * FROM tasks WHERE uid=?', u.id); // ca đang dở thì làm tiếp
    if (t && t.job === j.id) { if (t.special !== special) fail('Hãy hoàn thành ca đang dở trước'); return; }
    if (special && u.rep >= 100) fail('Uy tín đã đầy');
    if (!special && u.rep <= 50) fail('Uy tín từ 50 trở xuống, hãy làm Nhiệm vụ đặc biệt');
    run('INSERT OR REPLACE INTO tasks(uid,job,at,step,last,special) VALUES(?,?,?,0,0,?)', u.id, j.id, now(), special);
  },
  taskStep(u) { // mỗi công đoạn: trừ 1 độ bền, đủ số công đoạn thì trả lương
    const j = jobOf(u), t = one('SELECT * FROM tasks WHERE uid=?', u.id);
    if (!t || t.job !== j.id) fail('Không có ca làm nào');
    if (Date.now() - t.last < 900) fail('Làm vội quá, chờ một chút');
    const it = tool(u.id, j.kind) || needTool(j.kind);
    const step = t.step + 1, need = ROUNDS[j.kind] || 3, res = { step, need, ...wear(it) };
    if (step >= need) {
      run('DELETE FROM tasks WHERE uid=?', u.id);
      if (t.special) { res.pay = 0; res.rep = +set('special_rep'); addRep(u.id, res.rep); }
      else {
        res.pay = j.salary; money(u.id, res.pay); if (j.kind === 'fisher') run('UPDATE users SET notice=? WHERE id=?', `Xong nhiệm vụ, nhận ${res.pay.toLocaleString('vi-VN')} VND. ${catchFish(u)}`, u.id); run('UPDATE users SET done=done+1 WHERE id=?', u.id);
        if (now() - t.at > j.limit_s) { res.rep = -j.penalty; addRep(u.id, res.rep); }
      }
    }
    else run('UPDATE tasks SET step=?,last=? WHERE uid=?', step, Date.now(), u.id);
    return res;
  },
  shopBuy(u, b) {
    const p = one("SELECT * FROM products WHERE id=? AND status='active'", int(b.id)) || fail('Sản phẩm đã bán hoặc ngừng bán');
    if (p.seller === u.id) fail('Không thể mua hàng của mình');
    samePrice(b.price, p.price); money(u.id, -p.price);
    if (p.seller) { money(p.seller, p.price); run("UPDATE products SET status='sold' WHERE id=?", p.id); }
    if (one('SELECT COUNT(*) c FROM inventory WHERE uid=?', u.id).c >= 60) fail('Túi đồ đầy (tối đa 60)');
    give(u.id, p);
  },
  shopSell(u, b) {
    if (one("SELECT COUNT(*) c FROM products WHERE seller=? AND status='active'", u.id).c >= 20) fail('Tối đa 20 sản phẩm đang bán');
    // Chỉ bán được đồ đang có trong túi; tên, mô tả, ảnh, độ bền lấy từ vật phẩm
    const price = int(b.price), it = myItem(u, b.item);
    if (!it.dur) fail('Đồ đã hỏng, không bán được');
    run('INSERT INTO products(seller,name,descr,img,kind,dur,max,price,dmg) VALUES(?,?,?,?,?,?,?,?,?)', u.id, it.name, it.descr, it.img, it.kind, it.dur, it.max, price, it.dmg);
    run('DELETE FROM inventory WHERE id=?', it.id);
  },
  shopCancel(u, b) {
    const p = one("SELECT * FROM products WHERE id=? AND seller=? AND status='active'", int(b.id), u.id) || fail('Không tìm thấy sản phẩm');
    run("UPDATE products SET status='removed' WHERE id=?", p.id); give(u.id, p);
  },
  useItem(u, b) {
    const it = myItem(u, b.id);
    if (it.kind) fail('Đồ nghề tự mòn khi bạn làm việc');
    if (!it.dur) fail('Vật phẩm đã hư hỏng, vui lòng mua mới');
    return wear(it);
  },
  friendAdd(u, b) {
    const id = int(b.id); if (id === u.id || !one('SELECT 1 x FROM users WHERE id=? AND name IS NOT NULL', id)) fail('Không tìm thấy người chơi');
    if (pair(u.id, id)) fail('Đã là bạn hoặc đang chờ đồng ý'); run('INSERT INTO friends(a,b) VALUES(?,?)', u.id, id);
  },
  friendAccept(u, b) { if (!run('UPDATE friends SET ok=1 WHERE a=? AND b=?', int(b.id), u.id).changes) fail('Không có lời mời'); },
  friendRemove(u, b) { const id = int(b.id); run('DELETE FROM friends WHERE (a=? AND b=?) OR (a=? AND b=?)', u.id, id, id, u.id); },
  pm(u, b) {
    const id = friendOf(u, b.id), text = str(b.text, 200); if (!CHAT_OK.test(text)) fail('Tin nhắn có ký tự không được phép');
    if (Date.now() - (lastChat.get(u.id) || 0) < 500) fail('Bạn nhắn quá nhanh'); lastChat.set(u.id, Date.now());
    run('INSERT INTO pms(fr,dest,text,at) VALUES(?,?,?,?)', u.id, id, text, now());
  },
  gift(u, b) {
    const id = friendOf(u, b.id); if (bond(msgCount(u.id, id)) < 1) fail('Cần bạn thân cấp 1 (hơn 50 tin nhắn)');
    const [type, key, cooked] = String(b.item).split(':'), n = int(b.qty || 1, 1, 1000);
    if (type === 'inv') {
      const rows = q('SELECT id FROM inventory WHERE uid=? AND name=(SELECT name FROM inventory WHERE id=? AND uid=?) LIMIT ?', u.id, int(key), u.id, n);
      if (rows.length < n) fail('Không đủ số lượng');
      if (one('SELECT COUNT(*) c FROM inventory WHERE uid=?', id).c + n > 60) fail('Túi của bạn ấy không đủ chỗ');
      for (const r of rows) run('UPDATE inventory SET uid=? WHERE id=?', id, r.id);
    } else if (type === 'food') { const kind = pick(key, FOOD), c = +cooked ? 1 : 0; takeFood(u.id, kind, c, n); addFood(id, kind, c, n); }
    else { const t = pick(key, ITEMS); if (!run('UPDATE items SET qty=qty-? WHERE uid=? AND type=? AND qty>=?', n, u.id, t, n).changes) fail('Không đủ số lượng'); run('INSERT INTO items VALUES(?,?,?) ON CONFLICT(uid,type) DO UPDATE SET qty=qty+excluded.qty', id, t, n); }
    run('UPDATE users SET notice=? WHERE id=?', `${u.name} đã tặng bạn một món quà`, id);
  },
  dropItem(u, b) { run('DELETE FROM inventory WHERE id=?', myItem(u, b.id).id); },
  stock(u, b) {
    const s = one('SELECT * FROM stocks WHERE code=?', String(b.code)) || fail('Mã sai'), n = int(b.qty, 1, 1e9), buy = pick(b.side, ['buy', 'sell']) === 'buy';
    const have = one('SELECT qty FROM holdings WHERE uid=? AND code=?', u.id, s.code)?.qty || 0;
    if (!buy && have < n) fail('Không đủ cổ phiếu');
    money(u.id, (buy ? -1 : 1) * s.price * n);
    if (buy) run('INSERT INTO lots(uid,code,qty,price,at) VALUES(?,?,?,?,?)', u.id, s.code, n, s.price, now());
    else { let left = n; for (const l of q('SELECT * FROM lots WHERE uid=? AND code=? ORDER BY id', u.id, s.code)) { const x = Math.min(left, l.qty); if (!x) break; left -= x; run('UPDATE lots SET qty=qty-? WHERE id=?', x, l.id); } run('DELETE FROM lots WHERE qty<=0'); }
    run('INSERT INTO holdings VALUES(?,?,?) ON CONFLICT(uid,code) DO UPDATE SET qty=excluded.qty', u.id, s.code, have + (buy ? n : -n));
  },
  buyWeapon(u, b) {
    const w = one('SELECT * FROM weapons WHERE id=? AND hidden=0', int(b.id)) || fail('Đã ngừng bán');
    if (w.qty < 1) fail('Tạm hết hàng');
    if (one('SELECT COUNT(*) c FROM inventory WHERE uid=?', u.id).c >= 60) fail('Túi đồ đầy');
    samePrice(b.price, w.price); money(u.id, -w.price); run('UPDATE weapons SET qty=qty-1 WHERE id=?', w.id);
    if (w.type === 'weapon') give(u.id, { ...w, kind: 'weapon', max: w.dur });
    else run('INSERT INTO items VALUES(?,?,1) ON CONFLICT(uid,type) DO UPDATE SET qty=qty+1', u.id, w.type);
  },
  attack(u, b) {
    const it = one("SELECT * FROM inventory WHERE uid=? AND kind='weapon' AND dur>0 AND (?=0 OR id=?) ORDER BY dmg DESC, dur", u.id, int(b.item || 0), int(b.item || 0)) || fail('Bạn cần vũ khí, mua ở Chợ Kín');
    const me = online.get(u.id), a = animals[int(b.id, 0, animals.length - 1)];
    if (!hpOf(a.kind)) fail('Không săn được con này');
    if (!me || me.zone !== 'island' || a.dead || Math.hypot(me.x - a.x, me.y - a.y) > (['dagger', 'sword'].includes(clsOf(it.name)) ? 100 : 280)) fail('Mục tiêu ngoài tầm');
    if (Date.now() - (lastShot.get(u.id) || 0) < ({ auto: 140, bazooka: 1500 }[clsOf(it.name)] || 600)) fail('Đang nạp, chờ một chút');
    lastShot.set(u.id, Date.now());
    a.hp = (a.hp ?? hpOf(a.kind)) - it.dmg;
    if (a.hp > 0) return { hp: a.hp };
    a.dead = Date.now() + 15000; wear(it);
    const meat = { pig: 3, chicken: 1, rabbit: 1, bird: 1 }[a.kind] || 0;
    if (meat) addFood(u.id, 'meat', 0, meat);
    const reward = a.kind === 'tiger' ? +set('tiger_reward') : 0;
    if (reward) money(u.id, reward);
    return { killed: a.kind, meat, reward };
  },
  useCard(u, b) {
    const type = pick(b.type, ITEMS);
    if (type === 'skip' && !u.hosp_until) fail('Chỉ dùng khi đang điều trị');
    if (type.startsWith('lv') && levelOf(u.done).level >= 500) fail('Đã đạt cấp tối đa');
    if (!run('UPDATE items SET qty=qty-1 WHERE uid=? AND type=? AND qty>0', u.id, type).changes) fail('Bạn chưa có vật phẩm này, mua ở Chợ Kín');
    if (type === 'skip') run('UPDATE users SET hosp_until=? WHERE id=?', now(), u.id);
    if (type === 'speed') boost.set(u.id, Date.now() + 11500);
    if (type === 'power') run('UPDATE users SET power_until=? WHERE id=?', now() + 10, u.id);
    if (type.startsWith('lv')) {
      let done = u.done;
      for (let i = 0; i < +type.slice(2); i++) { const l = levelOf(done); if (l.level >= 500) break; done += l.need - l.have; }
      run('UPDATE users SET done=? WHERE id=?', done, u.id);
    }
  },
  petBuy(u, b) {
    const breed = pick(b.breed, Object.keys(BREEDS)); if (one('SELECT COUNT(*) c FROM pets WHERE uid=?', u.id).c >= 10) fail('Tối đa 10 thú cưng');
    money(u.id, -BREEDS[breed][0]); run('INSERT INTO pets(uid,breed) VALUES(?,?)', u.id, breed);
  },
  petName(u, b) { if (!run('UPDATE pets SET name=? WHERE id=? AND uid=? AND name IS NULL', str(b.name, 20), int(b.id), u.id).changes) fail('Chỉ được đặt tên một lần'); },
  petShow(u, b) { const p = one('SELECT * FROM pets WHERE id=? AND uid=?', int(b.id), u.id) || fail('Không tìm thấy'); run('UPDATE pets SET shown=0 WHERE uid=?', u.id); if (!p.shown) run('UPDATE pets SET shown=1 WHERE id=?', p.id); },
  clueStart(u, b) {
    if (u.rep <= 50) fail('Uy tín quá thấp để nhận nhiệm vụ');
    const lv = int(b.lv, 1, 4), n = [9, 16, 25, 36][lv - 1], ICONS = ['📱', '🔑', '👓', '📚', '☕', '⌚', '🧢', '👞', '🕯️', '📷', '💼', '🧸'], any = () => ICONS[crypto.randomInt(ICONS.length)];
    const left = Array.from({ length: n }, any), spots = mix(left.map((_, i) => i)).slice(0, crypto.randomInt(2) ? lv : 1);
    let right = null, hint;
    if (spots.length > 1 || lv === 1) { right = [...left]; for (const i of spots) do right[i] = any(); while (right[i] === left[i]); hint = `Tìm ${spots.length} chỗ khác nhau ở bức tranh bên phải`; }
    else { const [w, h] = [['🔪', 'vết cắt sắc'], ['🔨', 'vết đập mạnh'], ['🪢', 'vết dây siết'], ['🧪', 'dấu hiệu trúng độc']][crypto.randomInt(4)]; left[spots[0]] = w; hint = `Hiện trường có ${h}. Hãy tìm hung khí`; }
    clues.set(u.id, { lv, spots, at: Date.now() }); return { left, right, hint, need: spots.length };
  },
  clueSubmit(u, b) {
    const c = clues.get(u.id) || fail('Hãy nhận vụ án mới'); if (Date.now() - c.at < 2000 + c.lv * 1000) fail('Hãy xem kỹ bức tranh đã'); clues.delete(u.id);
    const picks = [...new Set(Array.isArray(b.picks) ? b.picks : [])];
    if (picks.length !== c.spots.length || !c.spots.every(i => picks.includes(i))) return { pay: 0 };
    const pay = +set('clue_pay_' + c.lv); money(u.id, pay); run('UPDATE users SET done=done+1 WHERE id=?', u.id); return { pay };
  },
  dropCard(u, b) {
    if (!run('UPDATE items SET qty=qty-1 WHERE uid=? AND type=? AND qty>0', u.id, pick(b.type, ITEMS)).changes) fail('Không còn vật phẩm này');
  },
  adminWeapon(u, b) {
    if (b.add) return void run('INSERT INTO weapons(name,descr,dur,dmg,price,qty,cls,img) VALUES(?,?,?,?,?,?,?,?)', str(b.name, 60), str(b.descr, 300), int(b.dur, 1, 100000), int(b.dmg, 1, 100000), int(b.price, 1), int(b.qty, 0, 1000000), pick(b.cls, CLS), b.image ? saveImage(b.image) : null);
    if (b.toggle) return void run('UPDATE weapons SET hidden=1-hidden WHERE id=?', int(b.id));
    run('UPDATE weapons SET qty=? WHERE id=?', int(b.qty, 0, 1000000), int(b.id));
    run('UPDATE weapons SET name=?,descr=?,dur=?,dmg=?,price=?,img=COALESCE(?,img) WHERE id=?', str(b.name, 60), str(b.descr, 300), int(b.dur, 1, 100000), int(b.dmg, 1, 100000), int(b.price), b.image ? saveImage(b.image) : null, int(b.id));
  },
  vehicle(u, b) {
    const v = one('SELECT * FROM vehicles WHERE id=? AND active=1', int(b.id)) || fail('Xe đã ngừng bán');
    if (one('SELECT 1 x FROM owned WHERE uid=? AND vid=?', u.id, v.id)) fail('Bạn đã có xe này');
    samePrice(b.price, v.price); money(u.id, -v.price); run('INSERT INTO owned VALUES(?,?)', u.id, v.id);
  }
};

// ---- Admin: chỉ các cột trong danh sách này được sửa ----
const T = {
  users: { key: 'id', f: { name: x => str(x, 24), vnd: x => int(x, 0, 9e15) } },
  jobs: { key: 'id', f: { name: str, kind: x => pick(x, KINDS), salary: x => int(x, 0), limit_s: x => int(x, 10, 1e8), penalty: x => int(x, 0, 100) } },
  stocks: { key: 'code', f: { price: int } },
  listings: { key: 'id', add: 1, f: { title: str, descr: x => str(x, 300), type: x => pick(x, ['image', 'video', 'audio']), url, price: int, expires: x => int(x, 0), status: x => pick(x, ['active', 'sold', 'expired', 'removed']) } },
  vehicles: { key: 'id', f: { kind: x => pick(x, ['bicycle', 'motorbike', 'car']), name: str, price: int, active: x => int(x, 0, 1) } },
  settings: { key: 'key', f: { value: x => x } }
};
Object.assign(A, {
  adminSave(u, b) {
    const t = T[pick(b.table, Object.keys(T))], cols = Object.keys(t.f), vals = cols.map(c => t.f[c](b[c]));
    if (b.table === 'settings') vals[0] = ['fanpage', 'youtube', 'tiktok'].includes(b.id) ? url(b.value) : String(int(b.value, /^(price|hp)_/.test(b.id) ? 1 : 0));
    if (b.id === 'new') {
      if (!t.add) fail('Không thể thêm');
      if (b.table === 'listings') { cols.push('seller'); vals.push(u.id); }
      run(`INSERT INTO ${b.table}(${cols}) VALUES(${cols.map(() => '?')})`, ...vals);
    } else {
      // Tin đã bán không được mở bán lại
      if (b.table === 'listings' && one("SELECT 1 x FROM listings WHERE id=? AND status='sold'", b.id) && b.status === 'active') fail('Tin đã bán, không thể mở lại');
      if (!run(`UPDATE ${b.table} SET ${cols.map(c => c + '=?')} WHERE ${t.key}=?`, ...vals, b.id).changes) fail('Không tìm thấy');
      if (b.table === 'stocks') run('UPDATE stocks SET floor=MIN(floor,price) WHERE code=?', b.id);
    }
  },
  adminProduct(u, b) {
    const name = str(b.name, 60), descr = str(b.descr, 300), price = int(b.price), max = int(b.max, 1, 100000), kind = b.kind ? pick(b.kind, KINDS) : '', status = pick(b.status, ['active', 'sold', 'removed']);
    const p = one('SELECT * FROM products WHERE id=?', int(b.id)) || fail('Không tìm thấy');
    if (p.seller && p.status !== 'active' && status === 'active') fail('Hàng của người chơi đã bán hoặc đã gỡ, không mở lại được');
    if (p.seller && p.status === 'active' && status === 'removed') give(p.seller, p);
    run('UPDATE products SET name=?,descr=?,price=?,max=?,dur=?,kind=?,status=? WHERE id=?', name, descr, price, max, p.seller ? Math.min(p.dur, max) : max, kind, status, p.id);
  },
  adminDel(u, b) {
    pick(b.table, ['users', 'jobs', 'listings', 'vehicles', 'products']);
    if (b.table === 'products') { const p = one('SELECT * FROM products WHERE id=?', int(b.id)); if (p?.seller && p.status === 'active') give(p.seller, p); }
    if (b.table === 'users' && +b.id === u.id) fail('Không thể tự xóa mình');
    if (b.table === 'vehicles') run('DELETE FROM owned WHERE vid=?', b.id);
    run(`DELETE FROM ${b.table} WHERE id=?`, b.id);
  },
  adminUser(u, b) {
    const p = one('SELECT * FROM users WHERE id=?', int(b.id)) || fail('Không tìm thấy');
    const d = int(b.add_vnd || 0, -1e12), r = int(b.add_rep || 0, -100, 100);
    if (b.name) run('UPDATE users SET name=? WHERE id=?', str(b.name, 24), p.id);
    if (d > 0) money(p.id, d);
    if (d < 0) { // trừ quá số dư thì phần thiếu vào sổ nợ
      const take = Math.min(p.vnd, -d), owe = -d - take;
      if (owe) run('INSERT INTO debts(uid,amount,reason,at) VALUES(?,?,?,?)', p.id, owe, str(b.reason, 100), now());
      money(p.id, -take);
    }
    addRep(p.id, r);
  },
  adminPush(u, b) { const p = Number(b.percent); if (!(p >= -90 && p <= 500)) fail('Biến động từ -90 đến 500%'); run('UPDATE stocks SET price=MIN(1000000000000,MAX(floor,CAST(price*? AS INT))) WHERE code=?', 1 + p / 100, String(b.code)); }
});

function state(u) {
  if (u.notice) run("UPDATE users SET notice='' WHERE id=?", u.id);
  const s = {
    food: q('SELECT kind,cooked,qty FROM food WHERE uid=? AND qty>0', u.id),
    foodMarket: q('SELECT f.id,kind,cooked,qty,price,seller=? mine,n.name shop FROM foodmarket f JOIN users n ON n.id=f.seller WHERE qty>0 ORDER BY f.id DESC LIMIT 100', u.id),
    weapons: q('SELECT * FROM weapons'), dishes: DISH, hist: Object.fromEntries(q('SELECT code,price FROM stocks').map(s => [s.code, history(s.code, s.price)])), cards: q('SELECT type,qty FROM items WHERE uid=? AND qty>0', u.id), lots: q('SELECT code,qty,price,at FROM lots WHERE uid=? ORDER BY id DESC', u.id), pets: q('SELECT * FROM pets WHERE uid=?', u.id), breeds: BREEDS, news: q('SELECT * FROM news ORDER BY id DESC LIMIT 30'), dailyDone: u.daily === today(),
    me: { stamina: u.stamina, hosp: Math.max(0, u.hosp_until - now()), ...levelOf(u.done), rep: u.rep, notice: u.notice, debts: q('SELECT amount,reason FROM debts WHERE uid=? ORDER BY id', u.id), name: u.name, role: u.role, vnd: u.vnd, gifted: u.gifted, moto: u.moto, car: u.car, job: u.job },
    accounts: q('SELECT number,bank FROM accounts WHERE uid=?', u.id),
    holdings: q('SELECT code,qty FROM holdings WHERE uid=? AND qty>0', u.id),
    owned: q('SELECT v.* FROM owned o JOIN vehicles v ON v.id=o.vid WHERE o.uid=?', u.id),
    items: q('SELECT id,title,descr,type,url FROM listings WHERE owner=?', u.id),
    bag: q('SELECT id,name,descr,img,kind,dur,max FROM inventory WHERE uid=? ORDER BY id DESC', u.id),
    shop: q("SELECT p.id,p.name,descr,img,kind,dur,max,price,seller=? mine,seller IS NOT NULL resale,u.name shop FROM products p LEFT JOIN users u ON u.id=p.seller WHERE status='active' ORDER BY seller IS NOT NULL, p.id DESC LIMIT 100", u.id),
    task: one('SELECT t.step,t.job,t.at,t.special,MAX(0,t.at+j.limit_s-CAST(strftime(\'%s\',\'now\') AS INT)) secs FROM tasks t JOIN jobs j ON j.id=t.job WHERE uid=?', u.id) || null,
    jobs: q('SELECT * FROM jobs'), stocks: q('SELECT * FROM stocks'), banks: BANKS,
    vehicles: q('SELECT * FROM vehicles WHERE active=1'),
    market: q("SELECT l.id,title,descr,type,price,expires,seller=? mine,u.name shop FROM listings l JOIN users u ON u.id=l.seller WHERE status='active' AND expires>? ORDER BY l.id DESC LIMIT 50", u.id, now()),
    settings: Object.fromEntries(q('SELECT * FROM settings').map(r => [r.key, r.value]))
  };
  if (u.role === 'admin') s.admin = {
    users: q('SELECT u.id,username,u.name,vnd,rep,j.name job FROM users u LEFT JOIN jobs j ON j.id=u.job'), jobs: s.jobs, stocks: s.stocks,
    listings: q('SELECT id,title,descr,type,url,price,expires,status FROM listings ORDER BY id DESC LIMIT 100'),
    products: q('SELECT id,name,descr,img,kind,max,price,status FROM products ORDER BY id DESC LIMIT 200'),
    vehicles: q('SELECT * FROM vehicles'), settings: q('SELECT key id,value FROM settings')
  };
  return s;
}

// Worker: hết hạn tin, trả lương, giá cổ phiếu, dọn token
setInterval(() => tx(() => {
  const t = now();
  run("UPDATE listings SET status='expired' WHERE status='active' AND expires<=?", t);
  for (const s of q('SELECT * FROM stocks'))
    run('UPDATE stocks SET price=? WHERE code=?', Math.min(1e12, Math.max(s.floor, Math.round(s.price * (0.98 + Math.random() * 0.04)))), s.code);
  run('DELETE FROM images WHERE at<? AND id NOT IN (SELECT img FROM products WHERE img IS NOT NULL) AND id NOT IN (SELECT img FROM inventory WHERE img IS NOT NULL) AND id NOT IN (SELECT img FROM weapons WHERE img IS NOT NULL)', t - 3600);
  run('DELETE FROM captchas WHERE exp<?', t); run('DELETE FROM sessions WHERE exp<?', t); run('DELETE FROM idem WHERE at<?', t - 86400);
}), 3000);

const hits = new Map();
function cleanupMaps() {
  const t = Date.now(), sec = Math.floor(t / 1000);
  hits.clear();
  for (const [k, v] of rate) if (v.slot < sec - 10) rate.delete(k);
  for (const [k, v] of lastChat) if (t - v > 600000) lastChat.delete(k);
  for (const [k, v] of lastShot) if (t - v > 600000) lastShot.delete(k);
  for (const [k, v] of lastHit) if (t - v > 10000) lastHit.delete(k);
  for (const [k, v] of lastGather) if (t - v > 600000) lastGather.delete(k);
  for (const [k, v] of lastPos) if (!v.free && t - v.t > 600000) lastPos.delete(k);
  for (const [k, v] of safe) if (v <= t) safe.delete(k);
  for (const [k, v] of boost) if (v <= t) boost.delete(k);
  for (const [k, v] of clues) if (t - v.at > 1800000) clues.delete(k);
  for (const [k, v] of exams) if (t - (v.at || 0) > 1800000) exams.delete(k);
}
setInterval(cleanupMaps, 60000);
http.createServer((req, res) => {
  const send = (code, data, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY' }); res.end(type === 'application/json' ? JSON.stringify(data) : data); };
  if (req.method === 'GET' && req.url === '/') return send(200, fs.readFileSync(__dirname + '/index.html'), 'text/html');
  if (req.method === 'GET' && ['/art.js', '/work.js', '/app.js'].includes(req.url)) return send(200, fs.readFileSync(__dirname + req.url), 'text/javascript');
  const pic = req.method === 'GET' && /^\/img\/(\d{1,12})$/.exec(req.url);
  if (pic) {
    const r = one('SELECT mime,data FROM images WHERE id=?', Number(pic[1]));
    if (!r) return send(404, {});
    res.writeHead(200, { 'Content-Type': r.mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=31536000, immutable' });
    return res.end(Buffer.from(r.data));
  }
  const act = req.url.replace('/api/', '');
  let body = '';
  req.on('data', d => { body += d; if (body.length > (act === 'adminWeapon' ? 230000 : 10000)) req.destroy(); });
  req.on('end', () => {
    try {
      if (req.method !== 'POST') return send(404, {});
      const b = JSON.parse(body || '{}');
      if (act === 'captcha') { const k = 'c' + req.socket.remoteAddress; hits.set(k, (hits.get(k) || 0) + 1); if (hits.get(k) > 30) fail('Thử lại sau 1 phút'); return send(200, captcha()); }
      const anon = act === 'register' || act === 'login';
      let u = null;
      if (anon) {
        const ip = req.socket.remoteAddress; hits.set(ip, (hits.get(ip) || 0) + 1);
        if (hits.get(ip) > 15) fail('Thử lại sau 1 phút');
        if (act === 'register') { // tiêu token ngoài transaction: sai vẫn mất token
          const c = one('DELETE FROM captchas WHERE token=? RETURNING *', String(b.captchaToken));
          if (!c || c.exp < now() || String(c.ans) !== String(b.captcha).trim()) fail('Captcha sai hoặc hết hạn');
        }
      } else {
        u = one('SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.token=? AND s.exp>?', String(req.headers.authorization), now());
        if (!u) return send(401, { error: 'Hãy đăng nhập lại' });
        const slot = Math.floor(Date.now() / 1000), r = rate.get(u.id);
        if (r?.slot === slot) { if (++r.n > 40) return send(429, { error: 'Thao tác quá nhanh' }); } else rate.set(u.id, { slot, n: 1 });
        u = tx(() => tick(u));
        if (act === 'state') return send(200, state(u));
        if (act === 'social') return send(200, tx(() => social(u, b)));
        if (act === 'sync') return send(200, tx(() => sync(u, b)));
        if (u.hosp_until && !['logout', 'chat', ...(b.type === 'skip' ? ['useCard'] : [])].includes(act)) fail('Bạn đang điều trị tại bệnh viện');
        if (act.startsWith('admin') && u.role !== 'admin') return send(403, { error: 'Không có quyền' });
        if (!u.name && !['setName', 'logout'].includes(act)) fail('Hãy đặt tên nhân vật trước');
      }
      if (!Object.hasOwn(A, act)) return send(404, { error: 'Không có chức năng này' });
      send(200, tx(() => {
        if (u) { const key = str(b.key, 64); if (!run('INSERT OR IGNORE INTO idem VALUES(?,?,?)', u.id, key, now()).changes) fail('Giao dịch này đã được xử lý'); }
        return A[act](u, b) || { ok: true };
      }));
    } catch (e) {
      if (!e.user) console.error(e);
      send(400, { error: e.user ? e.message : 'Dữ liệu không hợp lệ hoặc bị trùng' });
    }
  });
}).listen(process.env.PORT || 3000, () => console.log('Mở http://localhost:' + (process.env.PORT || 3000)));
