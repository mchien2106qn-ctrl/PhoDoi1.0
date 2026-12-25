'use strict';
const $=s=>document.querySelector(s), esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Number(n).toLocaleString('vi-VN');
let token=sessionStorage.t, S, tab='home', cap, busy=false, keys={}, open=false, mission=null, stall=null, view='', menu=false;
const uid=()=>Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
async function api(act,data={}){
  const r=await fetch('/api/'+act,{method:'POST',headers:{Authorization:token||''},body:JSON.stringify(data)}), j=await r.json();
  if(r.status===401){token='';delete sessionStorage.t;S=null;open=false;Work.close();load()}
  if(!r.ok)throw Error(j.error);if(j.me?.notice)setTimeout(()=>say(j.me.notice),300);return j;
}
const opts=(a,sel)=>a.map(x=>{const[v,l]=Array.isArray(x)?x:[x,x];return`<option value="${esc(v)}" ${v==sel?'selected':''}>${esc(l)}</option>`}).join('');
const inp=(n,ph,type='text',v='',extra='')=>`<label>${ph}<input name="${n}" type="${type}" ${type==='number'?'inputmode="numeric"':''} value="${esc(v)}" autocapitalize="off" ${extra}></label>`;
const area=(n,ph,v='')=>`<label>${ph}<textarea name="${n}" maxlength="300" required>${esc(v)}</textarea></label>`;
const file=(ph)=>`<label>${ph}<input name="file" type="file" accept="image/png,image/jpeg,image/webp"></label>`;
const sel=(n,a,v,l='Chọn')=>`<label>${l}<select name="${n}">${opts(a,v)}</select></label>`;
const form=(act,label,body='',data={})=>`<form data-a="${act}" data-x="${esc(JSON.stringify(data))}">${body}<button>${label}</button></form>`;
const table=rows=>`<table>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table>`;
const tabs=list=>list.map(([k,l])=>`<button data-s="${k}" class="${view===k?'on':''}">${l}</button>`).join('');
const media=l=>l.type==='image'?`<img src="${esc(l.url)}" alt="${esc(l.title)}">`:`<${l.type==='video'?'video':'audio'} controls preload="none" src="${esc(l.url)}"></${l.type==='video'?'video':'audio'}>`;
const KIND={bicycle:'Xe đạp',motorbike:'Xe máy',car:'Ô tô'}, TYPES=[['image','Hình ảnh'],['video','Video'],['audio','Âm thanh MP3']];
const JOBS={driver:['🚕','Tài xế'],shipper:['📦','Shipper'],office:['💻','Văn phòng'],fisher:['🎣','Ngư dân'],farmer:['🌾','Nông dân'],chef:['🍳','Đầu bếp'],doctor:['🩺','Bác sĩ'],other:['🔨','Nghề khác']};
const TOOLICON={driver:'🧰',shipper:'📦',office:'💻',fisher:'🎣',farmer:'⛏️',chef:'🔪',doctor:'🩺',other:'🔨','':'🎁'};
const myJob=()=>S.jobs.find(j=>j.id===S.me.job);
const CANON={dagger:'Dao Găm',sword:'Kiếm Dài',pistol:'Súng ngắn',rifle:'Súng dài',auto:'Súng Liên Thanh',bazooka:'Súng B41',bow:'Cung tên'};
const canon=n=>CANON[S?.weapons?.find(w=>w.name===n)?.cls]||n||'';
const melee=n=>/Dao|Kiếm/.test(n||'');
const EMO=[[/dao găm/i,'🗡️'],[/kiếm/i,'⚔️'],[/cần câu/i,'🎣'],[/cuốc|ruộng|tưới/i,'⛏️'],[/laptop|máy tính/i,'💻'],[/dao|bếp|chảo/i,'🍳'],[/y tế|ống nghe|bác sĩ/i,'🩺'],[/mũ|nón/i,'⛑️'],[/hộp|túi|thùng/i,'🧰'],[/cung/i,'🏹'],[/súng/i,'🔫'],[/bỏ qua/i,'⏩'],[/level/i,'🆙'],[/sức mạnh/i,'💪'],[/tốc/i,'⚡']];
const emo=it=>EMO.find(e=>e[0].test(it.name))?.[1]||TOOLICON[it.kind]||'📦';
const FEMO={'Cơm Trắng':'🍚','Cơm Tấm':'🍛','Cơm Gà':'🍗','Cơm Sườn':'🍖','Cháo':'🥣','Bánh Mì':'🥖','Xôi':'🍙','Rau':'🥬','Cà Rốt':'🥕',meat:'🥩'};
const pic=it=>`<div class="pic">${it.img?`<img src="/img/${it.img}" alt="${esc(it.name)}" loading="lazy">`:emo(it)}</div>`;
const durBar=it=>{const p=it.max?it.dur/it.max*100:0;return`<div class="dur" title="Độ bền"><i style="width:${p}%;background:${p>50?'#3bbd6b':p>20?'#ffb02e':'#ff4d6d'}"></i></div><small>Độ bền ${it.dur}/${it.max}${it.dur?'':' – đã hỏng'}</small>`};
// đồ nghề sẽ được dùng trước (cùng thứ tự với server)
const toolFor=kind=>S.bag.filter(i=>i.kind===kind&&i.dur>0).sort((a,b)=>a.dur-b.dur||a.id-b.id)[0];
const toolName=kind=>S.shop.find(p=>p.kind===kind&&!p.shop)?.name||'đồ nghề phù hợp';
const toolHtml=kind=>{const it=toolFor(kind);return it?`<div class="card tool">${pic(it)}<div>${esc(it.name)}${durBar(it)}</div></div>`:`<div class="card">⚠️ Chưa có ${esc(toolName(kind))}. <button data-t="tools">Mua ở Chợ Đồ Nghề</button></div>`};

const V={
 home(){const m=S.me;return`<h2>🏠 ${esc(m.name)}</h2><div class="card">`+table([
  ['Nghề',esc(myJob()?.name||'Chưa có')],['Tiền',`${fmt(m.vnd)} VND`],
  ['Level',m.need?`${m.level} (${m.have}/${m.need} nhiệm vụ)`:'500 (tối đa)'],['Uy tín',`${m.rep}/100`],
  ['Sổ nợ',m.debts.map(d=>`${fmt(d.amount)} VND - ${esc(d.reason)}`).join('<br>')||'Không nợ'],
  ['Tài khoản',S.accounts.map(a=>`${a.bank} ${a.number}`).join('<br>')||'Chưa có'],
  ['Xe',S.owned.map(v=>esc(v.name)).join(', ')||'Chưa có'],
  ['Bằng lái',`Xe máy: ${m.moto?'có':'chưa'}, ô tô: ${m.car?'có':'chưa'}`]])+'</div><button data-t="bag">🎒 Mở túi đồ</button>'},
 bag(){return'<h2>🎒 Túi đồ</h2>'+(S.bag.length?'<div class="grid">'+S.bag.map(i=>`<div class="card">${pic(i)}<b>${esc(i.name)}</b><div class="desc">${esc(i.descr)}</div>${durBar(i)}`+
   (i.kind==='weapon'?'<br><small>⚔️ Vũ khí săn bắn</small>':i.kind?`<br><small>${TOOLICON[i.kind]} Đồ nghề ${JOBS[i.kind]?.[1]||''}</small>`:i.dur?form('useItem','✋ Sử dụng','',{id:i.id}):'')+
   form('dropItem','🗑 Vứt bỏ','',{id:i.id})+'</div>').join('')+'</div>':'<p>Túi đang trống. Hãy ghé Chợ Đồ Nghề.</p>')+
   (S.items.length?'<h3>Đồ mua ở Chợ Kín</h3>'+S.cards.map(i=>`<div class="card"><b>${esc(i.title)}</b><div class="desc">${esc(i.descr)}</div>${media(i)}</div>`).join(''):'')},
 bank(){const fee=S.settings.fee_short;return'<h2>🏦 Ngân hàng</h2><div class="card">'+(S.accounts.map(a=>`<b>${a.bank}</b> ${a.number}`).join('<br>')||'Chưa có tài khoản')+'</div>'+tabs([['open','Mở tài khoản'],['send','Chuyển tiền']])+(
  view==='open'?`<p>STK 8–14 số miễn phí, dưới 8 số tốn ${fmt(fee)} VND. Đã mở ${S.accounts.length}/3.</p>`+form('openAccount','Mở tài khoản',sel('bank',S.banks,'','Ngân hàng')+inp('number','Số tài khoản'),{fee}):
  view==='send'?form('transfer','Chuyển tiền',sel('bank',S.banks,'','Ngân hàng nhận')+inp('number','STK người nhận')+inp('amount','Số tiền VND','number')):'')},
 school(){return'<h2>🎓 Trường lái</h2>'+['moto','car'].map(t=>S.me[t]?`<div class="card">✅ Đã có bằng ${t==='car'?'ô tô':'xe máy'}</div>`:form('license',`Thi bằng ${t==='car'?'ô tô':'xe máy'} (${fmt(S.settings['fee_'+t])} VND)`,'',{type:t})).join('')},
 // Trung tâm nhiệm vụ: chỉ nhận việc và xem ca. Công ty là nơi riêng cho dân văn phòng.
 work(){const j=myJob(),m=S.me,t=S.task;return`<p>⭐ Lv ${m.level} · Uy tín ${m.rep}/100${j&&t&&!t.special?` · Ca đang làm còn ${Math.max(0,t.at+j.limit_s-Math.floor(Date.now()/1000))} giây`:''}</p>`+(j&&m.rep<100?`<div class="card">🌟 <b>Nhiệm vụ đặc biệt</b><br><small>Không trả tiền, hoàn thành để tăng ${S.settings.special_rep} uy tín</small>${form('taskStart','Nhận nhiệm vụ đặc biệt','',{special:1})}</div>`:'')+'<h2>💼 Trung tâm nhiệm vụ</h2>'+(j?`<div class="card">Nghề hiện tại: <b>${esc(j.name)}</b>${toolHtml(j.kind)}${form('taskStart',j.kind==='office'?'▶ Nhận ca, rồi đến Công ty':'▶ Bắt đầu ca làm')}</div>`:'<p>Chọn một nghề để bắt đầu.</p>')+'<div class="grid">'+S.jobs.map(x=>`<div class="card"><div class="big">${JOBS[x.kind]?.[0]||'🧰'}</div><b>${esc(x.name)}</b><br>${fmt(x.salary)} VND / nhiệm vụ<br><small>Hạn ${x.limit_s} giây, trễ trừ ${x.penalty} uy tín</small><br><small>Cần: ${esc(toolName(x.kind))}</small>${form('job',S.me.job===x.id?'Đang làm':'Nhận việc','',{id:x.id})}</div>`).join('')+'</div>'},
 office(){const j=myJob();return'<h2>🏢 Công ty</h2><canvas class="lobby" width="960" height="600"></canvas>'+(j?.kind==='office'?toolHtml('office')+form('taskStart','💻 Ngồi vào máy tính làm việc',"",{here:1}):'<div class="card">Đây là nơi làm việc của nhân viên văn phòng. Hãy nhận việc ở Trung tâm nhiệm vụ trước.<br><button data-t="work">Đến Trung tâm nhiệm vụ</button></div>')},
 stocks(){return'<h2>📈 Sàn cổ phiếu</h2>'+S.stocks.map(x=>`<div class="card"><b>${x.code}</b>: <span data-p="${x.code}">${fmt(x.price)}</span> VND, đang giữ <span data-h="${x.code}">${S.holdings.find(y=>y.code===x.code)?.qty||0}</span> <button data-s="${x.code}">Giao dịch</button>${view===x.code?form('stock','Đặt lệnh',sel('side',[['buy','Mua'],['sell','Bán']],'','Lệnh')+inp('qty','Số lượng','number',1),{code:x.code}):''}</div>`).join('')},
 market(){return'<h2>🏚️ Chợ Kín</h2>'+tabs([['','Sạp hàng'],['sell','Đăng bán']])+(view==='sell'?form('sell','Đưa lên sạp',inp('title','Tên sản phẩm')+area('descr','Mô tả sản phẩm')+sel('type',TYPES,'','Loại vật phẩm')+inp('url','Link vật phẩm (https://)','url')+inp('price','Giá VND','number')+inp('duration','Thời hạn (giây, tối đa 86400)','number',86400)):
  (stall?'<button data-s="" class="link">Xem tất cả sạp</button>':'')+(S.market.filter(l=>!stall||l.id===stall).map(l=>`<div class="card"><b>${esc(l.title)}</b><div class="desc">${esc(l.descr||'(chưa có mô tả)')}</div>${fmt(l.price)} VND, sạp của ${esc(l.shop)}`+(l.mine?' (bạn)':form('buy','Mua',"",{id:l.id,price:l.price}))+'</div>').join('')||'<p>Chợ đang trống.</p>'))},
 tools(){const mine=S.bag.filter(i=>i.dur>0),resale=view==='resale';
  const card=p=>`<div class="card">${pic(p)}<b>${esc(p.name)}</b><div class="desc">${esc(p.descr)}</div>${durBar(p)}<br><b>${fmt(p.price)} VND</b><br><small>${p.resale?'Người bán: '+esc(p.shop):'Cửa hàng game'}${p.kind?' · '+(JOBS[p.kind]?.[1]||''):''}</small>`+(p.mine?form('shopCancel','↩ Gỡ về túi','',{id:p.id}):form('shopBuy','Mua','',{id:p.id,price:p.price}))+'</div>';
  return'<h2>🧰 Chợ Đồ Nghề</h2>'+tabs([['','🏪 Cửa hàng game'],['resale','🤝 Người chơi bán lại'],['sell','Đăng bán']])+(view==='sell'?
   (mine.length?form('shopSell','Đăng bán',sel('item',mine.map(i=>[i.id,`${emo(i)} ${i.name} (${i.dur}/${i.max})`]),'','Vật phẩm trong túi')+inp('price','Giá VND','number')):'<p>Túi không có vật phẩm nào bán được.</p>')
   :'<div class="grid">'+(S.shop.filter(p=>!!p.resale===resale).map(card).join('')||'<p>Chưa có sản phẩm.</p>')+'</div>')},
 cars(){return'<h2>🚗 Cửa hàng xe</h2><div class="grid">'+S.vehicles.map(v=>form('vehicle','Mua',`<div class="big">${{bicycle:'🚲',motorbike:'🛵',car:'🚗'}[v.kind]}</div><b>${esc(v.name)}</b><br>${KIND[v.kind]}, ${fmt(v.price)} VND`,{id:v.id,price:v.price})).join('')+'</div>'},
 play(){return'<div id="scene"></div>'},
 admin(){const a=S.admin, L={users:'👤 Người chơi',products:'🧰 Chợ Đồ Nghề',listings:'🏚️ Chợ Kín',stocks:'📈 Cổ phiếu',jobs:'💼 Ngành nghề',vehicles:'🚗 Xe',settings:'⚙️ Cài đặt'};
  const C={users:{},products:{name:'Tên sản phẩm',descr:'Mô tả',price:'Giá',max:'Độ bền tối đa',kind:'Đồ nghề cho',status:'Trạng thái'},jobs:{name:'Tên nghề',kind:'Kiểu công việc',salary:'Tiền mỗi nhiệm vụ',limit_s:'Thời gian làm (giây)',penalty:'Uy tín trừ khi trễ'},stocks:{price:'Giá'},listings:{title:'Tên sản phẩm',descr:'Mô tả',type:'Loại',url:'Link vật phẩm',price:'Giá',expires:'Hết hạn (Unix)',status:'Trạng thái'},vehicles:{kind:'Loại xe',name:'Tên xe',price:'Giá',active:'Đang bán (1/0)'},settings:{value:'Giá trị'}};
  const jk=Object.entries(JOBS).map(([k,v])=>[k,v[1]]), state=[['active','Đang bán'],['sold','Đã bán'],['expired','Hết hạn'],['removed','Đã gỡ']];
  const N={fee_moto:'Phí bằng xe máy',fee_car:'Phí bằng ô tô',fee_short:'Phí STK ngắn',clue_pay_1:'Thù lao điều tra: Dễ',clue_pay_2:'Thù lao điều tra: Trung bình',clue_pay_3:'Thù lao điều tra: Khó',clue_pay_4:'Thù lao điều tra: Siêu khó',fish_chance:'Tỷ lệ câu trúng cá (%)',rate_common:'Tỷ trọng cá thường',rate_rare:'Tỷ trọng cá hiếm',rate_super:'Tỷ trọng cá siêu hiếm',tiger_reward:'Thưởng bắn hạ hổ',hp_snake:'Máu rắn',hp_mosquito:'Máu muỗi',pay_coconut:'Tiền hái dừa',youtube:'Link YouTube',tiktok:'Link TikTok',hp_pig:'Máu heo',hp_chicken:'Máu gà',hp_rabbit:'Máu thỏ',hp_bird:'Máu chim',hp_tiger:'Máu hổ',dmg_mosquito:'Sát thương muỗi',dmg_snake:'Sát thương rắn',dmg_tiger:'Sát thương hổ',price_fish:'Giá cá ở cửa hàng',price_meat:'Giá thịt ở cửa hàng',cook_fee:'Phí nấu 1 phần',hospital_fee:'Phí cấp cứu',special_rep:'Uy tín mỗi nhiệm vụ đặc biệt',fanpage:'Link Fanpage'};
  const t=C[view]?view:'users';
  const O={products:{kind:[['','Không (đồ thường)'],...jk],status:state.filter(s=>s[0]!=='expired')},jobs:{kind:jk},vehicles:{kind:Object.entries(KIND)},listings:{type:TYPES,status:state}}[t]||{};
  const card=r=>{const id=r.id??r.code, isNew=id==='new';
    const fields=Object.entries(C[t]).map(([k,l])=>O[k]?sel(k,O[k],r[k],l):k==='descr'?area(k,l,r[k]):inp(k,l,'text',r[k]??'')).join('');
    return`<div class="card rec"><b>${isNew?'➕ Thêm mới':esc(N[id]||r.username||r.title||r.name||id)}</b>`+(t==='products'?pic(r):'')+
    form(t==='products'?'adminProduct':'adminSave','💾 Lưu',fields,t==='products'?{id}:{table:t,id})+
    (!isNew&&!['stocks','settings'].includes(t)?form('adminDel','🗑 Xóa','',{table:t,id}):'')+'</div>'};
  const userTable=()=>'<div style="overflow-x:auto;grid-column:1/-1"><table><tr><th>Tên nhân vật</th><th>Tiền</th><th>Uy tín</th><th>Ngành nghề</th><th>Sửa / Xóa</th></tr>'+a.users.map(r=>`<tr class="rec"><td>${esc(r.name||r.username)}</td><td>${fmt(r.vnd)}</td><td>${r.rep}</td><td>${esc(r.job||'Chưa có')}</td><td><details><summary>Sửa</summary>${form('adminUser','Lưu',inp('name','Tên','text',r.name||'')+inp('add_vnd','Cộng/trừ tiền (âm là trừ)','text','0')+inp('reason','Lý do (nếu ghi nợ)','text','Admin trừ tiền')+inp('add_rep','Cộng/trừ uy tín','text','0'),{id:r.id})}${form('adminDel','🗑 Xóa','',{table:'users',id:r.id})}</details></td></tr>`).join('')+'</table></div>';
  const stat=(v,l)=>`<div class="card stat">${v}<br><small>${l}</small></div>`;
  const blank={listings:{id:'new',type:'image',status:'active',expires:Math.floor(Date.now()/1000)+86400}}[t];
  return'<h2>Bảng quản trị</h2><div class="grid">'+stat(a.users.length,'Người chơi')+stat(fmt(a.users.reduce((n,u)=>n+u.vnd,0)),'VND lưu hành')+stat(a.products.filter(p=>p.status==='active').length,'Sản phẩm đồ nghề')+'</div>'+
   Object.entries(L).map(([k,l])=>`<button data-s="${k}" class="${t===k?'on':''}">${l}</button>`).join('')+(t==='settings'?'<label>Tìm kiếm<input id="find"></label>':'')+'<div class="grid">'+(blank?card(blank):'')+(t==='users'?userTable():a[t].map(card).join(''))+'</div>'}
};
const PLACES=[['pets','🐾 Thú Cưng'],['prefs','⚙️ Cài đặt game'],['events','🎁 Sự kiện'],['news','📢 Thông báo'],['food','🐟 Chợ Thực Phẩm'],['kitchen','🍳 Bếp Tập Trung'],['home','ℹ️ Thông tin'],['bag','🎒 Túi đồ'],['work','TT Nhiệm vụ'],['office','Công ty'],['tools','Chợ Đồ Nghề'],['market','Chợ Kín'],['bank','Ngân hàng'],['school','Trường lái'],['stocks','Cổ phiếu'],['cars','Cửa hàng xe']];
const inScene=()=>open&&tab==='play'&&!!$('#scene canvas');
function render(){
  const game=!!(S&&S.me.name);$('#map').hidden=!game;$('#ctl').hidden=!game||open;
  ['#profile','#topmenu'].forEach(id=>$(id).hidden=!game);
  $('#nav').innerHTML='';
  if(game){
    $('#topmenu').innerHTML=[['events','🎁','Sự kiện'],['news','📢','Tin tức'],['pets','🐾','Thú cưng'],['bag','🎒','Túi đồ'],['prefs','⚙️','Cài đặt']].map(([t,i,l])=>`<button class="hud-btn" data-t="${t}"><span class="ico">${i}</span>${l}</button>`).join('')+(S.admin?'<button class="hud-btn" data-t="admin"><span class="ico">🛡️</span>Admin</button>':'');
  }
  hud();let h;
  const p=$('#panel');
  if(token&&S&&inScene())return; // không vẽ đè lên cảnh đang làm
  Work.close();
  if(!token)h='<h2>🌴 City of Life</h2>'+(view==='register'?form('register','Đăng ký',inp('email','Email','email')+inp('username','Tên đăng nhập')+inp('password','Mật khẩu (từ 8 ký tự)','password')+`<b id="q">${cap?.question||''}</b>`+inp('captcha','Kết quả phép tính','number'),{captchaToken:cap?.token})+'Đã có tài khoản?<button class="link" data-s="">Đăng nhập</button>':
    form('login','Đăng nhập',inp('id','Email hoặc tên đăng nhập')+inp('password','Mật khẩu','password'))+'Bạn chưa có tài khoản?<button class="link" data-s="register">Đăng ký ngay</button>');
  else if(!S)h='Đang tải';
  else if(!S.me.name)h='<h2>Đặt tên nhân vật</h2>'+form('setName','Lưu tên',inp('name','Tên nhân vật'));
  else h=(game?'<button id="x" aria-label="Đóng">✕</button>':'')+V[tab]();
  p.hidden=game&&!open;p.className=open&&tab==='admin'||open&&tab==='tools'?'wide':open&&tab==='market'?'dark':'';p.innerHTML=h;
  if(open&&tab==='office')drawLobby();
}
function drawLobby(){
  const c=$('.lobby');if(!c)return;useCtx(c.getContext('2d'));g.setTransform(2,0,0,2,0,0);
  box(0,0,480,300,'#e6ecff',0);for(let i=0;i<3;i++){box(30+i*150,24,116,90,'#a9dcff',6,INK,3);line([[88+i*150,24],[88+i*150,114]],INK,3)}
  box(0,190,480,110,'#b7a58f',0);
  [[80,230,1,0],[240,270,-1,1],[400,235,-1,2]].forEach(([x,y,f,i])=>{person(x,y-6,{kind:'office',s:1.2,face:f,sit:1,t:i*700,hair:['#2f2233','#8a4b2a','#1f2f4f'][i],hairStyle:i,hand:[30,-42]});box(x+(f>0?16:-96),y-44,80,12,'#d9a066',4,INK,3);box(x+(f>0?44:-70),y-74,30,28,'#4a4f66',3,INK,2);line([[x+f*24,y-32],[x+f*24,y]],'#8a5a3b',6)});
}
let warned=0,inHosp=false;
function hud(){const m=S?.me;if(!m?.name)return;
  $('#player-name').textContent=m.name;
  $('#player-level').textContent=`Lv. ${m.level||1}`;
  const xp=m.need?Math.max(0,Math.min(100,(m.have||0)/m.need*100)):100;
  $('#xp-fill').style.width=xp+'%';
  const stamina=Math.max(0,Math.min(50,m.stamina||0)),rep=Math.max(0,Math.min(100,m.rep||0));
  $('#health-fill').style.width=(stamina/50*100)+'%';
  $('#health-text').textContent=`⚡ Thể lực ${stamina}/50`;
  $('#money-value').textContent=fmt(m.vnd)+' VND';
  $('#rep-value').textContent=`⭐ Uy tín ${rep}/100`;
  const lvl=m.stamina<=20?2:m.stamina<=40?1:0;if(lvl>warned&&!m.hosp)setTimeout(()=>say(lvl>1?'Thể lực thấp, bạn đang đi chậm lại. Hãy ăn ngay!':'Thể lực đang giảm, hãy bổ sung thức ăn'),100);warned=lvl;
  let o=$('#hosp');
  if(m.hosp){if(!o){o=document.body.appendChild(document.createElement('div'));o.id='hosp';o.style.cssText='position:fixed;inset:0;z-index:99;background:#000c;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center';o.innerHTML='<div style="font-size:64px">😵</div><div class="amb" style="font-size:64px">🚑</div><p></p>';o.querySelector('.amb').animate([{transform:'translateX(45vw)'},{transform:'translateX(0)'}],{duration:3000,fill:'forwards'})}
    if(have('skip')&&!o.querySelector('button')){const b=o.appendChild(document.createElement('button'));b.textContent='⏩ Bỏ qua đếm ngược';b.onclick=e=>{e.stopPropagation();useItem('skip')}}
    o.querySelector('p').textContent=`Bạn đã ngất xỉu. Đang điều trị, còn khoảng ${m.hosp} giây`;inHosp=true;open=false;Work.close()}
  else{o?.remove();if(inHosp){inHosp=false;zone='city';[me.x,me.y]=door(AT.hospital)}}}

