const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
const engine=read('lib/game.js').split('\n').slice(2).join('\n').replace('module.exports=game','')
const ui=read('public/app.js').replace("location.hostname==='127.0.0.1'",'true').replace(/async function api[\s\S]*?window.onunhandledrejection/,`
const randomUUID=()=>crypto.randomUUID(),randomInt=n=>Math.floor(Math.random()*n),hash=s=>s,timingSafeEqual=(a,b)=>a===b
`+engine+`
async function api(action,params={}){
 const d=JSON.parse(localStorage.santaPreview2||'{"players":[],"time":0,"round":1,"version":0}')
 if(action==='login'&&!d.time&&params.name.trim()&&!d.players.some(p=>norm(p.name)===norm(params.name))){
  if(!d.players.length)d.players=['An','Minh','Linh'].filter(n=>norm(n)!==norm(params.name)).map((name,i)=>({name,id:randomUUID(),wish:['Một chiếc cốc sứ màu kem','Một cuốn sổ nhỏ','Một đôi tất Giáng sinh'][i]}))
  d.players.push({name:params.name.trim(),id:randomUUID()})
 }
 if(action==='demoDraw'){d.time=Date.now()-1;action='draw'}
 const result=game(d,{action,...params},'demo')
 if(!['status','admin','read'].includes(action)){d.version++;localStorage.santaPreview2=JSON.stringify(d)}
 return result
}
window.onunhandledrejection`)
fs.writeFileSync('SecretSanta.html',read('public/index.html').replace('<link rel="stylesheet" href="/style.css">','<style>'+read('public/style.css')+'</style>').replace('<script src="/app.js"></script>',()=>'<script>'+ui+'</script>'))
fs.writeFileSync('SecretSanta.html',read('SecretSanta.html').replace(/src="\/(iec|wolf).png"/g,(_,n)=>'src="data:image/png;base64,'+fs.readFileSync('public/'+n+'.png','base64')+'"'))
fs.writeFileSync('SecretSanta.html',read('SecretSanta.html').replaceAll('/winter.png','data:image/png;base64,'+fs.readFileSync('public/winter.png','base64')))
