const {randomInt,randomUUID,createHash,timingSafeEqual}=require('node:crypto')
const hash=s=>createHash('sha256').update(s).digest()
const norm=s=>s.trim().normalize('NFC').replace(/\s+/g,' ').toLowerCase()
function check(ok,msg){if(!ok)throw Object.assign(Error(msg),{safe:true})}
function game(d,x,secret,now=Date.now()){
 const a=x.action, list=d.players, ready=list.filter(p=>p.wish),locked=!!d.pairs
 const open=locked||!!d.time&&now>=d.time
 const state={now,time:d.time,round:d.round,open,locked}
 if(a==='status')return state
 if(a==='admin'||a==='save'||a==='reset'||a==='unlock'||a==='latejoin'){
  check(secret&&typeof x.password==='string'&&timingSafeEqual(hash(secret),hash(x.password)),'Sai mật khẩu quản trị.')
  if(a!=='admin')check(x.version===d.version,'Dữ liệu đã thay đổi. Mở lại trang quản trị.')
  if(a==='save'){
   check(!locked,'Đã ghép quà. Cần đặt lại lượt chơi.')
   check(Number.isSafeInteger(x.time)&&x.time>=0&&x.time<4102444800000,'Giờ không hợp lệ.')
   check(Array.isArray(x.players)&&x.players.length<=100,'Tối đa 100 người.')
   const teams=x.teams??d.teams??[]
   check(Array.isArray(teams)&&teams.length<=30,'Tối đa 30 team.')
   const teamSeen=new Set()
   for(const t of teams){
    check(typeof t==='string'&&norm(t)&&t.length<=40&&!teamSeen.has(norm(t)),'Tên team trống hoặc trùng.')
    teamSeen.add(norm(t))
   }
   d.teams=teams.map(t=>t.trim())
   const seen=new Set()
   d.players=x.players.map(({id,name,team=''})=>{
    check(typeof team==='string'&&(!team||d.teams.includes(team)),'Team không có trong danh sách.')
    check(typeof name==='string'&&norm(name)&&name.length<=80&&!seen.has(norm(name)),'Tên trống hoặc trùng. Thêm biệt danh để phân biệt.')
    seen.add(norm(name))
    const old=list.find(p=>p.id===id)
    check(!id||old,'Danh sách đã thay đổi.')
    return {...(old||{id:randomUUID()}),name:name.trim(),team}
   })
   check(new Set(d.players.map(p=>p.id)).size===d.players.length,'Trùng thành viên.')
   d.time=x.time
  }
  if(a==='reset'){
   check(x.confirm==='RESET','Chưa xác nhận.')
   delete d.pairs;d.time=0;d.round++
   d.players=list.map(({name,id,team})=>({name,id,team}))
  }
  if(a==='latejoin'){
   // Adds a missed wishlist after the draw: splices the player in after a giver who has not opened yet,
   // so A→B becomes A→late→B and nobody who already saw their target gets a different one.
   check(locked,'Chưa ghép quà. Người chơi tự gửi wishlist như bình thường.')
   check(typeof x.name==='string'&&norm(x.name)&&x.name.trim().length<=80,'Hãy nhập họ và tên.')
   check(typeof x.wish==='string'&&x.wish.trim()&&x.wish.length<=1500,'Hãy nhập wishlist.')
   let p=list.find(p=>norm(p.name)===norm(x.name))
   check(!p||!d.pairs[p.id],'Người này đã có trong vòng tặng quà.')
   const team=x.team??p?.team??''
   check(typeof team==='string'&&(!team||(d.teams||[]).includes(team)),'Team không có trong danh sách.')
   const givers=list.filter(g=>g!==p&&d.pairs[g.id]&&!g.seen&&(g.team||'')===team)
   check(givers.length,'Không còn ai cùng team chưa mở hộp quà để chèn vào.')
   if(!p){check(list.length<100,'Đã đủ 100 người tham gia.');p={id:randomUUID(),name:x.name.trim().replace(/\s+/g,' ')};list.push(p)}
   p.team=team;p.wish=x.wish.trim()
   const g=givers[randomInt(givers.length)]
   d.pairs[p.id]=d.pairs[g.id];d.pairs[g.id]=p.id
  }
  if(a==='unlock'){
   // Lets a player sign in again by name on a new device; their wishlist stays.
   const p=list.find(p=>p.id===x.id)
   check(p&&p.key,'Chưa đăng ký.')
   delete p.key
  }
  return {version:d.version,time:d.time,locked:!!d.pairs,teams:d.teams||[],players:d.players.map(p=>({id:p.id,name:p.name,team:p.team||'',registered:!!p.key,sent:!!p.wish,seen:!!p.seen}))}
 }
 check(x.round===d.round,'Đã đổi lượt chơi. Tải lại trang.')
 check(typeof x.key==='string'&&/^[a-f0-9]{32}$/.test(x.key),'Phiên đăng nhập không hợp lệ. Tải lại trang.')
 const key=hash(x.key).toString('hex')
 let me=list.find(p=>p.key===key)
 if(a==='login'){
  check(typeof x.name==='string'&&norm(x.name),'Hãy nhập họ và tên.')
  let p=list.find(p=>norm(p.name)===norm(x.name))
  if(!p){
   // Open registration: anyone joins with their name until the draw opens.
   check(!open,'Đã hết thời gian đăng ký.')
   check(!me,'Thiết bị này đang đăng nhập tên khác.')
   check(x.name.trim().length<=80,'Tên quá dài.')
   check(list.length<100,'Đã đủ 100 người tham gia.')
   p={id:randomUUID(),name:x.name.trim().replace(/\s+/g,' '),team:''}
   list.push(p)
  }
  check(!p.key||me===p,'Tên này đã đăng nhập trên thiết bị khác. Nhờ BTC mở khoá để đăng nhập lại.')
  check(!me||me===p,'Thiết bị này đang đăng nhập tên khác.')
  check(p.key||p.wish||!open,'Đã hết thời gian đăng ký.')
  p.key=key;me=p
 }
 if(a==='join'||a==='edit'){
  check(!open,'Đã đóng nhận wishlist.')
  check(typeof x.wish==='string'&&x.wish.trim()&&x.wish.length<=1500,'Hãy nhập wishlist.')
  if(a==='join'){
   check(typeof x.name==='string','Thiếu tên.')
   const p=list.find(p=>norm(p.name)===norm(x.name))
   check(p&&(!p.key||p===me)&&(!me||me===p),'Tên chưa có trong danh sách hoặc đã đăng nhập trên thiết bị khác.')
   me=p;me.key=key
  }
  check(me,'Hãy đăng nhập lại bằng tên.')
  me.wish=x.wish.trim()
 }
 check(me,'Hãy đăng nhập lại bằng tên.')
 if(a==='draw'){
  check(me.wish,'Bạn chưa gửi wishlist.')
  check(open,'Chưa đến giờ bốc thăm.')
  check(ready.length>=2,'Chưa đủ 2 wishlist. BTC có thể gia hạn.')
  if(!locked){
   // Each team draws on its own; players without a team form one group together.
   const groups=new Map()
   for(const p of ready){const t=p.team||'';groups.set(t,[...(groups.get(t)||[]),p])}
   for(const [t,g] of groups)check(g.length>=2,(t?'Team '+t:'Nhóm chưa xếp team')+' chỉ có 1 wishlist. BTC cần chuyển người này sang team khác.')
   d.pairs={}
   for(const g of groups.values()){
    // Random circular order guarantees one gift per player, including odd group sizes.
    for(let i=g.length-1;i>0;i--){const j=randomInt(i+1);[g[i],g[j]]=[g[j],g[i]]}
    g.forEach((p,i)=>{d.pairs[p.id]=g[(i+1)%g.length].id})
   }
  }
  const target=list.find(p=>p.id===d.pairs[me.id])
  me.seen=true
  return {name:target.name,wish:target.wish}
 }
 check(['login','join','edit','read'].includes(a),'Yêu cầu không hợp lệ.')
 return {...state,name:me.name,team:me.team||'',wish:me.wish,seen:!!me.seen}
}
module.exports=game