const FN={fish:'🐟 Cá',meat:'🥩 Thịt'},fname=f=>S.dishes[f.kind]?`${FEMO[f.kind]} ${f.kind}`:`${FN[f.kind]||'🐟 '+f.kind} ${f.cooked?'chín (+4 ♥️)':'sống (+2 ♥️)'}`;
const foodBag=()=>'<h3>Thức ăn</h3><div class="grid">'+(S.food.map(f=>`<div class="card">${fname(f)}${S.dishes[f.kind]?` (+${S.dishes[f.kind][0]} ♥️)`:''} × ${f.qty}${form('eat','Ăn 1 phần','',{kind:f.kind,cooked:f.cooked})}</div>`).join('')||'<p>Chưa có thức ăn.</p>')+'</div>';
async function load(){if(token){S=await api('state');restoreMission()}else cap=await api('captcha');render()}
let sayT;const say=m=>{$('#msg').textContent=m;clearTimeout(sayT);sayT=setTimeout(()=>$('#msg').textContent='',4000)};

// ----- Hiệu ứng vỡ đồ -----
function breakFx(it){
  const inner=it.img?`<img src="/img/${it.img}" alt="">`:TOOLICON[it.kind]||'🎁';
  const cuts=['0 0,50% 0,50% 50%','50% 0,100% 0,50% 50%','100% 0,100% 50%,50% 50%','100% 50%,100% 100%,50% 50%','100% 100%,50% 100%,50% 50%','50% 100%,0 100%,50% 50%','0 100%,0 50%,50% 50%','0 50%,0 0,50% 50%'];
  const to=[[-40,-130,-70],[60,-120,80],[140,-50,120],[130,70,-90],[50,130,60],[-70,120,-130],[-140,50,90],[-130,-60,-60]];
  const b=$('#broken');
  b.innerHTML=`<div class="wreck">${cuts.map((c,i)=>`<div class="shard" style="clip-path:polygon(${c});--x:${to[i][0]}px;--y:${to[i][1]}px;--r:${to[i][2]}deg">${inner}</div>`).join('')}<svg class="crack" viewBox="0 0 100 100"><path d="M50 50 45 30 55 16 50 0M50 50 70 45 82 56 100 50M50 50 40 68 46 82 36 100M50 50 28 44 16 30 0 34" fill="none" stroke="#2a2140" stroke-width="2.5"/></svg></div>
  <h3>💥 ${esc(it.name)}</h3><p>Vật phẩm đã hư hỏng, vui lòng mua mới.</p><div><button id="rebuy">🛒 Mua mới</button><button id="dismiss">Đóng</button></div>`;
  b.hidden=false;
}

// ----- Ca làm -----
const spots=[[740,300],[2100,900],[2500,1245],[300,1245],[1500,615],[740,1750],[2100,1750]], rand=a=>a[Math.random()*a.length|0];
function restoreMission(){ // tải lại trang thì ca đang dở vẫn còn
  const t=S.task;if(!t||t.job!==S.me.job){mission=null;return}
  if(!mission||mission.job!==t.job)startMission(true);
}
function startMission(quiet){
  const j=myJob();if(!j||!S.task)return;const k=j.kind, homes=BUILDINGS.filter(b=>/^h\d/.test(b.id)), c=rand(homes), far=()=>rand(spots);
  const step=(p,label,who)=>({p,label,who});
  const M={driver:[step(far(),'Đón khách',1),step(far(),'Trả khách')],
    shipper:[step(door(AT.depot),'Nhận đơn ở Kho hàng'),step(door(c),'Giao cho '+c.name,1)],
    office:[step(door(AT.office),'Vào Công ty, ngồi máy tính')],
    fisher:[{...step([1300,800],'Câu cá ở ao làng'),z:'rural'}],
    farmer:[{...step(j.name==='Chăn nuôi'?[1200,420]:j.name==='Trồng rau'?[750,850]:[350,850],j.name),z:'rural'}],
    chef:[step(door(AT.food),'Vào Quán Phở nấu ăn')], doctor:[step(door(AT.hospital),'Khám bệnh nhân')]};
  mission={job:j.id,kind:k,steps:M[k]||[step(far(),'Làm việc')]};
  if(k==='driver')ride='car';if(k==='shipper')ride='motorbike';$('#ride').textContent=RIDE[ride];
  if(!quiet)say(curStep().label);
}
const moving=()=>mission&&mission.steps.length>1;
const curStep=()=>mission&&mission.steps[moving()?Math.min(S.task?.step||0,mission.steps.length-1):0];
function openScene(){
  const k=mission.kind, job=mission.job;
  tab='play';open=true;menu=false;stick={x:0,y:0};keys={};Work.close();$('#panel').innerHTML='';render();
  $('#panel').innerHTML='<button id="x" aria-label="Đóng">✕</button><div id="scene"></div>';$('#panel').hidden=false;$('#panel').className='';
  Work.open($('#scene'),{kind:k,step:S.task.step,need:{driver:2,shipper:2,office:3,fisher:3,farmer:4,chef:4,doctor:4}[k]||3,
    toolHtml:()=>toolHtml(k), hasTool:()=>!!toolFor(k),
    noTool(){say('Bạn cần '+toolName(k)+'. Hãy mua mới ở Chợ Đồ Nghề.')},
    async commit(){
      busy=true;
      try{
        const r=await api('taskStep',{key:uid()});S=await api('state');hud();
        if(r.broken){breakFx(r.item);if(r.pay===undefined&&!toolFor(k)){Work.close();open=false;render()}}
        return r;
      }catch(x){say(x.message);try{S=await api('state')}catch{}if(!S?.task||S.task.job!==job){mission=null;open=false;Work.close();render()}return null}
      finally{busy=false}
    },
    done(r){mission=null;ride='walk';$('#ride').textContent=RIDE.walk;say(r.pay?'Xong nhiệm vụ, nhận '+fmt(r.pay)+' VND'+(r.rep?`. Trễ giờ, uy tín ${r.rep}`:''):`Xong nhiệm vụ đặc biệt, uy tín +${r.rep}`);Work.close();open=false;render()},
    moveOn:moving()?()=>{Work.close();open=false;say(curStep().label);render()}:null
  });
}

// ----- Gửi biểu mẫu -----
const pending={}; // giữ nguyên key khi gửi lại cùng một yêu cầu sau lỗi mạng
function shrink(f,clear){return new Promise((ok,no)=>{ // thu nhỏ ảnh trước khi tải lên
  const im=new Image(), u=URL.createObjectURL(f);
  im.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,360/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,im.width*k|0);c.height=Math.max(1,im.height*k|0);const x=c.getContext('2d');if(!clear){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0,c.width,c.height);ok(clear?c.toDataURL('image/png'):c.toDataURL('image/jpeg',.82))};
  im.onerror=()=>no(Error('Không đọc được ảnh này'));im.src=u})}
