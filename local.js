const fs=require('node:fs'),http=require('node:http'),{execute}=require('./api/santa')
const file='.local-data.json'
process.env.ADMIN_PASSWORD='demo'
const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{rev:0,data:{players:[],time:0,round:1}}
function local(method,rev,data){
 if(method==='GET')return structuredClone(state)
 if(rev!==state.rev)return false
 state.rev++;state.data=data
 fs.writeFileSync(file,JSON.stringify(state),{mode:0o600})
 return true
}
http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/api/santa'&&req.method==='POST'&&req.headers['content-type']==='application/json'){
 let body='';for await(const c of req)body+=c
 try{return res.end(JSON.stringify(await execute(JSON.parse(body),local)))}catch(e){return res.end(JSON.stringify({error:e.message}))}
 }
 const path=req.url==='/'?'/index.html':req.url
 const type={'/index.html':'text/html','/app.js':'text/javascript','/style.css':'text/css','/dola.png':'image/png','/iec.png':'image/png','/winter.png':'image/png'}[path]
 if(!type){res.statusCode=404;return res.end()}
 res.setHeader('Content-Type',type+'; charset=utf-8');res.end(fs.readFileSync('public'+path))
}).listen(4173,'127.0.0.1')
