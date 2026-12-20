const $=id=>document.getElementById(id),app=$('app'),local=location.hostname==='127.0.0.1'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const uid=()=>crypto.randomUUID().replaceAll('-','')
const date=t=>new Date(t+25200000).toISOString().slice(0,16)
let password='',state,key='',timer
const note=s=>$('notice').textContent=s
function button(id,text,alt=false){return '<button type="button" id="'+id+'" class="'+(alt?'alt':'')+'">'+text+'</button>'}
function on(id,fn){$(id).onclick=fn}
async function api(action,params={}){
 const r=await fetch('/api/santa',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,...params})})
 const v=await r.json();if(v.error)throw Error(v.error);return v
}
window.onunhandledrejection=e=>note(e.reason.message)
document.addEventListener('click',e=>{if(e.target.tagName==='BUTTON'){note('')}},true)
window.onhashchange=()=>location.reload()
function screen(title,body){note('');app.innerHTML=(title?'<h2>'+esc(title)+'</h2>':'')+body}
function clock(s){
 clearInterval(timer);state=s
 const end=Date.now()+s.time-s.now
 const when=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',weekday:'long',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})
 function tick(){
  const n=Math.ceil((end-Date.now())/1000),c=$('clock')
  if(demo&&!s.time){c.innerHTML='';return}
  if(s.time&&n<=0&&!s.open){clearInterval(timer);start();return}
  const top=local?'<small>Bản thử trên máy • Admin: demo</small>':''
  if(s.open){c.innerHTML=top+'<b class="opened">✦ Đã mở bốc thăm bí mật ✦</b>';return}
  if(!s.time){c.innerHTML=top+'<b>Đang nhận wishlist</b><small>Chờ BTC công bố ngày mở bốc thăm</small>';return}
  const parts=[[Math.floor(n/86400),'ngày'],[Math.floor(n/3600)%24,'giờ'],[Math.floor(n/60)%60,'phút'],[n%60,'giây']]
  c.innerHTML=top+'<small>Mở bốc thăm bí mật sau</small><div class="count">'+parts.map(([v,u])=>'<div><b>'+String(v).padStart(2,'0')+'</b><span>'+u+'</span></div>').join('')+'</div><small>'+esc(when(s.time))+' (giờ VN)</small>'
 }
 tick();timer=setInterval(tick,1000)
}
const demo=location.protocol==='file:'
const meSlot=()=>'santa-'+(demo?'preview':'live')+'-me'
const slot=name=>'santa-'+(demo?'preview':'live')+'-'+state.round+'-'+name.trim().normalize('NFC').replace(/\s+/g,' ').toLowerCase()
function home(){
 key=''
 screen('', '<form id="signin"><label>Họ và tên<input id="name" required autocomplete="name" maxlength="80" placeholder="Nguyễn Thu Hường"></label><button>Tham gia ngay  →</button></form>')
 if(demo){
  app.insertAdjacentHTML('beforeend',button('again','Chơi lại từ đầu',true))
  on('again',()=>{if(confirm('Xóa lượt chơi thử trên máy này?')){localStorage.removeItem('santaPreview2');location.reload()}})
 }
 $('signin').onsubmit=async e=>{
  e.preventDefault()
  const name=$('name').value.trim()
  const k=localStorage.getItem(slot(name))||uid()
  const r=await api('login',{name,key:k,round:state.round})
  key=k;localStorage.setItem(slot(r.name),k);localStorage.setItem(meSlot(),JSON.stringify({round:r.round,name:r.name}));profile(r)
 }
}
function profile(r){
 clock(r)
 const available=r.wish&&(r.open||demo)
 screen('Chào '+r.name+'!', '<p>'+(r.team?'Team <b>'+esc(r.team)+'</b> • ':'')+'Giữ bí mật đến ngày trao quà nhé!</p>'+
 '<button id="wishTab" class="choice"><span>✎</span><div>Wishlist của mình<small>'+(r.wish?(r.open?'Xem điều ước đã gửi':'Đã lưu • Nhấn để chỉnh sửa'):r.open?'Đã hết hạn':'Thêm món quà bạn mong muốn')+'</small></div>›</button>'+
 '<button id="draw" class="choice gift" '+(available?'':'disabled')+'><span>✧</span><div>'+(r.seen?'Xem lại người nhận':'Bốc thăm bí mật')+'<small>'+(available?'Xem người mình sẽ tặng quà':r.open?'Bạn chưa gửi wishlist đúng hạn':!r.wish?'Gửi wishlist trước khi bốc thăm':'Chờ BTC mở bốc thăm')+'</small></div>›</button>'+
 '<p class="hint">Máy này đã ghi nhớ bạn, lần sau mở trang là vào thẳng. Đổi máy thì nhờ BTC mở khoá tên của bạn.</p>'+button('exit','Đăng xuất',true))
 on('exit',()=>{localStorage.removeItem(meSlot());home()})
 on('wishTab',()=>{
  screen('Wishlist của mình',r.open?'<pre>'+esc(r.wish||'Chưa gửi wishlist.')+'</pre>':'<label>Giáng sinh này, bạn mong nhận được gì?<textarea id="wish" rows="5" maxlength="1500" placeholder="Gợi ý món quà, màu sắc, kích cỡ hoặc link sản phẩm…">'+esc(r.wish||'')+'</textarea></label>'+button('edit','Lưu wishlist'))
  app.insertAdjacentHTML('beforeend',button('back','Quay lại',true))
  on('back',()=>profile(r))
  if(!r.open)on('edit',async()=>{profile(await api('edit',{round:r.round,key,wish:$('wish').value}));note('Đã lưu wishlist ✓')})
 })
 if(available)on('draw',async()=>{
  const v=await api(demo&&!r.open?'demoDraw':'draw',{round:r.round,key})
  reveal(v,r)
 })
}
function reveal(v,r){
 screen('Bạn là Santa của…','<button type="button" id="box" class="box" aria-label="Mở hộp quà"><span class="lid">🎀</span><span class="gift-box">🎁</span><small>Chạm để mở</small></button>')
 on('box',()=>{
  $('box').classList.add('open')
  setTimeout(()=>{
   screen('Bạn là Santa của…','<div class="reveal"><div class="sparkle">✦ ✧ ✦</div><h3>'+esc(v.name)+'</h3><p>Hãy chuẩn bị một món quà thật bất ngờ nhé!</p><b>Wishlist của '+esc(v.name)+'</b><pre>'+esc(v.wish)+'</pre></div>'+button('back','Ẩn kết quả và về trang của mình'))
   on('back',()=>profile({...r,seen:true}))
  },700)
 })
}
async function start(){
 const s=await api('status');clock(s)
 if(!key){
  // Remembered player: open their page straight away, without typing the name again.
  const me=JSON.parse(localStorage.getItem(meSlot())||'null')
  const k=me&&me.round===s.round&&localStorage.getItem(slot(me.name))
  if(k){
   try{key=k;return profile(await api('read',{key,round:s.round}))}
   catch{key='';localStorage.removeItem(meSlot())}
  }
 }
 if(key)profile(await api('read',{key,round:s.round}));else home()
}
function adminLogin(){
 document.body.className='admin';$('switch').href='#';$('switch').textContent='Người chơi ↗'
 screen('Quản trị Secret Santa','<label>Mật khẩu BTC<input type="password" id="pass"></label>'+button('enter','Đăng nhập')+(local?'<p>Bản thử trên máy • Mật khẩu demo</p>':''))
 on('enter',()=>{password=$('pass').value;admin()})
}
async function admin(){
 const d=await api('admin',{password})
 const post=(action,v)=>api(action,{password,version:d.version,...v})
 let teams=[...d.teams],players=d.players.map(p=>({...p})),dirty=false,filter='*',search=''
 const live=()=>players.filter(p=>!p.remove)
 const opt=(v,label,sel)=>'<option value="'+esc(v)+'"'+(v===sel?' selected':'')+'>'+esc(label)+'</option>'
 const changed=()=>{dirty=true;$('unsaved').hidden=false}
 screen('Điều phối Secret Santa',
  '<div class="stats" id="stats"></div>'+
  '<label>Đóng wishlist và mở bốc thăm (giờ Việt Nam)<input type="datetime-local" id="time" value="'+(d.time?date(d.time):'')+'"></label>'+
  '<p>Để trống giờ nếu chưa chốt. Mỗi team bốc thăm riêng, chỉ ghép người đã gửi wishlist. Danh sách và team khóa sau lượt bốc đầu tiên.</p>'+
  '<h4>Team</h4><div id="teams" class="teams"></div><div id="warn" class="warn"></div>'+
  '<div class="inline" id="teamTools"><input id="teamName" maxlength="40" placeholder="Tên team mới">'+button('addTeam','Thêm team',true)+button('shuffle','Chia ngẫu nhiên',true)+'</div>'+
  '<h4>Người tham gia</h4><div class="inline"><input id="search" placeholder="Tìm theo tên"><select id="filter"></select></div><div id="list"></div>'+
  '<div id="add"><label>Thêm người<textarea id="names" placeholder="Mỗi người một dòng. Ghi kèm team nếu muốn: Nguyễn Thu Hường, HR"></textarea></label></div>'+
  '<p id="unsaved" class="warn" hidden>Có thay đổi chưa lưu.</p>'+button('save','Lưu danh sách, team và giờ')+
  '<details><summary>QR tham gia</summary><div id="qr"></div></details>'+button('refresh','Cập nhật tiến độ',true)+button('reset','Đặt lại lượt chơi',true)+button('exit','Đăng xuất',true))
 $('time').disabled=d.locked;$('add').hidden=d.locked;$('teamTools').hidden=d.locked
 $('time').oninput=changed
 function render(){
  const ps=live()
  $('stats').innerHTML=[[ps.length,'người'],[ps.filter(p=>p.sent).length,'đã gửi wishlist'],[ps.filter(p=>p.seen).length,'đã bốc'],[teams.length,'team']].map(([n,l])=>'<div><b>'+n+'</b><span>'+l+'</span></div>').join('')
  const groups=[...teams,''].map(t=>({t,all:ps.filter(p=>(p.team||'')===t)}))
  $('teams').innerHTML=groups.filter(g=>g.t||g.all.length).map(g=>'<div class="team'+(g.t?'':' none')+'" data-team="'+esc(g.t)+'"><b>'+esc(g.t||'Chưa xếp team')+'</b><small>'+g.all.length+' người • '+g.all.filter(p=>p.sent).length+' wishlist</small>'+(g.t&&!d.locked?'<span><button type="button" class="alt" data-act="rename">Đổi tên</button><button type="button" class="alt" data-act="drop">Xóa</button></span>':'')+'</div>').join('')||'<p>Chưa có team. Thêm team rồi xếp người, hoặc bấm Chia ngẫu nhiên.</p>'
  const warns=groups.filter(g=>g.all.length&&g.all.filter(p=>p.sent).length===1).map(g=>(g.t||'Nhóm chưa xếp team')+' mới có 1 wishlist: cần ít nhất 2 để bốc thăm.')
  $('warn').innerHTML=warns.map(esc).join('<br>')
  $('filter').innerHTML=opt('*','Tất cả team',filter)+teams.map(t=>opt(t,t,filter)).join('')+opt('','Chưa xếp team',filter)
  $('list').replaceChildren()
  const q=search.trim().toLowerCase()
  for(const p of ps){
   if(filter!=='*'&&(p.team||'')!==filter)continue
   if(q&&!p.name.toLowerCase().includes(q))continue
   const row=document.createElement('div');row.className='row'
   row.innerHTML='<input aria-label="Tên" maxlength="80" value="'+esc(p.name)+'" '+(d.locked?'disabled':'')+'><select aria-label="Team" '+(d.locked?'disabled':'')+'>'+opt('','— Chưa xếp —',p.team||'')+teams.map(t=>opt(t,t,p.team)).join('')+'</select><small class="st '+(p.seen?'seen':p.sent?'sent':'')+'">'+(p.seen?'Đã bốc':p.sent?'Đã gửi':p.registered?'Đã vào':'Chờ')+'</small>'
   row.querySelector('input').oninput=e=>{p.name=e.target.value;changed()}
   row.querySelector('select').onchange=e=>{p.team=e.target.value;changed();render()}
   const act=(text,fn)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.className='alt';b.onclick=fn;row.append(b)}
   if(p.registered)act('Mở khoá',async()=>{
    if(dirty&&!confirm('Bỏ các thay đổi chưa lưu?'))return
    if(!confirm('Cho '+p.name+' đăng nhập lại bằng tên trên thiết bị mới? Thiết bị cũ sẽ bị đăng xuất. Hãy xác minh người yêu cầu trước.'))return
    await post('unlock',{id:p.id});await admin();note('Đã mở khoá. '+p.name+' có thể đăng nhập lại bằng tên.')
   })
   if(!d.locked)act('×',()=>{if(confirm('Xóa '+p.name+(p.sent?' và wishlist':'')+' khi lưu?')){p.remove=true;changed();render()}})
   $('list').append(row)
  }
  if(!$('list').children.length)$('list').innerHTML='<p>Không có ai phù hợp.</p>'
 }
 $('teams').onclick=e=>{
  const b=e.target.closest('button[data-act]');if(!b)return
  const t=b.closest('.team').dataset.team
  if(b.dataset.act==='rename'){
   const n=(prompt('Tên mới cho team '+t,t)||'').trim()
   if(!n||n===t)return
   if(teams.some(x=>x.toLowerCase()===n.toLowerCase()))return note('Đã có team '+n+'.')
   teams=teams.map(x=>x===t?n:x);players.forEach(p=>{if(p.team===t)p.team=n})
   if(filter===t)filter=n
  }else{
   if(!confirm('Xóa team '+t+'? Thành viên sẽ chuyển về "Chưa xếp team".'))return
   teams=teams.filter(x=>x!==t);players.forEach(p=>{if(p.team===t)p.team=''})
   if(filter===t)filter='*'
  }
  changed();render()
 }
 on('addTeam',()=>{
  const n=$('teamName').value.trim()
  if(!n)return note('Nhập tên team.')
  if(teams.some(x=>x.toLowerCase()===n.toLowerCase()))return note('Đã có team '+n+'.')
  teams.push(n);$('teamName').value='';changed();render()
 })
 on('shuffle',()=>{
  if(teams.length<2){
   const n=parseInt(prompt('Chia thành bao nhiêu team?','2'),10)
   if(!(n>=2&&n<=30))return
   for(let i=1;teams.length<n;i++)if(!teams.includes('Team '+i))teams.push('Team '+i)
  }else if(!confirm('Xếp lại ngẫu nhiên tất cả mọi người vào '+teams.length+' team hiện có?'))return
  const ps=live()
  for(let i=ps.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ps[i],ps[j]]=[ps[j],ps[i]]}
  // Teams get sizes that differ by at most one; people who already sent a wishlist are spread first.
  ps.sort((a,b)=>b.sent-a.sent).forEach((p,i)=>{p.team=teams[i%teams.length]})
  changed();render();note('Đã chia ngẫu nhiên. Bấm Lưu để áp dụng.')
 })
 $('search').oninput=e=>{search=e.target.value;render()}
 $('filter').onchange=e=>{filter=e.target.value;render()}
 render()
 on('save',async()=>{
  const extra=[]
  for(const line of $('names').value.split('\n')){
   if(!line.trim())continue
   const k=line.lastIndexOf(',')
   let name=line,team=''
   if(k>0){
    name=line.slice(0,k);team=line.slice(k+1).trim()
    const found=teams.find(t=>t.toLowerCase()===team.toLowerCase())
    if(found)team=found;else if(team)teams.push(team)
   }
   extra.push({name:name.trim(),team})
  }
  const time=$('time').value?Date.parse($('time').value+':00+07:00'):0
  if(time&&time<=Date.now()&&!confirm('Giờ này đã qua. Đóng nhận wishlist ngay?'))return
  await post('save',{time,teams,players:live().map(({id,name,team})=>({id,name,team:team||''})).concat(extra)});await admin();note('Đã lưu.')
 })
 on('refresh',()=>{if(!dirty||confirm('Bỏ các thay đổi chưa lưu?'))admin()})
 on('exit',()=>{password='';adminLogin()})
 on('reset',async()=>{if(prompt('Đặt lại wishlist, đăng nhập và kết quả, giữ danh sách tên và team. Các phiên bản cũ vẫn lưu trong cơ sở dữ liệu. Gõ RESET để xác nhận.')==='RESET'){await post('reset',{confirm:'RESET'});await admin()}})
 if(local){$('qr').textContent='Bản thử chỉ mở trên máy này. QR sẽ xuất hiện khi triển khai lên Cloudflare.';return}
 const url=location.origin+'/',{matrix}=await api('qr',{url})
 const c=document.createElement('canvas');c.width=c.height=(matrix.length+8)*8
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='black'
 matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)ctx.fillRect((x+4)*8,(y+4)*8,8,8)}))
 const link=document.createElement('a');link.download='secret-santa.png';link.href=c.toDataURL();link.textContent='Tải QR tham gia'
 $('qr').replaceChildren(url,c,link)
}
if(location.hash==='#admin')adminLogin();else start()