document.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;const f=e.target,a=f.dataset.a;
  const d={...Object.fromEntries(new FormData(f)),...JSON.parse(f.dataset.x)}, pickFile=d.file;delete d.file;
  if(a==='adminDel'||a==='dropItem'){const b=f.querySelector('button');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Bấm lần nữa để xác nhận';return}}
  busy=true;let sig;
  try{
    if(pickFile&&pickFile.size){if(a==='adminWeapon'){if(pickFile.size<=150000&&/^image\/(gif|png|webp)$/.test(pickFile.type))d.image=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(pickFile)});else if(pickFile.type==='image/gif')throw Error('Ảnh GIF phải nhỏ hơn 150KB');else d.image=await shrink(pickFile,true)}else d.image=await shrink(pickFile)}
    sig=a+JSON.stringify(d);d.key=pending[sig]||=uid();
    const r=await api(a,d);delete pending[sig];
    if(r.token){token=sessionStorage.t=r.token}
    say('Thành công');view=a.startsWith('admin')?view:'';
    if(a==='job')mission=null;
    await load();
    if(a==='taskStart'){startMission();if(d.here)openScene();else{open=false;render()}}
    if(r.broken)breakFx(r.item);
  }catch(x){if(sig&&!(x instanceof TypeError))delete pending[sig];say(x.message);if(a==='register'){cap=await api('captcha');$('#q').textContent=cap.question;f.dataset.x=JSON.stringify({captchaToken:cap.token})}}
  finally{busy=false}
});
function closePanel(){Work.close();open=false;$('#panel').innerHTML='';tab='home';view='';render()}
function go(t){Work.close();$('#panel').innerHTML='';tab=t;view='';stall=null;open=true;menu=false;stick={x:0,y:0};keys={};render()}
$('#profile').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go('home')}});
document.addEventListener('click',async e=>{
  const control=e.target.closest?.('[data-t],[data-s]'),d=control?.dataset||{},t=d.t;
  if(e.target.id==='x')return closePanel();
  if(e.target.id==='dismiss'){$('#broken').hidden=true;return}
  if(e.target.id==='rebuy'){$('#broken').hidden=true;return go('tools')}
  if(d.m){menu=!menu;render()}
  else if(t==='out'){try{await api('logout',{key:uid()})}catch{}token='';delete sessionStorage.t;S=null;tab='home';view='';open=menu=false;mission=null;Work.close();load()}
  else if(t)go(t);
  else if(d.s!==undefined){view=d.s;if(!d.s)stall=null;render()}
  if(e.target.id==='fb'){window.open(S.settings.fanpage,'_blank','noopener');try{await api('giftStart',{key:uid()});say('Chờ 10 giây rồi bấm xác nhận')}catch(x){say(x.message)}}
});
document.addEventListener('input',e=>{if(e.target.id==='find')document.querySelectorAll('.rec').forEach(c=>c.hidden=!c.textContent.toLowerCase().includes(e.target.value.toLowerCase()))});
setInterval(async()=>{if(!token||!S||busy)return;try{const n=await api('state');if(busy)return;S=n;hud();
  n.stocks.forEach(s=>{const el=$(`[data-p="${s.code}"]`);if(el)el.textContent=fmt(s.price)});
  n.holdings.forEach(h=>{const el=$(`[data-h="${h.code}"]`);if(el)el.textContent=h.qty})}catch{}},3000);

const ITEM={skip:'⏩ Thẻ Bỏ Qua Thời Gian',lv1:'🆙 Thẻ Tăng 1 Level',lv5:'🆙 Thẻ Tăng 5 Level',lv10:'🆙 Thẻ Tăng 10 Level',power:'💪 Thuốc Sức Mạnh',speed:'⚡ Thuốc Tăng Tốc'};
let boostEnd=0,powerEnd=0,goldEnd=0;
addEventListener('click',async e=>{const t=e.target.dataset?.drop;if(!t)return;e.stopPropagation();if(!confirm('Vứt bỏ 1 '+ITEM[t]+'?'))return;try{await api('dropCard',{key:uid(),type:t});S=await api('state');render()}catch(x){say(x.message)}},true);
const have=t=>S?.cards?.find(i=>i.type===t)?.qty||0;
async function useItem(type){try{await api('useCard',{key:uid(),type});if(type==='speed')boostEnd=Date.now()+10000;if(type==='power')powerEnd=Date.now()+10000;if(type.startsWith('lv')||type==='skip')goldEnd=Date.now()+5000;S=await api('state');say('Đã dùng '+ITEM[type]);hud();if(type!=='skip')render()}catch(x){say(x.message)}}
addEventListener('click',e=>{const t=e.target.dataset?.use;if(t){e.stopPropagation();useItem(t)}},true);
const bagView=V.bag;V.bag=()=>bagView.call(V)+foodBag()+'<h3>Thẻ và thuốc</h3><div class="grid">'+(S.cards.map(i=>`<div class="card">${ITEM[i.type]} × ${i.qty}<br>${i.type==='skip'?'<small>Dùng khi đang điều trị</small><br>':''}<button type="button" data-use="${i.type}">Sử dụng</button> <button type="button" data-drop="${i.type}">Vứt bỏ</button></div>`).join('')||'<p>Chưa có.</p>')+'</div>';
const pots=document.body.appendChild(document.createElement('div'));pots.style.cssText='position:fixed;left:8px;top:80px;z-index:40;display:flex;gap:4px';let potHtml='';
setInterval(()=>{const h=S?.me.name&&!open&&!S.me.hosp?['power','speed'].filter(have).map(t=>`<button type="button" data-use="${t}">${ITEM[t].slice(0,2)}${have(t)}</button>`).join(''):'';if(h!==potHtml)pots.innerHTML=potHtml=h},500);
V.food=()=>{const resale=view==='resale';return'<h2>🐟 Chợ Thực Phẩm</h2>'+tabs([['','🏪 Cửa hàng game'],['resale','🤝 Người chơi bán'],['sell','Đăng bán']])+(view==='sell'?
  (S.food.length?form('foodSell','Đăng bán',sel('item',S.food.map(f=>[f.kind+'_'+f.cooked,`${fname(f)} × ${f.qty}`]),'','Thức ăn đang có')+inp('qty','Số phần','number','1')+inp('price','Giá mỗi phần (VND)','number')):'<p>Bạn chưa có thức ăn để bán.</p>')
  :'<div class="grid">'+(resale?S.foodMarket.map(f=>`<div class="card">${fname(f)} × ${f.qty}<br><b>${fmt(f.price)} VND</b><br><small>Người bán: ${esc(f.shop)}</small>`+(f.mine?form('foodCancel','↩ Gỡ về','',{id:f.id}):form('foodBuy','Mua 1 phần','',{id:f.id,price:f.price}))+'</div>').join('')||'<p>Chưa có ai bán.</p>'
  :'<h3 style="grid-column:1/-1">🥩 Đồ ăn sống</h3>'+['fish','meat'].map(k=>`<div class="card">${fname({kind:k})}<br><b>${fmt(S.settings['price_'+k])} VND</b>${form('foodShopBuy','Mua 1 phần','',{kind:k,price:S.settings['price_'+k]})}</div>`).join(''))+'</div>')};
V.kitchen=()=>{const raw=S.food.filter(f=>!f.cooked);return`<h2>🍳 Bếp Tập Trung</h2><p>Mỗi phần nấu tốn ${fmt(S.settings.cook_fee)} VND.</p>`+(raw.map(f=>`<div class="card">${FN[f.kind]||'🐟 '+f.kind} sống × ${f.qty}${form('cook','Nấu 1 phần','',{kind:f.kind})}</div>`).join('')||'<p>Bạn không có đồ sống để nấu.</p>')};

V.events=()=>`<h2>🎁 Sự kiện</h2><div class="card"><b>Chào Mừng Tân Thủ</b><br>Theo dõi Fanpage của nhà phát hành. Thưởng 500.000 VND.${S.me.gifted?'<br>✅ Đã nhận':'<br><button id="fb">Mở Fanpage</button>'+form('giftClaim','Nhận thưởng')}</div>
<div class="card"><b>Tăng Cấp Nhận Quà</b><br>Mỗi mốc level 5, 10, ... 50 thưởng 50.000 VND.${form('levelGift','Nhận thưởng')}</div>
<div class="card"><b>Quà Mỗi Ngày</b><br>Ngẫu nhiên 1.000 - 100.000 VND, làm mới lúc 00h.${S.dailyDone?'<br>✅ Hôm nay đã nhận':form('daily','Nhận quà')}</div>`;
V.news=(ad)=>{ad=ad===true;const edit=n=>form('adminNews',n?'Lưu':'Đăng thông báo',inp('title','Tiêu đề','text',n?.title||'','maxlength="100" required')+area('body','Nội dung',n?.body||''),n?{id:n.id}:{});
  return'<h2>📢 Thông báo</h2>'+(ad?`<div class="card">${edit()}</div>`:'')+(S.news.map(n=>`<div class="card${ad?' rec':''}"><b>${esc(n.title)}</b><div class="desc">${esc(n.body)}</div>`+(ad?`<details><summary>Sửa / Xóa</summary>${edit(n)}${form('adminNews','🗑 Xóa','',{id:n.id,del:1})}</details>`:'')+'</div>').join('')||'<p>Chưa có thông báo.</p>')};

// Người chơi online và khung chat nổi (nằm ngoài render nên không mất chữ đang gõ)
const glide=o=>{const k=Math.min(1,(performance.now()-o.t0)/o.dur);o.sx=o.fx+(o.x-o.fx)*k;o.sy=o.fy+(o.y-o.fy)*k};
let others=new Map(),chatSeen=0,syncing=false;
const box2=document.body.appendChild(document.createElement('div'));
box2.style.cssText='position:fixed;left:12px;bottom:12px;top:auto;right:auto;z-index:15;width:min(460px,48vw);background:#000b;color:#fff;border-radius:12px;padding:6px;font-size:13px';box2.style.width='min(460px,48vw)';
box2.innerHTML='<button type="button" style="float:right;min-height:30px;padding:2px 9px">💬</button><div hidden><div style="height:120px;overflow-y:auto;overflow-wrap:anywhere;margin:4px 0"></div><div style="display:flex;gap:4px"><input maxlength="200" placeholder="Nhập tin nhắn" style="flex:1;min-width:0"><button type="button">Gửi</button></div></div>';
const [chatToggle,chatSend]=box2.querySelectorAll('button'),chatBody=chatToggle.nextElementSibling,chatLog=chatBody.firstChild,chatIn=box2.querySelector('input');
box2.onclick=e=>e.stopPropagation();box2.hidden=true;
chatToggle.onclick=()=>{chatBody.hidden=!chatBody.hidden;box2.style.width=chatBody.hidden?'min(460px,48vw)':'min(460px,48vw)';chatLog.scrollTop=chatLog.scrollHeight};
async function sendChat(){const text=chatIn.value.trim();if(!text)return;try{await api('chat',{key:uid(),text});chatIn.value=''}catch(x){say(x.message)}}
chatSend.onclick=sendChat;chatIn.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)sendChat()};
setInterval(async()=>{box2.hidden=!(token&&S?.me.name);if(box2.hidden||syncing)return;syncing=true;
  try{const r=await api('sync',{x:me.x,y:me.y,face:me.face,zone,seat:wantSeat,kind:myJob()?.kind,ride,gun:zone==='island'?held()?.label||'':'',dance:dancing,speed:Date.now()<boostEnd});
    if(wantSeat>=0&&r.seat!==wantSeat){say('Ghế này đã có người nằm');wantSeat=-1}taken=new Set(r.players.filter(p=>p.seat>=0).map(p=>p.seat));beasts=r.animals;if(r.fix&&!travelling){zone=r.fix.zone;me.x=r.fix.x;me.y=r.fix.y;wantSeat=-1}clockOff=r.now-performance.now();
    const T=performance.now();others=new Map(r.players.map(p=>{const o=others.get(p.id),sx=o?.sx??p.x,sy=o?.sy??p.y;return[p.id,{...p,fx:sx,fy:sy,sx,sy,t0:T,dur:Math.max(200,Math.min(700,T-(o?.t0??T-250)))*1.15}]}));
    const last=r.chat.at(-1)?.id||0;if(chatSeen)r.chat.filter(c=>c.id>chatSeen&&c.admin!==2).forEach(c=>bubbles.set(c.admin?'admin':c.name,{text:c.text,until:Date.now()+5000}));if(last!==chatSeen){chatSeen=last;chatLog.innerHTML=r.chat.map(c=>c.admin===2?`<div style="color:#ffd23f">🎉 ${esc(c.text)}</div>`:c.admin?`<div style="color:#ff4d4d"><b>ADMIN:</b> ${esc(c.text)}</div>`:`<div><b>${esc(c.name)}:</b> ${esc(c.text)}</div>`).join('');chatLog.scrollTop=chatLog.scrollHeight}
  }catch{}finally{syncing=false}},180);

// ----- Các vùng ngoài thành phố -----
let beasts=[],shot=null,zone='city',wantSeat=-1,taken=new Set(),travelling=false;
const SIZE={rural:[2000,1400],island:[3600,2460],beach:[1600,1350]};
let clockOff=Date.now()-performance.now();const shared=()=>performance.now()+clockOff;
const ZN={city:'Thành Phố',rural:'Nông Thôn',island:'Đảo Hoang',beach:'Bãi Biển'},STOPS=[[600,650,'bus','🚌'],[420,1385,'island','🚢']];
const SEATS=Array.from({length:20},(_,i)=>[150+(i%5)*310+(i%3)*30,520+Math.floor(i/5)*140]);
function travel(to,icon){travelling=true;wantSeat=-1;const o=document.body.appendChild(document.createElement('div'));o.style.cssText='position:fixed;inset:0;z-index:98;background:#123;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center';
  o.innerHTML=`<div style="font-size:80px">${icon}</div><p>Đang đến ${ZN[to]}…</p>`;o.firstChild.animate([{transform:'translateX(-60vw) scaleX(-1)'},{transform:'translateX(60vw) scaleX(-1)'}],{duration:2500});
  setTimeout(()=>{const from=zone;zone=to;const s=STOPS.find(p=>p[2]===(from==='island'?'island':'bus'));[me.x,me.y]=to==='city'?(s?[s[0],s[1]-20]:[740,720]):[200,to==='beach'?450:320];o.remove();travelling=false},2500)}
const stopSign=(x,y,label)=>{box(x-4,y-70,8,70,'#666',2);box(x-70,y-100,140,34,'#ffd23f',8,'#333',2);text(label,x,y-78,15)};
function scene(t,move,hideMe){const objs=[],add=(y,f)=>objs.push({y,f}),sea=zone==='beach'||zone==='island';
  box(0,0,...SIZE[zone],zone==='beach'?'#f6dfa0':zone==='island'?'#3f8f4a':'#9fd36a',0);
  if(sea){box(0,0,1600,zone==='beach'?380:150,'#3fb6e8',0);for(let i=0;i<12;i++){const x=(i*140+t*.02)%1600;line([[x,60+i%3*30],[x+40,60+i%3*30]],'#ffffffaa',4)}}
  if(zone==='rural'){for(let i=0;i<7;i++){const x=i*330+20,h=150+(i*53)%70;poly([[x-260,240],[x,240-h],[x+260,240]],i%2?'#6f9fb5':'#5b8c7a','#3d5f66',3);poly([[x-48,272-h],[x,240-h],[x+48,272-h],[x+18,262-h],[x,278-h],[x-20,262-h]],'#fff','#3d5f66',1)}box(250,830,260,180,'#c9a24a',8);box(640,830,260,180,'#6fae3e',8);box(1150,720,300,150,'#4aa8d8',60);text('🌾 🌾 🌾',380,930,34);text('🥬 🥕 🥬',770,930,34);
    for(let i=0;i<260;i++){const x=(i*613)%1980+10,y=200+(i*347)%1180;line([[x-6,y-8],[x,y],[x,y-12],[x,y],[x+6,y-8]],'#4f9a3a',2)}
    [260,480,700,920,1140,1360,1580,1800,300,1750,1900,1600].forEach((x,i)=>{const y=i<8?300+i%2*50:i<9?1200:600+(i-9)*230,X=i<8?x:i===8?x:x-20,c=['#e8b27a','#d8b44a','#8d8274','#f2e3c6'][i%4],h=60+i%3*20;
      add(y,()=>{box(X-65,y-h,130,h,c,4,'#333',3);poly([[X-80,y-h],[X,y-h-45-i%2*20],[X+80,y-h]],['#a4573d','#c9a24a','#66584a'][i%3],'#333',3);box(X-14,y-42,28,42,'#553',3);if(i%2)box(X+25,y-h+14,26,22,'#bfe6ff',3,'#333',2)})});
    [[560,560],[1000,650],[1520,780],[180,1100],[1100,1250],[1500,1150]].forEach(([x,y])=>add(y,()=>{poly([[x-45,y],[x-28,y-45],[x,y-62],[x+28,y-45],[x+45,y]],'#e0bd4f','#8a6d22',3);line([[x,y-62],[x,y-78]],'#8a6d22',4)}));
    for(let i=0;i<22;i++){const x=(i*457)%1900+60,y=520+(i*291)%840;if(i%2||y<760)add(y,()=>tree(x,y,t,i%3))}
    ['🐕','🐈','🐕','🐈','🐈'].forEach((a,i)=>{const x=300+i*340+Math.sin(shared()/2500+i)*140,y=560+i%3*190+Math.cos(shared()/3100+i)*50;add(y,()=>drawPet(x,y,{color:a==='🐈'?'#9a8a78':'#c98d52',cat:a==='🐈',name:''},Math.cos(shared()/2500+i)<0?-1:1))});
    [0,1,2].forEach(i=>{const x=400+i*500+Math.sin(shared()/4000+i*2)*250,y=580+i*90;add(y,()=>drawPerson({x,y,kind:'farmer',face:Math.cos(shared()/4000+i*2)<0?-1:1,moving:t,t,v:'walk',name:['Cô Ba','Chú Tư','Bác Năm'][i]}))});
    add(420,()=>text('🐖 🐄 🐓',1200,420,40));
    add(700,()=>drawPerson({x:1000,y:700,name:'NPC Nhiệm Vụ',kind:'farmer',face:-1,t}))}
  if(zone==='island'){const river=[[1900,200],[1850,700],[2300,1100],[2100,1700],[2500,2460]];line(river,'#d9c58a',130);line(river,'#3fb6e8',100);
    box(1800,150,200,170,'#777',30,'#444',4);box(1850,160,100,190,'#8fdcff',16);for(let i=0;i<8;i++){const y=170+(t*.15+i*24)%170;line([[1865+i%3*30,y],[1865+i%3*30,y+22]],'#fff',5)}dot(1900,345,26,'#ffffffbb');text('Thác Nước',1900,135,18);
    for(let i=0;i<190;i++){const x=(i*397)%3520+40,y=230+(i*233)%2190;if(Math.abs(x-2050)>330)add(y,()=>tree(x,y,t,i%3))}beasts.forEach(a=>add(a.y,()=>{beast(a.kind,a.x,a.y,a.id);if(a.hp<a.max){box(a.x-25,a.y-56,50,6,'#333',2);box(a.x-25,a.y-56,50*Math.max(0,a.hp)/a.max,6,'#e33',2)}}));
    add(9999,fx)}
  if(zone==='island')NPCS.forEach(([x,y,n])=>add(y,()=>drawPerson({x,y,name:n,kind:'farmer',face:1,t})));
  if(zone==='beach'){add(1320,()=>{g.save();g.translate(0,260);box(560,985,480,90,'#8e5bb5',14,'#2a1f40',4);box(560,975,480,30,'#c98d52',8,'#2a1f40',3);
      for(const x of [565,1015]){line([[x+10,975],[x+10,830]],'#555',8);box(x-8,935,36,42,'#222',6)}box(565,815,470,34,'#ff5a9e',10,'#2a1f40',3);text('🎶 SÂN KHẤU BIỂN 🎶',800,839,20);
      for(let i=0;i<12;i++)dot(590+i*38,858,7,['#ffd23f','#4fc3f7','#2ee65a'][(i+Math.floor(t/300))%3]);
      ['🎤','🎸','🥁','🎹'].forEach((ic,i)=>{const x=630+i*115,y=992-Math.abs(Math.sin(t/220+i*1.3))*16;drawPerson({x,y,kind:['office','chef','shipper','doctor'][i],face:Math.sin(t/600+i)<0?-1:1,moving:t,t,v:'walk',name:''});text(ic,x+22,y-34,30)});
      for(let i=0;i<6;i++){const k=(t/2500+i/6)%1;text(i%2?'♪':'♫',620+i*70+Math.sin(k*9)*14,900-k*130,26)}g.restore()})
    for(let k=0;k<3;k++){const y=378-k*34+Math.sin(t/700+k*2)*9;line(Array.from({length:41},(_,i)=>[i*40,y+Math.sin(i*.9+t/450+k)*7]),k?'#ffffff88':'#fff',k?3:9)}
    SEATS.forEach(([x,y],i)=>add(y-10,()=>{const u=x+52,v=y-62;line([[u,y+8],[u,v]],'#8b5a2b',5);for(let n=0;n<4;n++)poly([[u,v-24],[u-48+n*24,v+6],[u-24+n*24,v+6]],n%2?'#fff':'#ff5a5f','#7a2e33',1);
      line([[x-28,y+2],[x-32,y+16]],'#8b5a2b',5);line([[x+24,y+2],[x+28,y+16]],'#8b5a2b',5);box(x-36,y-10,72,14,'#c98d52',6,'#6b4423',2);poly([[x-36,y-8],[x-54,y-34],[x-42,y-38],[x-22,y-10]],'#c98d52','#6b4423',2);
      box(x-30,y-14,60,8,i===wantSeat||taken.has(i)?'#e2556b':'#4fc3f7',4);dot(x-40,y-27,7,'#fff')}))}
  add(230,()=>stopSign(120,sea?zone==='beach'?430:260:260,zone==='island'?'🚢 Về TP':'🚌 Về TP'));
  others.forEach(o=>{if(o.zone!==zone)return;glide(o);add(o.sy,()=>drawPerson({x:o.sx,y:o.sy,face:o.face,moving:0,t,v:'walk',kind:o.kind||undefined,name:o.name}))});
  if(!hideMe)add(me.y,()=>drawPerson({x:me.x,y:me.y,kind:myJob()?.kind,face:me.face,moving:move?t:0,t,v:zone==='island'||(zone==='city'&&me.x>BLACK.x-30&&me.x<BLACK.x+BLACK.w+30&&me.y<BLACK.y+BLACK.h+20)?'walk':ride,name:S.me.name+(wantSeat>=0?' 😎':''),mine:1}));
  objs.sort((a,b)=>a.y-b.y).forEach(o=>o.f())}
function drawZone(t,move){const d=devicePixelRatio||1,W=innerWidth,H=innerHeight,z=Math.max(W/1600,H/1100,.55),cx=Math.max(0,Math.min(SIZE[zone][0]-W/z,me.x-W/z/2)),cy=Math.max(0,Math.min(SIZE[zone][1]-H/z,me.y-H/z/2));
  g.setTransform(d*z,0,0,d*z,-cx*d*z,-cy*d*z);scene(t,move);near=null;let best=90;
  const test=(x,y,o)=>{const q=Math.hypot(me.x-x,me.y-y);if(q<best){best=q;near=o}};
  test(120,zone==='beach'?450:290,{id:'travel',to:'city',icon:zone==='island'?'🚢':'🚌',label:'Về Thành Phố'});
  if(zone==='rural')[[1000,700]].forEach(([x,y])=>test(x,y,{id:'work',label:'💼 Nói chuyện với NPC'}));
  if(zone==='island')NPCS.forEach(([x,y,n,what])=>test(x,y,{id:'gather',what,label:n}));
  if(zone==='beach')SEATS.forEach(([x,y],i)=>{if(!taken.has(i)&&wantSeat<0)test(x,y,{id:'seat',i,label:'Nằm'})});
  const s=curStep();if(s&&s.z===zone){text('⭐',s.p[0],s.p[1]-110,34);test(...s.p,{id:'go',label:'⭐ '+s.label})}
  const b=$('#act');b.hidden=!near;if(near&&b.textContent!==near.label)b.textContent=near.label}
const cam=document.body.appendChild(document.createElement('button'));cam.textContent='📸';cam.hidden=true;cam.style.cssText='position:fixed;right:16px;top:28%;z-index:40;font-size:24px';
cam.onclick=e=>{e.stopPropagation();const c=document.createElement('canvas');c.width=900;c.height=600;useCtx(c.getContext('2d'));const k=3.2;
  g.setTransform(k,0,0,k,450-Math.max(450/k,Math.min(1600-450/k,me.x))*k,300-Math.max(300/k,me.y-50)*k);scene(performance.now(),false);useCtx(mapCtx);
  const url=c.toDataURL('image/png'),o=document.body.appendChild(document.createElement('div'));o.style.cssText='position:fixed;inset:0;z-index:96;background:#000d;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center';o.onclick=ev=>ev.stopPropagation();
  o.innerHTML=`<img src="${url}" style="max-width:90vw;max-height:70vh;border:6px solid #fff;border-radius:8px"><div style="display:flex;gap:12px"><button type="button">Lưu Về Máy</button><button type="button">Hủy</button></div>`;
  const [save,cancel]=o.querySelectorAll('button');cancel.onclick=()=>o.remove();save.onclick=()=>{const a=document.createElement('a');a.href=url;a.download=`phodoi-selfie-${Date.now()}.png`;a.click();o.remove()}};
setInterval(()=>{cam.hidden=!(zone==='beach'&&S?.me.name&&!open)},300);

// ----- Săn bắn và Chợ Kín -----
const ICON={pig:'🐗',chicken:'🐓',rabbit:'🐇',bird:'🐦',mosquito:'🦟',snake:'🐍',tiger:'🐅'};
const hit=document.body.appendChild(document.createElement('button'));hit.textContent='👊🏻';hit.title='';
let gun=0,rapid=0;const stopFire=()=>clearInterval(rapid);
hit.onpointerdown=()=>{stopFire();fire();if(held()?.name.includes('Liên Thanh'))rapid=setInterval(fire,180)};['pointerup','pointercancel','pointerleave'].forEach(n=>hit.addEventListener(n,stopFire));const guns=()=>S.bag.filter(i=>i.kind==='weapon'&&i.dur>0),held=()=>{const i=guns().find(i=>i.id===gun)||guns()[0];return i&&{...i,label:i.name,name:canon(i.name)}};
const swap=document.body.appendChild(document.createElement('button'));swap.hidden=true;swap.style.cssText='position:fixed;right:170px;bottom:92px;z-index:40';
swap.onclick=()=>{const l=guns();if(l.length)gun=l[(l.findIndex(i=>i.id===held().id)+1)%l.length].id};hit.hidden=true;
hit.style.cssText='position:fixed;right:170px;bottom:24px;z-index:40;font-size:20px;padding:14px 18px';
hit.onclick=null;const fire=async()=>{const a=beasts.map(b=>({...b,d:Math.hypot(me.x-b.x,me.y-b.y)})).filter(b=>b.d<(melee(held()?.name)?100:280)&&b.max).sort((x,y)=>x.d-y.d)[0];if(!a)return say('Không có con vật nào trong tầm');me.face=a.x<me.x?-1:1;
  try{const r=await api('attack',{key:uid(),id:a.id,item:held()?.id||0});shot={x:a.x,y:a.y,t:performance.now()};if(r.killed){const n={pig:'Heo',chicken:'Gà',rabbit:'Thỏ',bird:'Chim',tiger:'Hổ',snake:'Rắn',mosquito:'Muỗi'}[r.killed];say(r.meat?`Săn được ${n}, +${r.meat} thịt`:r.reward?`Hạ được ${n}, thưởng ${fmt(r.reward)} VND`:`Đã hạ ${n}`);S=await api('state')}}catch(x){say(x.message)}};
setInterval(()=>{hit.hidden=swap.hidden=!(zone==='island'&&S?.me.name&&!open&&!S.me.hosp);$('#ride').hidden=zone==='island';
  if(!swap.hidden){const w=held();swap.textContent=w?`🔁 ${w.label} (${w.dur})`:'Chưa có vũ khí';hit.textContent=!w?'🏹':melee(w.name)?'🗡️':w.name.startsWith('Súng')?'🔫':'🏹'}},300);
V.market=()=>'<h2>🏚️ Chợ Kín</h2><p>Chỉ mua, không đăng bán. Số lượng dùng chung cho cả server.</p><div class="grid">'+S.weapons.filter(w=>!w.hidden).map(w=>`<div class="card">${pic({name:w.name,img:w.img})}<b>${esc(w.name)}</b><div class="desc">${esc(w.descr)}</div>${w.type==='weapon'?`Sát thương ${w.dmg} · Độ bền ${w.dur}<br>`:''}<b>${fmt(w.price)} VND</b><br><small>Còn ${w.qty}</small>${w.qty>0?form('buyWeapon','Mua','',{id:w.id,price:w.price}):'<div style="color:#c62828;border:3px solid #c62828;border-radius:8px;transform:rotate(-8deg);font-weight:800;margin:8px">TẠM HẾT</div>'}</div>`).join('')+'</div>';
const adminView=V.admin;V.admin=()=>view!=='listings'?adminView.call(V):'<h2>🏚️ Chợ Kín</h2><button data-s="" class="link">← Quản trị</button><div class="grid">'+'<div class="card"><b>➕ Thêm vũ khí</b>'+form('adminWeapon','Thêm',inp('name','Tên','text','')+area('descr','Mô tả','')+sel('cls',Object.entries(CANON),'pistol','Loại vũ khí')+inp('dmg','Sát thương','number',3)+inp('dur','Độ bền','number',50)+inp('price','Giá','number',1000000)+inp('qty','Số lượng','number',100)+file('Hình ảnh'),{add:1})+'</div>'+S.weapons.map(w=>`<div class="card rec"><b>${esc(w.name)}${w.hidden?' (đang ẩn)':''}</b>${pic({name:w.name,img:w.img})}`+form('adminWeapon','💾 Lưu',inp('name','Tên','text',w.name)+area('descr','Mô tả',w.descr)+inp('dur','Độ bền','number',w.dur)+inp('dmg','Sát thương','number',w.dmg)+inp('price','Giá','number',w.price)+inp('qty','Số lượng','number',w.qty)+file('Hình ảnh'),{id:w.id})+form('adminWeapon',w.hidden?'👁 Hiện':'🙈 Ẩn','',{id:w.id,toggle:1})+'</div>').join('')+'</div>';

// ----- NPC đảo, thi bằng lái, cài đặt -----
const NPCS=[[900,230,'🎣 Câu biển','fish']];
let exam=null;
V.school=()=>exam?`<h2>📝 Bài thi ${exam.type==='moto'?'xe máy':'ô tô'}</h2>`+exam.questions.map((q,i)=>`<div class="card"><b>Câu ${i+1}. ${esc(q.q)}</b>${q.o.map((o,k)=>`<label style="display:block"><input type="radio" name="q${i}" data-q="${i}" value="${k}" ${exam.pick[i]===k?'checked':''}> ${'ABCD'[k]}. ${esc(o)}</label>`).join('')}</div>`).join('')+'<button data-exam="done">Nộp bài</button>'
  :'<h2>🚦 Trường lái</h2>'+[['moto','Xe máy','5 câu, đúng từ 3'],['car','Ô tô','10 câu, đúng từ 7']].map(([k,n,r])=>`<div class="card"><b>Bằng ${n}</b><br>${r}. Lệ phí mỗi lần thi ${fmt(S.settings['fee_'+k])} VND.<br>${S.me[k]?'✅ Đã có bằng':`<button data-exam="${k}">Thi</button>`}</div>`).join('');
addEventListener('change',e=>{if(exam&&e.target.dataset.q)exam.pick[+e.target.dataset.q]=+e.target.value});
addEventListener('click',async e=>{const k=e.target.dataset?.exam;if(!k)return;e.stopPropagation();try{
  if(k==='done'){const r=await api('examSubmit',{key:uid(),answers:exam.pick});exam=null;say(`Đúng ${r.score}/${r.total}. ${r.passed?'Bạn đã đậu!':'Chưa đạt, hãy thi lại'}`)}
  else{const r=await api('examStart',{key:uid(),type:k});exam={type:k,questions:r.questions,pick:[]}}
  S=await api('state')}catch(x){say(x.message);exam=null}render()},true);
const pref=k=>{try{return localStorage.getItem('pd_'+k)==='1'}catch{return false}},setPref=(k,v)=>{try{localStorage.setItem('pd_'+k,v?'1':'0')}catch{}};
let audio,note=0;
function beep(f,len,vol){audio??=new AudioContext();const o=audio.createOscillator(),v=audio.createGain();o.frequency.value=f;v.gain.setValueAtTime(vol,audio.currentTime);v.gain.exponentialRampToValueAtTime(.001,audio.currentTime+len);o.connect(v).connect(audio.destination);o.start();o.stop(audio.currentTime+len)}
setInterval(()=>{if(pref('music')&&audio&&!document.hidden)beep([262,330,392,330,294,349,440,349][note++%8],.45,.04)},500);
addEventListener('pointerdown',e=>{if(pref('music')||pref('sfx'))audio??=new AudioContext();if(pref('sfx')&&e.target.tagName==='BUTTON')beep(660,.08,.08)},true);
addEventListener('change',e=>{const k=e.target.dataset?.pref;if(k){setPref(k,e.target.checked);audio??=new AudioContext();audio.resume()}});
const link=(u,n)=>`<p><a href="${esc(u)}" target="_blank" rel="noopener">${n}</a></p>`;
V.prefs=()=>'<h2>⚙️ Cài đặt game</h2><button type="button" data-t="out">🚪 Đăng xuất</button><div class="card">'+[['music','Nhạc nền'],['sfx','Tiếng hiệu ứng']].map(([k,n])=>`<label style="display:block"><input type="checkbox" data-pref="${k}" ${pref(k)?'checked':''}> ${n}</label>`).join('')+'</div><div class="card"><b>Điều khoản & dịch vụ</b><p>Tiền và vật phẩm trong game chỉ để giải trí, không quy đổi thành tiền thật. Không gian lận, không xúc phạm người khác khi chat. Tài khoản vi phạm có thể bị xoá.</p></div><div class="card"><b>Theo dõi nhà phát hành</b>'+link(S.settings.fanpage,'Facebook')+link(S.settings.youtube,'YouTube')+link(S.settings.tiktok,'TikTok')+'</div>';

// ----- Đếm ngược nhiệm vụ -----
const clock=document.body.appendChild(document.createElement('div'));clock.hidden=true;
clock.style.cssText='position:fixed;left:50%;top:110px;transform:translateX(-50%);z-index:45;background:#2a1f40;color:#fff;padding:6px 14px;border-radius:20px;font-weight:700;white-space:nowrap';
let seen=null,end=0,asking=false;
setInterval(async()=>{const t=S?.task;
  if(t&&t!==seen){seen=t;end=Date.now()+t.secs*1000}
  clock.hidden=!(t&&!t.special);
  if(!t){if(mission&&!busy){mission=null;open=false;Work.close();render()}return}
  if(t.special)return;
  const left=Math.max(0,Math.ceil((end-Date.now())/1000));
  clock.textContent=`⏱ ${Math.floor(left/60)}:${String(left%60).padStart(2,'0')}`;clock.style.background=left<=30?'#c62828':'#2a1f40';
  if(!left&&!asking){asking=true;try{S=await api('state');hud()}catch{}asking=false}},500);

// ----- Bảng dữ liệu cho trang Quản trị -----
const dtState={};
const el=(tag,html='')=>{const e=document.createElement(tag);e.innerHTML=html;return e};
function tables(){
  if(tab!=='admin'||view==='settings')return;
  const cards=[...document.querySelectorAll('.card.rec')].filter(c=>c.tagName==='DIV');
  if(cards.length){
    const fields=c=>[...(c.querySelector('form label')?.closest('form').querySelectorAll('label')||[])].filter(l=>!l.querySelector('[type=file]')&&!/^(Tên|Tiêu đề)/.test(l.textContent)).map(l=>{const i=l.querySelector('input,select,textarea');return[l.firstChild.textContent,i.tagName==='SELECT'?i.selectedOptions[0]?.text:i.value]});
    const t=el('table');t.style.minWidth='720px';t.innerHTML='<tr><th>Tên</th>'+fields(cards[0]).map(f=>`<th>${esc(f[0])}</th>`).join('')+'<th>Sửa / Xóa</th></tr>';
    const wrap=el('div');wrap.style.cssText='overflow-x:auto;grid-column:1/-1';wrap.append(t);cards[0].before(wrap);
    cards.forEach(c=>{const tr=t.insertRow(),first=tr.insertCell(),img=[...c.children].find(e=>!['B','FORM','DETAILS'].includes(e.tagName)&&(e.tagName==='IMG'||e.querySelector('img')));
      first.textContent=c.querySelector('b')?.textContent||'';if(img){img.style.maxWidth='48px';first.prepend(img)}
      fields(c).forEach(f=>tr.insertCell().textContent=f[1]);
      const d=el('details','<summary>Sửa</summary>');d.append(...c.querySelectorAll('form'));tr.insertCell().append(d);c.remove()})}
  document.querySelectorAll('table').forEach(t=>{
    if(t.dataset.dt||!t.rows[0]?.querySelector('th'))return;t.dataset.dt=1;
    const st=dtState[view]??={q:'',s:-1,d:1,p:0},rows=[...t.rows].slice(1),find=el('input'),pager=el('div'),box=t.parentNode;
    find.placeholder='🔍 Tìm trong bảng';find.value=st.q;box.before(find);box.after(pager);find.style.gridColumn=pager.style.gridColumn='1/-1';
    const val=r=>(r.cells[st.s]?.textContent||'').replace(/\.(?=\d{3})/g,'');
    const draw=()=>{const list=rows.filter(r=>[...r.cells].slice(0,-1).some(c=>c.textContent.toLowerCase().includes(st.q.toLowerCase())));
      if(st.s>=0)list.sort((a,b)=>st.d*val(a).localeCompare(val(b),'vi',{numeric:true}));
      const pages=Math.max(1,Math.ceil(list.length/10));st.p=Math.max(0,Math.min(st.p,pages-1));
      rows.forEach(r=>r.hidden=true);list.forEach((r,i)=>{r.parentNode.append(r);r.hidden=Math.floor(i/10)!==st.p});
      pager.innerHTML=`<button type="button">‹</button> Trang ${st.p+1}/${pages} · ${list.length} dòng <button type="button">›</button>`;
      const [prev,next]=pager.querySelectorAll('button');prev.onclick=()=>{st.p--;draw()};next.onclick=()=>{st.p++;draw()}};
    find.oninput=()=>{st.q=find.value;st.p=0;draw()};
    [...t.rows[0].cells].slice(0,-1).forEach((th,i)=>{th.style.cursor='pointer';th.title='Bấm để sắp xếp';th.onclick=()=>{st.d=st.s===i?-st.d:1;st.s=i;draw()}});
    draw()})}
const weaponAdmin=V.admin;
V.admin=()=>{const tabNews='<button data-s="news" class="link">📢 Quản lý thông báo</button>';
  return view==='news'?'<h2>📢 Thông báo</h2><button data-s="" class="link">← Quản trị</button><div class="grid">'+V.news(true)+'</div>':(view==='listings'?'':tabNews)+weaponAdmin()};
const baseRender=render;render=function(){baseRender();tables()};

const bubbles=new Map(),basePerson=drawPerson;
drawPerson=function(o){basePerson(o);const n=(o.name||'').replace(' 😎',''),b=bubbles.get(n);if(!b||Date.now()>b.until)return;
  const s=b.text.length>40?[...b.text].slice(0,38).join('')+'…':b.text,w=Math.min(320,[...s].length*8+20);box(o.x-w/2,o.y-165,w,28,'#fff',12,'#333',2);text(s,o.x,o.y-146,14)};

const workBase=V.work;
V.work=()=>{if(zone==='island'||zone==='beach')return`<h2>💼 Nhiệm vụ ${ZN[zone]}</h2><p>${zone==='island'?'Gặp NPC Hái dừa hoặc Câu biển để làm nhiệm vụ. Thú rừng thì săn tự do.':'Bãi Biển chỉ để nghỉ dưỡng, không có nhiệm vụ.'}</p>`;
  const rural=zone==='rural',here=j=>['farmer','fisher'].includes(j.kind)===rural,mine=myJob(),keep=[S.jobs,S.me.job,S.task];S.jobs=S.jobs.filter(here);
  const away=mine&&!here(mine);if(away){S.me.job=null;S.task=null}
  try{return(away?`<p>Nghề <b>${esc(mine.name)}</b> làm ở ${rural?'Thành Phố':'Nông Thôn'}.</p>`:'')+workBase.call(V)}finally{[S.jobs,S.me.job,S.task]=keep}};
const foodBase=V.food;V.food=()=>foodBase()+(view?'':'<h3>Món ăn</h3><div class="grid">'+Object.entries(S.dishes).map(([k,[hp,price]])=>`<div class="card">${FEMO[k]} <b>${k}</b><br>+${hp} ♥️ · ${fmt(price)} VND${form('foodShopBuy','Mua','',{kind:k,price})}</div>`).join('')+'</div>');
document.head.appendChild(document.createElement('style')).textContent=`label:has(>input[data-q]){display:flex!important;gap:10px;align-items:center;margin:8px 0;padding:10px 14px;border:2px solid #b7a6e8;border-radius:14px;cursor:pointer}
label:has(>input[data-q]:checked){background:#ffd23f;border-color:#2a1f40;color:#2a1f40}input[data-q]{width:18px!important;min-height:0!important;flex:none}
label:has(>input[data-pref]){display:flex!important;justify-content:space-between;flex-direction:row-reverse;align-items:center;padding:8px 0}
input[data-pref]{appearance:none;width:56px!important;height:30px;min-height:0!important;padding:0!important;border-radius:30px!important;background:radial-gradient(circle at 15px 50%,#fff 11px,transparent 12px) #aaa;cursor:pointer;flex:none}
input[data-pref]:checked{background:radial-gradient(circle at 39px 50%,#fff 11px,transparent 12px) #3bb273}`;

// ----- Trung Tâm Thông Tin: kiến trúc riêng -----
const baseBuilding=drawBuilding;
drawBuilding=function(b,t,fade){if(b.id!=='home')return baseBuilding(b,t,fade);const x=b.x,y=b.y;
  box(x-105,y-8,210,14,'#c9c9d6',4,'#333',2);box(x-90,y-135,180,130,'#3a6ea5',14,'#22314f',4);
  for(let i=0;i<4;i++)box(x-78+i*42,y-122,32,58,'#bfe6ff',5,'#22314f',2);box(x-100,y-150,200,22,'#22314f',10);
  box(x-24,y-52,48,48,'#bfe6ff',5,'#22314f',3);line([[x,y-52],[x,y-4]],'#22314f',3);
  dot(x,y-175,24,'#ffd23f');text('ℹ️',x,y-166,28);text(b.name,x,y+24,15)};

// ----- Sàn giao dịch -----
let pair=null,side='buy';
function chart(h){const c=[];for(let i=0;i<h.length;i+=4){const s=h.slice(i,i+4),o=i?h[i-1]:s[0];c.push([o,Math.max(o,...s),Math.min(o,...s),s.at(-1)])}
  const hi=Math.max(...c.map(k=>k[1])),lo=Math.min(...c.map(k=>k[2])),Y=v=>10+(hi-v)/(hi-lo||1)*160,w=320/c.length;
  return`<svg viewBox="0 0 380 180" style="width:100%">${[0,1,2,3].map(i=>{const v=hi-(hi-lo)*i/3;return`<line x1="0" x2="320" y1="${Y(v)}" y2="${Y(v)}" stroke="#2b3139"/><text x="324" y="${Y(v)+3}" fill="#848e9c" font-size="10">${fmt(Math.round(v))}</text>`}).join('')}`+
    c.map(([o,h2,l,cl],i)=>{const col=cl>=o?'#0ecb81':'#f6465d',x=i*w+w/2;return`<line x1="${x}" x2="${x}" y1="${Y(h2)}" y2="${Y(l)}" stroke="${col}"/><rect x="${x-w*.35}" width="${w*.7}" y="${Y(Math.max(o,cl))}" height="${Math.max(1,Math.abs(Y(o)-Y(cl)))}" fill="${col}"/>`}).join('')+'</svg>'}
const change=h=>{const p=(h.at(-1)/h[0]-1)*100;return`<b style="color:${p>=0?'#0ecb81':'#f6465d'}">${p>=0?'+':''}${p.toFixed(2)}%</b>`};
const owned=c=>S.holdings.find(y=>y.code===c)?.qty||0;
function market(){const h=S.hist[pair];return`<div style="font-size:13px;color:#848e9c">${pair}/VND</div><div style="font-size:26px;font-weight:800">${fmt(h.at(-1))} ${change(h)}</div><div style="font-size:12px;color:#848e9c">Cao ${fmt(Math.max(...h))} · Thấp ${fmt(Math.min(...h))} · Đang giữ ${fmt(owned(pair))}</div>${chart(h)}`}
V.stocks=()=>{pair=S.stocks.some(s=>s.code===pair)?pair:S.stocks[0].code;const b='style="flex:1;margin:0;min-height:38px;',buy=side==='buy';
  return'<h2>📈 Sàn giao dịch</h2><div style="background:#0b0e11;color:#eaecef;border-radius:14px;padding:12px;grid-column:1/-1">'+
  `<div style="display:flex;gap:6px;overflow-x:auto;margin-bottom:8px">${S.stocks.map(s=>`<button type="button" data-cx="pair:${s.code}" ${b}background:${s.code===pair?'#2b3139':'transparent'};color:#eaecef;border-color:#2b3139">${s.code}<br><small>${change(S.hist[s.code])}</small></button>`).join('')}</div><div id="cx">${market()}</div>`+
  `<div style="display:flex;gap:6px">${[['buy','Mua','#0ecb81'],['sell','Bán','#f6465d']].map(([k,l,col])=>`<button type="button" data-cx="side:${k}" ${b}background:${side===k?col:'#2b3139'};color:#fff">${l}</button>`).join('')}</div>`+
  `<input id="cxq" type="number" min="1" placeholder="Số lượng" style="width:100%;margin:8px 0"><div style="display:flex;gap:6px">${[25,50,75,100].map(n=>`<button type="button" data-cx="pct:${n}" ${b}background:#2b3139;color:#eaecef">${n}%</button>`).join('')}</div>`+
  `<button type="button" data-cx="go:1" style="width:100%;background:${buy?'#0ecb81':'#f6465d'};color:#fff">${buy?'Mua':'Bán'} ${pair}</button></div>`};
addEventListener('click',async e=>{const d=e.target.closest?.('[data-cx]')?.dataset.cx;if(!d)return;e.stopPropagation();const [k,v]=d.split(':'),q=$('#cxq');
  if(k==='pct'){q.value=Math.min(1e9,Math.floor((side==='buy'?S.me.vnd/S.hist[pair].at(-1):owned(pair))*v/100));return}
  if(k==='pair')pair=v;else if(k==='side')side=v;else try{await api('stock',{key:uid(),code:pair,side,qty:+q.value});S=await api('state');say('Khớp lệnh thành công');hud()}catch(x){return say(x.message)}render()},true);
setInterval(()=>{const c=$('#cx');if(c&&S?.hist?.[pair])c.innerHTML=market()},3000);

// ----- Hướng dẫn tân thủ (đến Lv3) -----
const guide=document.body.appendChild(document.createElement('div'));guide.hidden=true;
guide.style.cssText='position:fixed;left:8px;top:80px;z-index:60;width:min(220px,40vw);background:#fff8e7;color:#2a1f40;border:3px solid #2a1f40;border-radius:16px;padding:12px;font-size:14px';
const INTRO=['Chào mừng bạn đến City of Life! Kéo cần tròn để đi, bấm nút góc phải để vào nhà hoặc nói chuyện.','Góc trên là tiền 💵 và thể lực ♥️. Thể lực thấp thì mua đồ ăn ở Chợ Thực Phẩm.','Menu có Nhiệm vụ, Túi đồ, Sự kiện. Trạm xe bus đi Nông Thôn, Bãi Biển; bến tàu ra Đảo Hoang.','Làm xong 2 nhiệm vụ để đạt Level 3 nhé!'];
let intro=0,shown='';
setInterval(()=>{const m=S?.me;let skip=false;try{skip=!!localStorage.getItem('pd_skip_'+m?.name)}catch{}
  if(skip||!m?.name||m.level>=3||open||m.hosp){guide.hidden=true;return}
  const job=myJob(),done=(()=>{try{return localStorage.getItem('pd_intro_'+m.name)}catch{return intro>=INTRO.length}})();let msg,to,label='Đưa tôi đến';
  if(!S.dailyDone){msg='Trước tiên hãy nhận Quà Mỗi Ngày ở mục Sự kiện.';to='events'}
  else if(!done&&intro<INTRO.length){msg=INTRO[intro];to='next';label='Tiếp'}
  else if(S.task)msg='Đi theo ⭐ trên bản đồ rồi bấm nút để làm từng bước.';
  else if(!job){msg='Vào Trung Tâm Nhiệm Vụ và chọn một nghề.';to='work'}
  else if(!S.bag.some(i=>i.kind===job.kind&&i.dur>0)){if(!m.gifted&&m.vnd<500000){msg='Bạn cần đồ nghề. Nhận quà tân thủ ở mục Sự kiện trước.';to='events'}else{msg='Mua đồ nghề cho nghề của bạn ở Chợ Đồ Nghề.';to='tools'}}
  else{msg='Bấm nhận nhiệm vụ để bắt đầu.';to='work'}
  const html=`<b>🧭 Hướng dẫn · Lv ${m.level}/3</b><p>${msg}</p>${to?`<button type="button" data-guide="${to}">${label}</button>`:''} <button type="button" data-guide="skip">Bỏ qua hướng dẫn</button>`;
  guide.hidden=false;if(html!==shown)guide.innerHTML=shown=html},500);
addEventListener('click',e=>{const g2=e.target.dataset?.guide;if(!g2)return;e.stopPropagation();
  if(g2==='skip'){try{localStorage.setItem('pd_skip_'+S.me.name,'1')}catch{}guide.hidden=true;return}
  if(g2!=='next')return go(g2);if(++intro>=INTRO.length)try{localStorage.setItem('pd_intro_'+S.me.name,'1')}catch{}},true);

const armed=drawPerson;
drawPerson=function(o){const p=o.mine?{gun:zone==='island'?held()?.label:'',dance:dancing,pet:S.pets?.filter(x=>x.shown).map(x=>({color:S.breeds[x.breed][1],cat:x.breed.startsWith('Mèo'),name:x.name||x.breed}))[0],power:Date.now()<powerEnd,speed:Date.now()<boostEnd,gold:Date.now()<goldEnd}:[...others.values()].find(q=>q.name===o.name)||{};
  [[p.power,'#ff3b30',0],[p.speed,'#2ee65a',9],[p.gold,'#ffc400',18]].forEach(([on,col,r])=>{if(!on)return;const t=performance.now()/70;for(let i=0;i<9;i++){const x=o.x-32-r+i*(8+r/4),h=75+r+Math.sin(t+i*2)*18;poly([[x-7,o.y],[x+Math.sin(t+i)*5,o.y-h],[x+7,o.y]],col+'77',col,2)}});
  if(zone==='beach'&&(o.mine?wantSeat>=0:p.seat>=0)){g.save();g.translate(o.x+28,o.y-12);g.rotate(-Math.PI/2);g.scale(.8,.8);basePerson({...o,x:0,y:0,moving:0,v:'walk',name:''});g.restore();text(o.name.replace(' 😎',''),o.x,o.y-66,14);return}
  armed(o);if(!p.gun)return;const f=o.face<0?-1:1,x=o.x+f*18,y=o.y-36;
  const art=S.weapons?.find(w=>w.name===p.gun)?.img;
  if(art){if(g.canvas===cv)holdImage(o,art,x,y,f);return}
  const gun2=canon(p.gun);
  if(gun2.includes('B41')){box(Math.min(x,x+f*40)-4,y-12,48,12,'#4b6b3a',4,'#000',2);poly([[x+f*44,y-14],[x+f*60,y-6],[x+f*44,y+2]],'#c0392b','#000',1);box(x-3,y,8,14,'#5a3b20',2);return}
  if(melee(gun2)){const L=gun2.includes('Dao')?22:46;line([[x,y],[x+f*L*.75,y-L*.75]],'#d7dde6',gun2.includes('Dao')?6:8);line([[x-6,y-8],[x+8,y+6]],'#c9962c',5);line([[x,y],[x-f*8,y+8]],'#5a3b20',6);return}
  if(gun2.includes('Cung')){line([[x,y-22],[x+f*13,y-11],[x+f*16,y],[x+f*13,y+11],[x,y+22]],'#8b5a2b',5);line([[x,y-22],[x,y+22]],'#eee',1)}
  else{const L=gun2.includes('ngắn')?16:34;box(Math.min(x,x+f*L),y-6,L,9,'#333a45',3,'#000',1);box(x-3,y,8,13,'#5a3b20',2);if(gun2.includes('Liên'))box(x+f*8-4,y+2,9,16,'#222',2)}};
const held3=new Map();
function holdImage(o,id,x,y,f){const key=o.mine?'me':o.name;let h=held3.get(key);if(!h){h={el:document.createElement('img'),t:0};h.el.style.cssText='position:fixed;left:0;top:0;pointer-events:none;object-fit:contain;transform-origin:center';cv.after(h.el);held3.set(key,h)}
  const src='/img/'+id;if(h.el.getAttribute('src')!==src)h.el.src=src;const m=g.getTransform(),d=devicePixelRatio||1,w=52*m.a/d;h.t=performance.now();
  h.el.style.width=h.el.style.height=w+'px';h.el.style.transform=`translate(${(m.a*(x+f*10)+m.e)/d-w/2}px,${(m.d*y+m.f)/d-w/2}px) scaleX(${f})`;h.el.hidden=false}
setInterval(()=>{for(const h of held3.values())if(performance.now()-h.t>150)h.el.hidden=true},100);
function fx(){if(!shot)return;const k=(performance.now()-shot.t)/220;if(k>1)return;const x0=me.x+me.face*30,y0=me.y-36,dx=shot.x-x0,dy=shot.y-15-y0,at=j=>[x0+dx*j,y0+dy*j],d=Math.hypot(dx,dy)||1;
  if(melee(held()?.name)){const c=me.face<0?Math.PI:0;for(let i=0;i<8;i++){const a=c-1.1+i*.28*Math.min(1,k*2),b=a+.3;line([[me.x+Math.cos(a)*62,me.y-36+Math.sin(a)*62],[me.x+Math.cos(b)*62,me.y-36+Math.sin(b)*62]],'#ffffffdd',7)}}
  else if(held()?.name.includes('Cung')){line([at(Math.max(0,k-30/d)),at(k)],'#8b5a2b',4);dot(...at(k),5,'#ddd')}
  else{line([at(Math.max(0,k-.25)),at(k)],'#ffd23f',5);dot(...at(k),4,'#fff');if(k<.4)dot(x0,y0,11,'#ffb300cc')}
  if(k>.7&&held()?.name.includes('B41')){dot(shot.x,shot.y-15,70*k,'#ff8c0099');dot(shot.x,shot.y-15,36*k,'#ffe066')}else if(k>.85)dot(shot.x,shot.y-15,18*k,'#ff6b3588')}

const turn=document.body.appendChild(document.createElement('div'));turn.id='turn';turn.innerHTML='<div style="font-size:70px">📱↻</div><p>Hãy xoay ngang điện thoại để chơi</p><button type="button">Toàn màn hình ngang</button>';
turn.querySelector('button').onclick=async e=>{e.stopPropagation();try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch{say('Hãy bật tự xoay và xoay ngang máy')}};
document.head.appendChild(document.createElement('style')).textContent='#turn{display:none;position:fixed;inset:0;z-index:200;background:#2a1f40;color:#fff;flex-direction:column;align-items:center;justify-content:center;text-align:center}@media (orientation:portrait) and (pointer:coarse){#turn{display:flex}}';

let angling=false;
function fishing(){if(angling)return;if(!S.bag.some(i=>i.kind==='fisher'&&i.dur>0))return say('Bạn cần có cần câu');angling=true;
  const o=document.body.appendChild(document.createElement('div'));o.style.cssText='position:fixed;inset:0;z-index:96;background:#000a;display:flex;flex-direction:column;gap:8px;align-items:center;justify-content:center';o.onclick=e=>e.stopPropagation();
  o.innerHTML='<svg viewBox="0 0 300 180" style="width:min(90vw,520px);max-height:68vh;background:#bfe6ff;border-radius:16px"><circle cx="262" cy="42" r="16" fill="#ffd93b"/><g fill="#fff"><ellipse cx="66" cy="40" rx="22" ry="9"/><ellipse cx="84" cy="36" rx="15" ry="11"/><ellipse cx="205" cy="58" rx="24" ry="8"/></g><path d="M150 112Q190 82 232 112Z" fill="#57a86b"/><rect y="110" width="300" height="70" fill="#2e9fd6"/><rect y="140" width="300" height="40" fill="#2387bd"/><path d="M80 126q10-6 20 0t20 0M170 150q10-6 20 0t20 0M240 130q10-6 20 0t20 0M110 165q10-6 20 0t20 0" stroke="#bfe9ff" stroke-width="2" fill="none"/><g stroke="#6b4423" stroke-width="7"><path d="M14 108V165M58 108V165"/></g><rect y="102" width="72" height="10" rx="3" fill="#c98d52" stroke="#6b4423" stroke-width="2"/><g stroke="#2a1f40" stroke-width="2"><path d="M26 102V84H42V102" fill="#3d5a80"/><rect x="22" y="60" width="24" height="28" rx="8" fill="#ff8a3d"/><circle cx="34" cy="50" r="11" fill="#ffd2a8"/><path d="M18 44H50L34 30Z" fill="#f2d07e"/><path d="M42 70L50 82" stroke="#ffd2a8" stroke-width="6"/></g><path class="rod" stroke="#5a3b20" stroke-width="4" fill="none"/><path class="ln" stroke="#fff" fill="none"/><circle class="bob" r="5" fill="#e33"/><text class="f" font-size="34" text-anchor="middle"></text><text class="msg" x="150" y="22" text-anchor="middle" font-size="14" font-weight="700"></text><rect class="bar" x="90" y="32" height="8" rx="4" width="0" fill="#3bb273"/></svg><div style="display:flex;gap:10px"><button type="button" style="font-size:18px;min-width:170px"></button><button type="button">✕</button></div>';
  const q=c=>o.querySelector('.'+c),[act,close]=o.querySelectorAll('button'),msg=m=>q('msg').textContent=m;
  let state,since,biteAt,taps,result,timer;
  const set=(s,m,label)=>{state=s;since=performance.now();if(m!==null)msg(m);if(label)act.textContent=label;act.disabled=s==='busy'};
  const draw=()=>{const k=Math.min(1,(performance.now()-since)/800),t=performance.now();let tip=[120,40],x=130,y=55,line=true;
    if(state==='cast'){x=130+90*k;y=55+50*k-Math.sin(k*Math.PI)*30;if(k>=1){biteAt=t+1500+Math.random()*3500;set('wait','Chờ cá cắn câu…','🎣 Giật cần')}}
    else if(state==='wait'){x=220;y=105+Math.sin(t/250)*2;if(t>biteAt){taps=0;set('bite','❗ Cá cắn! Bấm liên tục để kéo!','💪 Giật cần!')}}
    else if(state==='bite'){tip=[105,30];x=220-taps*12+(Math.random()*6-3);y=112+Math.random()*6;if(t-since>6000)set('idle','Cá chạy mất rồi!','🪱 Thả mồi')}
    else if(state==='busy'){tip=[100,28];x=110;y=95}
    else if(state==='done'){tip=[105,30];line=false;if(result){q('f').setAttribute('x',150);q('f').setAttribute('y',120-60*Math.sin(Math.min(1,k)*Math.PI/2))}}
    else{y=65}
    q('rod').setAttribute('d',`M48 82L${tip}`);q('bar').setAttribute('width',state==='bite'?taps*15:0);
    if(line){q('ln').setAttribute('d',`M${tip}Q${x} ${y-35} ${x} ${y}`);q('bob').setAttribute('cx',x);q('bob').setAttribute('cy',y)}
    else if(!result){q('ln').setAttribute('d',`M${tip}Q130 ${60+k*20} ${135-k*15} ${80+k*30}`);q('bob').setAttribute('cx',220);q('bob').setAttribute('cy',105+k*60)}
    else{q('ln').setAttribute('d',`M${tip}L150 ${120-60*k}`);q('bob').setAttribute('cx',150);q('bob').setAttribute('cy',120-60*k)}};
  const land=async()=>{set('busy','Đang kéo lên…');try{const r=await api('gather',{key:uid(),what:'fish'});result=!r.text.startsWith('Đứt');q('f').textContent=result?'🐟':'💥';if(!result){q('f').setAttribute('x',135);q('f').setAttribute('y',80)}set('done',result?r.text:'Đứt dây mất rồi!','🪱 Thả mồi');S=await api('state')}catch(x){set('idle',x.message,'🪱 Thả mồi')}};
  const early=async()=>{set('busy','Bạn giật sớm quá!');try{await api('gather',{key:uid(),what:'fish',early:true});S=await api('state');set('idle','Bạn giật sớm quá!','🪱 Thả mồi')}catch(x){set('idle',x.message,'🪱 Thả mồi')}};
  act.onclick=()=>{if(state==='idle'||state==='done'){q('f').textContent='';set('cast','Thả mồi…','…')}else if(state==='wait')early();else if(state==='bite'&&++taps>=8)land()};
  close.onclick=()=>{clearInterval(timer);o.remove();angling=false};
  set('idle','Bấm Thả mồi để bắt đầu','🪱 Thả mồi');timer=setInterval(draw,40)}

document.head.appendChild(document.createElement('style')).textContent='#nav>button,#turn~* [data-none]{min-height:34px!important;padding:2px 10px!important;font-size:13px!important}';
box2.style.background='transparent';box2.style.padding='0';box2.style.width='min(460px,48vw)';chatToggle.style.cssText='float:right;min-height:34px;padding:2px 9px;font-size:13px;margin:0';chatBody.style.cssText='background:#000c;border-radius:10px;padding:6px;clear:both';document.head.appendChild(document.createElement('style')).textContent='@media(max-width:600px){#msg{bottom:104px!important}#turn~*{} } @media(max-width:600px){body>button[style*=\"position:fixed\"]{}}';

// ----- Bạn bè -----
const fb=document.body.appendChild(document.createElement('button'));fb.textContent='👥 Bạn bè 1';fb.hidden=true;fb.style.cssText='position:fixed;left:min(490px,calc(48vw + 24px));bottom:12px;z-index:16;min-height:34px;padding:2px 9px;font-size:13px;margin:0';
const fw=document.body.appendChild(document.createElement('div'));fw.hidden=true;fw.onclick=e=>e.stopPropagation();fw.style.cssText='position:fixed;inset:48px 8px 8px auto;width:min(360px,94vw);z-index:80;background:#fff8e7;color:#2a1f40;border:3px solid #2a1f40;border-radius:18px;padding:10px;display:flex;flex-direction:column;gap:6px';
fw.innerHTML='<div style="order:-2;display:flex;gap:6px;align-items:center"><b style="flex:1"></b><button type="button" title="Danh sách">←</button><button type="button">✕</button></div><div style="overflow-y:auto;flex:1;order:0"></div><div style="display:flex;gap:6px;align-items:center"><input maxlength="200" style="flex:1;min-width:0;margin:0"><button type="button">➤</button><button type="button">🎁</button></div><div hidden style="position:absolute;inset:auto 10px 70px 10px;background:#fff;border:3px solid #ff6fae;border-radius:16px;padding:10px"><b>🎁 Tặng quà</b><label>Quà cần tặng<select></select></label><label>Số lượng<input type="number" min="1" value="1"></label><button type="button">Tặng</button> <button type="button">Hủy</button></div>';
const [head,fList,foot,form2]=fw.children,[fTitle,fBack,fClose]=head.children,[fIn,fSend,fGift]=foot.children,gSel=form2.querySelector('select'),gQty=form2.querySelector('input'),[gOk,gNo]=form2.querySelectorAll('button');
let fWith=0,fLimit=40,fData={friends:[],found:[],pm:[]},fHtml='';
const btn=(a,id,l)=>`<button type="button" data-f="${a}:${id}" style="min-height:30px;padding:2px 8px;font-size:13px">${l}</button>`;
const two=n=>String(n).padStart(2,'0'),DAYS=['Chủ Nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
function chatHtml(){let last='';return fData.pm.map(m=>{let sep='',time='';if(m.at){const d=new Date(m.at*1000),day=`${DAYS[d.getDay()]}, ${two(d.getDate())}/${two(d.getMonth()+1)}/${d.getFullYear()}`;if(day!==last){sep=`<div style="text-align:center;font-size:12px;color:#777;margin:10px 0">${day}</div>`;last=day}time=`<div style="font-size:10px;color:#888">${two(d.getHours())}:${two(d.getMinutes())}</div>`}
  return sep+`<div style="text-align:${m.mine?'right':'left'};margin:4px"><span style="display:inline-block;max-width:80%;text-align:left;background:${m.mine?'#7b4fe0':'#fff'};color:${m.mine?'#fff':'#2a1f40'};border-radius:16px;padding:6px 12px;overflow-wrap:anywhere">${esc(m.text)}</span>${time}</div>`}).join('')||'<p style="text-align:center">Hãy gửi lời chào!</p>'}
function fDraw(){const f=fData.friends.find(x=>x.id===fWith);if(!f?.ok)fWith=0;fTitle.textContent=fWith?f.name:'👥 Bạn bè';fIn.placeholder=fWith?'Nhập tin nhắn':'🔍 Tìm theo tên';fBack.hidden=fSend.hidden=fGift.hidden=!fWith;foot.style.order=fWith?1:-1;if(!fWith)form2.hidden=true;
  const h=fWith?chatHtml():fData.found.map(x=>`<div>${esc(x.name)} ${fData.friends.some(y=>y.id===x.id)?'✔':btn('add',x.id,'➕ Kết bạn')}</div>`).join('')+fData.friends.map(x=>`<div style="background:#fff;border-radius:12px;padding:6px;margin:4px 0"><b>${x.online?'🟢':'⚪'} ${esc(x.name)}</b> ${x.ok?`${x.level?'💖 Cấp '+x.level:''} <small>${x.n} tin</small>${x.unread?` <b style="color:#c62828">(${x.unread} mới)</b>`:''}<br>${x.pos?`<small>📍 ${ZN[x.pos.zone]} (${x.pos.x}, ${x.pos.y})</small><br>`:''}${btn('open',x.id,'💬 Nhắn')} ${btn('del',x.id,'Xóa bạn')}`:x.incoming?`mời bạn<br>${btn('accept',x.id,'✔ Đồng ý')} ${btn('del',x.id,'Từ chối')}`:'<small>đang chờ đồng ý</small>'}</div>`).join('')||'<p>Gõ tên để tìm và kết bạn.</p>';
  if(h===fHtml)return;const fromEnd=fList.scrollHeight-fList.scrollTop,atEnd=fromEnd-fList.clientHeight<30,first=!fHtml;fList.innerHTML=fHtml=h;
  if(fWith)fList.scrollTop=first||atEnd?fList.scrollHeight:fList.scrollHeight-fromEnd}
let fBusy=false;async function fLoad(){if(fBusy||!token||!S?.me.name)return;fBusy=true;const asked=fWith;try{const r=await api('social',{q:fWith?'':fIn.value,with:fWith,limit:fLimit});if(asked===fWith){fData=r;const n=r.friends.reduce((a,x)=>a+x.unread+(x.incoming?1:0),0);fb.textContent=n?'👥 Bạn bè 2'+n:'👥 Bạn bè 3';if(!fw.hidden)fDraw()}}catch{}fBusy=false;if(asked!==fWith)fLoad()}
fList.onscroll=()=>{if(fWith&&fList.scrollTop<20&&fData.pm.length>=fLimit){fLimit+=40;fLoad()}};
const send=async()=>{const text=fIn.value.trim();if(!fWith||!text)return;try{await api('pm',{key:uid(),id:fWith,text});fIn.value='';fList.scrollTop=fList.scrollHeight;fLoad()}catch(x){say(x.message)}};
fSend.onclick=send;
fGift.onclick=()=>{const f=fData.friends.find(x=>x.id===fWith);if(!f)return;if(f.level<1)return say(`Chưa Đủ Điều Kiện Để Tặng Quà, Bạn Và ${f.name} Phải Trở Thành Bạn Thân Cấp 1`);
  const bag={};for(const i of S.bag)(bag[i.name]??={id:i.id,n:0}).n++;
  const list=[...Object.entries(bag).map(([n,v])=>['inv:'+v.id,`${n} (có ${v.n})`]),...S.food.map(i=>[`food:${i.kind}:${i.cooked}`,`${fname(i)} (có ${i.qty})`]),...S.cards.map(i=>['card:'+i.type,`${ITEM[i.type]} (có ${i.qty})`])];
  if(!list.length)return say('Túi đồ đang trống');gSel.innerHTML=opts(list,'');gQty.value=1;form2.hidden=false};
gNo.onclick=()=>form2.hidden=true;
gOk.onclick=async()=>{try{await api('gift',{key:uid(),id:fWith,item:gSel.value,qty:+gQty.value});form2.hidden=true;say('Đã tặng quà');S=await api('state')}catch(x){say(x.message)}};
fBack.onclick=()=>{fWith=0;fIn.value='';fHtml='';form2.hidden=true;fDraw();fLoad()};
fb.onclick=e=>{e.stopPropagation();fw.hidden=!fw.hidden;fLoad()};fClose.onclick=()=>fw.hidden=true;fIn.oninput=()=>{if(!fWith)fLoad()};
fIn.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)send()};
fw.addEventListener('click',async e=>{const d=e.target.dataset.f;if(!d)return;const [a,i]=d.split(':'),id=+i;
  if(a==='open'){fWith=id;fLimit=40;fIn.value='';fHtml='';fData.pm=[];return fLoad()}
  if(a==='del'&&!confirm('Xóa người này khỏi danh sách?'))return;
  try{await api({add:'friendAdd',accept:'friendAccept',del:'friendRemove'}[a],{key:uid(),id});fLoad()}catch(x){say(x.message)}});
$('#msg').style.zIndex=300;
setInterval(()=>{fb.hidden=!(token&&S?.me.name);if(fb.hidden)fw.hidden=true},500);setInterval(fLoad,3000);

// ----- Giao diện tươi vui cho trẻ em -----
document.head.appendChild(document.createElement('style')).textContent=`button{transition:transform .12s,filter .12s;touch-action:manipulation}button:hover{filter:brightness(1.08)}button:active{transform:scale(.92)}
.card{border:3px solid #ffd23f!important;border-radius:22px!important;box-shadow:0 5px 0 #f0c14b55!important}.grid>.card:nth-child(3n+2){border-color:#6fd3ff!important}.grid>.card:nth-child(3n){border-color:#ff9ec2!important}
.grid h2,h2{background:linear-gradient(90deg,#7b4fe0,#ff6fae)!important;color:#fff!important;text-shadow:0 2px 0 #0004}input,select,textarea{border-radius:16px!important}
.pic{font-size:44px}@media (prefers-reduced-motion:reduce){button{transition:none}}`;

const hs={q:'',k:3,d:-1,p:0};
function lotRows(){const rows=S.lots.map(l=>[l.code,l.qty,l.price,l.at]);
  for(const h of S.holdings){const rest=h.qty-S.lots.filter(l=>l.code===h.code).reduce((a,l)=>a+l.qty,0);if(rest>0)rows.push([h.code,rest,0,0])}
  return rows.map(r=>[...r,r[2]?((S.hist[r[0]]?.at(-1)??r[2])/r[2]-1)*100:null])}
function lotTable(){const list=lotRows().filter(r=>r[0].toLowerCase().includes(hs.q.toLowerCase())).sort((a,b)=>hs.d*(typeof a[hs.k]==='string'?a[hs.k].localeCompare(b[hs.k]):(a[hs.k]??-1e18)-(b[hs.k]??-1e18))),pages=Math.max(1,Math.ceil(list.length/8));hs.p=Math.min(hs.p,pages-1);
  const td='style="padding:7px 5px;border-bottom:1px solid #2b3139;text-align:right;white-space:nowrap"';
  return`<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px"><tr>${['Cổ phiếu','Số lượng','Giá mua','Thời gian','Lời/Lỗ'].map((n,i)=>`<th ${td} data-hs="${i}">${n}${hs.k===i?hs.d>0?' ▲':' ▼':''}</th>`).join('')}</tr>${list.slice(hs.p*8,hs.p*8+8).map(([c,n,p,at,g2])=>`<tr><td ${td}><b>${c}</b></td><td ${td}>${fmt(n)}</td><td ${td}>${p?fmt(p):'—'}</td><td ${td}>${at?new Date(at*1000).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'}):'Trước đây'}</td><td ${td}>${g2===null?'—':`<b style="color:${g2>=0?'#0ecb81':'#f6465d'}">${g2>=0?'+':''}${g2.toFixed(2)}%</b>`}</td></tr>`).join('')||'<tr><td colspan="5">Chưa có cổ phiếu</td></tr>'}</table></div><div style="text-align:center;margin-top:6px"><button type="button" data-hs="prev">‹</button> ${hs.p+1}/${pages} <button type="button" data-hs="next">›</button></div>`}
const tradeView=V.stocks;V.stocks=()=>tradeView().replace(/<\/div>$/,`<h3 style="color:#f0b90b">💼 Cổ phiếu đang có</h3><input id="hsq" placeholder="🔍 Tìm mã" value="${esc(hs.q)}" style="width:100%"><div id="lots">${lotTable()}</div></div>`);
const redraw=()=>{const c=$('#lots');if(c)c.innerHTML=lotTable()};
addEventListener('click',e=>{const k=e.target.closest?.('[data-hs]')?.dataset.hs;if(k===undefined)return;e.stopPropagation();if(k==='prev')hs.p=Math.max(0,hs.p-1);else if(k==='next')hs.p++;else{hs.d=hs.k===+k?-hs.d:1;hs.k=+k}redraw()},true);
addEventListener('input',e=>{if(e.target.id==='hsq'){hs.q=e.target.value;hs.p=0;redraw()}});setInterval(redraw,3000);

let dancing=false,beat=0;
const nearStage=()=>zone==='beach'?Math.hypot(me.x-800,me.y-1290):1e9;
const dbtn=document.body.appendChild(document.createElement('button'));dbtn.style.cssText='position:fixed;right:16px;top:45%;z-index:40';dbtn.hidden=true;dbtn.onclick=e=>{e.stopPropagation();dancing=!dancing;wantSeat=-1};
addEventListener('pointerdown',()=>{if(zone==='beach'){audio??=new AudioContext();audio.resume()}},true);
setInterval(()=>{const d=nearStage();dbtn.hidden=!(d<600&&!open);dbtn.textContent=dancing?'⏹ Dừng nhảy':'💃 Nhảy';
  if(d<900&&audio&&!document.hidden){const v=.14*(1-d/900)+.002,i=beat++;beep([523,659,784,659,587,698,880,784][i%8],.22,v);if(i%2===0)beep(i%4?196:131,.3,v)}},260);
function drawPet(x,y,p,f){const hop=Math.abs(Math.sin(performance.now()/160))*3;y-=hop;box(x-17,y-20,32,17,p.color,8,'#2a1f40',2);for(const k of[-11,-3,4,10])line([[x+k,y-5],[x+k,y+3]],p.color,4);
  dot(x+f*17,y-22,10,p.color,undefined,'#2a1f40',2);for(const k of[-6,5])poly([[x+f*17+k-4,y-28],[x+f*17+k,y-(p.cat?40:34)],[x+f*17+k+4,y-28]],p.color,'#2a1f40',1.5);dot(x+f*20,y-23,2,'#111');
  line([[x-f*16,y-15],[x-f*27,y-(p.cat?32:24)]],p.color,4);text(p.name,x,y-46,11)}
const noPet=drawPerson;
drawPerson=function(o){const p=o.mine?{dance:dancing,pet:S.pets?.filter(x=>x.shown).map(x=>({color:S.breeds[x.breed][1],cat:x.breed.startsWith('Mèo'),name:x.name||x.breed}))[0]}:[...others.values()].find(q=>q.name===o.name)||{},f=o.face<0?-1:1,t=performance.now();
  noPet(p.dance?{...o,y:o.y-Math.abs(Math.sin(t/165))*18,face:Math.sin(t/520)<0?-1:1,moving:t}:o);if(p.pet)drawPet(o.x-f*48,o.y+4,p.pet,f)};
V.pets=()=>'<h2>🐾 Thú Cưng</h2><div class="grid">'+(S.pets.map(p=>`<div class="card">${p.breed.startsWith('Mèo')?'🐈':'🐕'} <b>${esc(p.name||p.breed)}</b><br><small>${p.breed}</small>${p.name?'':form('petName','Đặt tên (1 lần)',inp('name','Tên','text',''),{id:p.id})}${form('petShow',p.shown?'Cất đi':'Hiện ra','',{id:p.id})}</div>`).join('')||'<p>Chưa có. Ghé Tiệm Thú Cưng trong Thành Phố.</p>')+'</div>';
V.petshop=()=>'<h2>🐾 Tiệm Thú Cưng</h2><div class="grid">'+Object.entries(S.breeds).map(([k,[price]])=>`<div class="card"><div class="pic">${k.startsWith('Mèo')?'🐈':'🐕'}</div><b>${k}</b><br>${fmt(price)} VND${form('petBuy','Mua','',{breed:k})}</div>`).join('')+'</div>';
let clue=null;
V.police=()=>'<h2>👮 Điều Tra Manh Mối</h2>'+(clue?`<p><b>${clue.hint}</b></p><div style="display:flex;gap:14px">`+[clue.left,clue.right].filter(Boolean).map((a,side,all)=>`<div style="display:grid;grid-template-columns:repeat(${Math.sqrt(a.length)},1fr);gap:3px;flex:1;max-width:300px;margin:8px auto;align-content:start">${a.map((c,i)=>{const can=side===all.length-1,on=can&&clue.pick.includes(i);return`<button type="button" ${can?`data-clue="p${i}"`:''} style="min-width:0;min-height:0;margin:0;padding:4px 0;font-size:20px;background:${on?'#ff6fae':'#fff'}">${c}</button>`}).join('')}</div>`).join('')+'</div><button type="button" data-clue="done">Phá án</button>'
  :['Dễ','Trung Bình','Khó','Siêu Khó'].map((n,i)=>`<div class="card"><b>${n}</b> · thưởng ${fmt(S.settings['clue_pay_'+(i+1)])} VND<br><button type="button" data-clue="s${i+1}">Nhận vụ án</button></div>`).join(''));
addEventListener('click',async e=>{const k=e.target.dataset?.clue;if(!k)return;e.stopPropagation();try{
  if(k[0]==='p'){const i=+k.slice(1),at=clue.pick.indexOf(i);if(at>=0)clue.pick.splice(at,1);else clue.pick.push(i)}
  else if(k==='done'){const r=await api('clueSubmit',{key:uid(),picks:clue.pick});clue=null;say(r.pay?`Phá án thành công, +${fmt(r.pay)} VND`:'Sai manh mối, vụ án thất bại');S=await api('state');hud()}
  else clue={...await api('clueStart',{key:uid(),lv:+k.slice(1)}),pick:[]}}catch(x){say(x.message);clue=null}render()},true);

const lastX=new Map();
function beast(kind,x,y,id){const L=lastX.get(id)||{x,f:1};const f=Math.abs(x-L.x)>.5?Math.sign(x-L.x):L.f;lastX.set(id,{x,f});const t=performance.now()/120+id;
  g.save();g.translate(x,y);g.scale(f,1);const E=(cx,cy,rx,ry,c,rot=0)=>{g.fillStyle=c;g.strokeStyle='#2a1a12';g.lineWidth=1.5;g.beginPath();g.ellipse(cx,cy,rx,ry,rot,0,7);g.fill();g.stroke()},legs=(c,h,w)=>[-w,-w/2,w/2,w].forEach((lx,i)=>line([[lx,-h],[lx+Math.sin(t+i*2)*3,0]],c,5)),eye=(cx,cy)=>{dot(cx,cy,2.6,'#111');dot(cx+1,cy-1,1,'#fff')};
  g.fillStyle='#0003';g.beginPath();g.ellipse(0,1,26,6,0,0,7);g.fill();
  if(kind==='pig'){legs('#5a3d30',14,18);E(0,-24,28,18,'#8a5a44');E(25,-30,14,12,'#96654d');E(37,-27,6,7,'#c98b7a');poly([[18,-40],[22,-52],[28,-40]],'#6e4433','#2a1a12',1.5);line([[34,-22],[40,-17]],'#fff',3);eye(28,-33)}
  else if(kind==='chicken'){legs('#d99a2b',10,6);E(0,-20,17,13,'#f4efe2');E(-14,-28,11,6,'#c9542f',-.8);E(13,-34,8,9,'#fff');poly([[20,-35],[29,-32],[20,-30]],'#f0a020','#2a1a12',1);E(13,-44,5,4,'#d93a2b');eye(16,-36);E(-2,-19,9,6,'#e2d7bf')}
  else if(kind==='rabbit'){E(-2,-15,18,13,'#d8d2c8');E(14,-26,10,10,'#e6e1d8');E(10,-44,4,13,'#e6e1d8',-.2);E(18,-43,4,13,'#e6e1d8',.3);E(-19,-16,6,6,'#fff');E(-4,-5,12,5,'#c9c1b5');eye(18,-28)}
  else if(kind==='bird'){const w=Math.sin(t*1.5)*.7;g.translate(0,-22);E(0,0,14,9,'#2f86d9');E(-2,-6,13,5,'#1c5fa8',w);E(12,-6,7,7,'#3aa0f0');poly([[18,-8],[27,-5],[18,-3]],'#f0a020','#2a1a12',1);poly([[-12,0],[-26,-5],[-24,5]],'#1c5fa8','#2a1a12',1);eye(14,-8)}
  else if(kind==='mosquito'){g.translate(Math.sin(t*3)*3,-30+Math.cos(t*4)*3);E(-3,-7,9,4,'#ffffffaa',-.5+Math.sin(t*9)*.3);E(5,-7,9,4,'#ffffffaa',.5);E(-4,0,9,3,'#333');E(7,0,4,4,'#222');line([[10,1],[19,7]],'#111',1.5);eye(8,-1)}
  else if(kind==='snake'){const p=Array.from({length:12},(_,i)=>[-40+i*6,-7+Math.sin(t+i*.8)*6]);line(p,'#24471f',11);line(p,'#6fae3e',7);const h=p[11];E(h[0]+6,h[1]-2,9,6,'#5f9a35');line([[h[0]+14,h[1]-2],[h[0]+22,h[1]-1]],'#d92b2b',1.5);eye(h[0]+8,h[1]-4)}
  else{g.scale(1.35,1.35);legs('#d9761f',18,20);line([[-28,-30],[-44,-38],[-46,-52]],'#e8861f',7);E(0,-28,30,17,'#ee8f26');E(2,-20,22,8,'#fbe3bd');for(const sx of[-18,-7,5,15])line([[sx,-43],[sx+4,-32],[sx,-22]],'#2a1a12',4);E(30,-38,15,14,'#f09a30');E(22,-51,5,5,'#ee8f26');E(38,-51,5,5,'#ee8f26');E(36,-33,9,7,'#fff1dc');dot(40,-36,3,'#3a1d16');eye(27,-41);eye(38,-42);line([[28,-49],[31,-45]],'#2a1a12',2)}
  g.restore()}
// đổ bóng, ánh sáng cho nhà
const flatBuilding=drawBuilding;
drawBuilding=function(b,t,fade){if(offScreen(b.x,b.y-b.h/2,b.w+b.h))return;flatBuilding(b,t,fade);if(b.id==='home')return;const x=b.x-b.w/2,y=b.y-b.h;g.save();const s=g.createLinearGradient(x,0,x+b.w,0);s.addColorStop(0,'#ffffff30');s.addColorStop(.55,'#ffffff00');s.addColorStop(1,'#00000040');g.fillStyle=s;g.fillRect(x+2,y+4,b.w-4,b.h-6);
  g.fillStyle='#6b6f80';g.fillRect(x-3,b.y-7,b.w+6,7);for(const fx of[x+10,x+b.w-26]){box(fx,b.y-14,16,10,'#a8603c',2,'#4a2a1a',1.5);for(let i=0;i<3;i++)dot(fx+3+i*5,b.y-17,4,['#e5484d','#ffd23f','#ff7ab0'][i])}g.restore()};

// ----- Bản đồ -----
const SPEED={walk:.24,bicycle:.36,motorbike:.5,car:.62}, RIDE={walk:'🦶🏻',bicycle:'🚲 Xe đạp',motorbike:'🛵',car:'🚗'};
const cv=$('#map'),mapCtx=cv.getContext('2d');let me={x:740,y:720,face:1},ride='walk',stick={x:0,y:0},near=null,last=0;
const TREES=[];
for(let i=0;i<4000&&TREES.length<330;i++){const x=70+noise(i+11)*(MW-140),y=140+noise(i+23)*(MH-180);
  if((x>640&&x<840)||(x>2000&&x<2200)||(y>520&&y<700&&x<2200)||(y>1150&&y<1340)||(y>1390&&y<1690)||(x>2140&&x<2800&&y<790)||(x>2140&&x<2800&&y>1640&&y<2100)||[3550,4650,5750].some(r=>Math.abs(x-r)<100)||(y>2540&&y<2750)||(y>3540&&y<3750)||(x>2800&&y>520&&y<700)||y>4660||((x-1300)/340)**2+((y-845)/220)**2<1)continue;
  if(BUILDINGS.some(b=>Math.abs(x-b.x)<b.w/2+60&&y>b.y-b.h-30&&y<b.y+120))continue;
  if(TREES.some(([a,b])=>Math.abs(a-x)<60&&Math.abs(b-y)<50))continue;TREES.push([x,y,i])}
const LAMPS=[[670,560],[810,560],[1060,690],[1540,690],[1060,1010],[1540,1010],[2030,1190],[2170,1310],[670,1310],[810,1410],[1200,1410],[1750,560]];
function loop(t){requestAnimationFrame(loop);const dt=Math.min(50,t-last);last=t;if(cv.hidden||!S)return;
  useCtx(mapCtx);if(!ground)paintGround();
  let dx=stick.x+(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0),dy=stick.y+(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  if(open||travelling)dx=dy=0;if(dx||dy){wantSeat=-1;dancing=false}if(S.me.hosp)dx=dy=0;const v=(zone==='island'?SPEED.walk*.8:SPEED[ride])*(Date.now()<boostEnd?3:1)*(S.me.stamina<=20?.5:1)*dt/Math.max(1,Math.hypot(dx,dy)),move=dx||dy;
  const inBlack=(x,y)=>x>BLACK.x-30&&x<BLACK.x+BLACK.w+30&&y<BLACK.y+BLACK.h+20;
  const can=(x,y)=>zone==='city'?walkable(x,y)&&!(ride!=='walk'&&inBlack(x,y)&&!inBlack(me.x,me.y)&&(say('Chợ Kín cấm xe, hãy chuyển sang đi bộ'),true)):x>40&&x<SIZE[zone][0]-40&&y>(zone==='beach'?420:200)&&y<SIZE[zone][1]-40;
  if(can(me.x+dx*v,me.y))me.x+=dx*v;if(can(me.x,me.y+dy*v))me.y+=dy*v;if(dx)me.face=Math.sign(dx);
  const d=devicePixelRatio||1,W=innerWidth,H=innerHeight;if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
  if(zone!=='city')return drawZone(t,move);
  const z=Math.max(.45,Math.min(.85,Math.min(W,H)/620)),cx=Math.max(0,Math.min(MW-W/z,me.x-W/z/2)),cy=Math.max(0,Math.min(MH-H/z,me.y-60-H/z/2));
  g.setTransform(d*z,0,0,d*z,-cx*d*z,-cy*d*z);
  drawGround();water(t);
  const objs=[],add=(y,f)=>objs.push({y,f});near=null;let best=80;
  const test=(x,y,o)=>{const q=Math.hypot(me.x-x,me.y-y);if(q<best){best=q;near=o}};
  BUILDINGS.forEach(b=>add(b.y,()=>drawBuilding(b,t,Math.abs(me.x-b.x)<b.w/2+20&&me.y<b.y-50&&me.y>b.y-b.h-90)));
  for(const id of ['home','bank','school','work','office','stocks','tools','cars'])test(...door(AT[id]),{id,label:'🚪 Vào '+AT[id].name});
  test(...door(AT.grocery),{id:'food',label:'🚪 Vào Chợ Thực Phẩm'});test(...door(AT.kitchen),{id:'kitchen',label:'🚪 Vào Bếp Tập Trung'});
  // thành phố đông vui hơn: cây, người, xe
  for(let x=90;x<2760;x+=150)for(const y of [150,1385,2060]){const xx=x+(y%7)*9;if(Math.abs(xx-740)<130||Math.abs(xx-2100)<150||Math.abs(xx-1120)<100||Math.abs(xx-420)<190||(y<700&&xx>2150))continue;add(y,()=>tree(xx,y,t,x%3))}
  ['walk','walk','walk','walk','walk','walk','walk','walk','car','motorbike','car','bicycle','motorbike','car'].forEach((v,i)=>{const dir=i%2?1:-1,speed=v==='walk'?.04:v==='bicycle'?.08:.17,p=(i*433+shared()*speed)%MW,x=dir>0?p:MW-p,y=(i%3?700:1270)+(i%2)*28;
    add(y,()=>drawPerson({x,y,face:dir,moving:t,t,v,kind:['office','chef','doctor','shipper'][i%4]}))});
  test(...door(AT.police),{id:'police',label:'👮 Vào Đồn Cảnh Sát'});test(...door(AT.petshop),{id:'petshop',label:'🐾 Vào Tiệm Thú Cưng'});
  for(let i=0;i<60;i++){const x=300+(i*977)%5800+Math.sin(shared()/3000+i)*90,y=[640,1270,2670,3670,4520][i%5]+(i%3)*14;add(y,()=>drawPerson({x,y,face:Math.cos(shared()/3000+i)<0?-1:1,moving:t,t,v:'walk',kind:['office','chef','doctor','shipper','farmer'][i%5]}))}
  for(const [id,icon] of [['beer','🍻'],['factory','🏗️'],['park','🌳'],['cinema','🎬'],['gold','💍'],['mall','🛍️']]){const b=AT[id];add(b.y+60,()=>{text(icon,b.x-60,b.y+40,44);for(let i=0;i<3;i++)drawPerson({x:b.x+i*55-10,y:b.y+55,face:i%2?-1:1,t,moving:id==='factory'?t:0,v:'walk',kind:id==='factory'?'shipper':'office'})})}
  if(me.y>4200){add(4735,()=>{box(2950,4650,520,44,'#fff8e7',12,'#123',3);text('🏖️ BÃI BIỂN THÀNH PHỐ',3210,4681,26);for(let k=0;k<2;k++)line(Array.from({length:211},(_,i)=>[i*30,5012+k*40+Math.sin(i*.7+shared()/500+k*2)*9]),k?'#ffffff88':'#fff',k?4:10)});
    for(let x=160,i=0;x<MW;x+=310,i++){add(4860,()=>{if(i%3===2){line([[x,4860],[x+10,4790],[x+4,4740]],'#8b5a2b',12);for(let a=0;a<6;a++){const r=a*1.05;line([[x+4,4740],[x+4+Math.cos(r)*42,4730+Math.sin(r)*16],[x+4+Math.cos(r)*66,4752+Math.sin(r)*30]],'#2f9e5b',9)}}
      else{line([[x,4860],[x,4780]],'#8b5a2b',6);for(let n=0;n<4;n++)poly([[x,4758],[x-60+n*30,4794],[x-30+n*30,4794]],n%2?'#fff':'#ff5a5f','#7a2e33',1.5);box(x+14,4850,74,14,'#c98d52',6,'#6b4423',2);box(x+20,4844,60,8,'#4fc3f7',4)}});
      if(i%2)add(4930,()=>drawPerson({x:x+Math.sin(shared()/3500+i)*90,y:4930,face:Math.cos(shared()/3500+i)<0?-1:1,moving:t,t,v:'walk',kind:'office'}))}}
  STOPS.forEach(([x,y,to,icon])=>{const bus=to==='bus';test(x,y,{id:'travel',to,icon,label:bus?'🚌 Đặt xe':'🚢 Lên tàu ra Đảo Hoang'});
    add(y-12,()=>{if(bus){box(x-60,y-70,8,60,'#555',2);box(x+52,y-70,8,60,'#555',2);box(x-70,y-88,140,22,'#4aa8d8',6,'#333',3);box(x-45,y-30,90,12,'#a4673d',3)}
      else{box(x-60,y-8,120,60,'#b98552',4,'#5a3b20',3);poly([[x+70,y+25],[x+170,y+25],[x+145,y+60],[x+90,y+60]],'#fff','#333',3);box(x+105,y,35,25,'#e2556b',4)}
      stopSign(x-90,y,bus?'🚌 Trạm Xe Bus':'⚓ Bến Tàu')})});
  {test(2420,350,{id:'market',label:'🏚️ Mua vũ khí'});add(322,()=>{box(2350,300,140,50,'#2a1f1a',14);drawPerson({x:2420,y:320,face:1,t,name:'Ông Trùm Chợ Kín'})})}
  
  const inMarket=me.x>BLACK.x&&me.y<BLACK.y+BLACK.h;
  [...blackMarketWalls(t,inMarket),...blackMarketClutter(t)].forEach(o=>add(o.y,o.f));
  TREES.forEach(([x,y,k])=>add(y,()=>tree(x,y,t,k)));LAMPS.forEach(([x,y])=>add(y,()=>lamp(x,y)));
  add(822,()=>fountain(t));
  [[615,1,'#ffb627'],[1245,-1,'#7ee0a0']].forEach(([y,f],i)=>{const x=((t*.11*f+i*900)%2300+2300)%2300-60;add(y,()=>{dot(x,y+2,52,'#1d123040',8);vehicle(x,y,i?'motorbike':'car',f,t/70,{kind:i?'shipper':'driver',t})})});
  [['Bé Na',1130,990,{top:'#ff8fb1',hairStyle:2},110],['Anh Tí',520,725,{top:'#5aa9ff',hair:'#8a4b2a'},130],['Cô Mây',1000,1800,{top:'#b58cff',hairStyle:1},200],['Bác Ba',1750,740,{top:'#7c9a5a',hair:'#b9b4c4',kind:'farmer'},120],['',2450,440,{top:'#6d6a7a',kind:'fisher'},90],['',2420,560,{top:'#8a4f4f',hairStyle:1},70]]
    .forEach(([n,x,y,o,r],i)=>{const a=shared()/(2400+i*230)+i*2,px=x+Math.sin(a)*r;add(y,()=>drawPerson({...o,x:px,y,name:n,face:Math.sign(Math.cos(a))||1,moving:t+i*200,t:t+i*900}))});
  others.forEach(o=>{if(o.zone!=='city')return;glide(o);const mv=Math.hypot(o.x-o.sx,o.y-o.sy)>1;add(o.sy,()=>drawPerson({x:o.sx,y:o.sy,face:o.face,moving:mv?t:0,t,v:o.ride||'walk',kind:o.kind||undefined,name:o.name}))});
  add(me.y,()=>drawPerson({x:me.x,y:me.y,kind:myJob()?.kind,face:me.face,moving:move?t:0,t,v:ride,name:S.me.name,mine:1}));
  let s=curStep();if(s?.z)s=null;
  if(s){const[x,y]=s.p;test(x,y,{id:'go',label:'⭐ '+s.label});add(y+1,()=>{dot(x,y,34+Math.sin(t/150)*6,'#fff6a066',16,'#ffd23f',3);if(s.who)drawPerson({x:x+40,y,top:'#e2556b',hairStyle:1,face:-1,t,name:'Khách'});text('⭐',x,y-150+Math.sin(t/150)*6,34)})}
  objs.sort((a,b)=>a.y-b.y).forEach(o=>o.f());
  if(s){const a=Math.atan2(s.p[1]-me.y,s.p[0]-me.x);if(Math.hypot(s.p[0]-me.x,s.p[1]-me.y)>120){g.save();g.translate(me.x+Math.cos(a)*90,me.y-40+Math.sin(a)*90);g.rotate(a);poly([[20,0],[-8,-15],[0,0],[-8,15]],'#ff3d6e',INK,3);g.restore()}}
  const b=$('#act');b.hidden=!near;if(near&&b.textContent!==near.label)b.textContent=near.label;
}
function interact(){
  if(open||!near||busy||travelling)return;
  if(near.id==='travel'){if(near.to!=='bus')return travel(near.to,near.icon);
    const o=document.body.appendChild(document.createElement('div'));o.style.cssText='position:fixed;inset:0;z-index:97;background:#0009;display:flex;flex-direction:column;gap:12px;align-items:center;justify-content:center';
    [['rural','🌾 Đi Nông Thôn'],['beach','🏖 Đi Bãi Biển'],[null,'✕ Đóng']].forEach(([to,l])=>{const b=o.appendChild(document.createElement('button'));b.textContent=l;b.onclick=e=>{e.stopPropagation();o.remove();if(to)travel(to,'🚌')}});return}
  if(near.id==='gather'){fishing();return}
  if(near.id==='seat'){wantSeat=near.i;[me.x,me.y]=SEATS[near.i];return}
  if(near.id==='go'){if(mission.kind==='office')return go('office');return openScene()}
  const n=near;go(n.id);stall=n.stall||null;view=n.view||'';render();
}
$('#act').onclick=interact;
$('#ride').onclick=()=>{const l=['walk',...['bicycle','motorbike','car'].filter(k=>S.owned.some(v=>v.kind===k)&&(k==='bicycle'||S.me[k==='car'?'car':'moto']))];ride=l[(l.indexOf(ride)+1)%l.length];$('#ride').textContent=RIDE[ride];if(l.length===1)say('Hãy mua xe (xe máy, ô tô cần bằng lái)')};
addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
  if(open&&tab==='play'){if((e.key===' '||e.key==='e')&&e.target.tagName!=='BUTTON'&&!e.repeat){e.preventDefault();Work.press()}return}
  if(cv.hidden)return;keys[e.key]=1;if(e.key==='e')interact();if(e.key.startsWith('Arrow'))e.preventDefault()});
addEventListener('keyup',e=>delete keys[e.key]);addEventListener('blur',()=>{keys={};stick={x:0,y:0}});
const joy=$('#joy'),move=e=>{if(!joy.hasPointerCapture(e.pointerId))return;const r=joy.getBoundingClientRect();let x=(e.clientX-r.left-60)/45,y=(e.clientY-r.top-60)/45,l=Math.max(1,Math.hypot(x,y));stick={x:x/l,y:y/l};$('#knob').style.translate=`${stick.x*36}px ${stick.y*36}px`};
joy.onpointerdown=e=>{joy.setPointerCapture(e.pointerId);move(e)};joy.onpointermove=move;
joy.onlostpointercapture=()=>{stick={x:0,y:0};$('#knob').style.translate='none'};
requestAnimationFrame(loop);load().catch(x=>say(x.message));
