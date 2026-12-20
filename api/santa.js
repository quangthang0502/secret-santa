const game=require('../lib/game')
const QR=require('../lib/QRCode')
async function execute(x,store){
 if(x.action==='qr'){
  if(typeof x.url!=='string'||x.url.length>220||!/^https?:\/\//.test(x.url))throw Error('url')
  const q=new QR(-1,0);q.addData(x.url);q.make();return {matrix:q.modules}
 }
 for(let i=0;i<25;i++){
  const {data,rev}=await store('GET')
  data.version=rev
  const result=game(data,x,process.env.ADMIN_PASSWORD)
  if(['status','admin','read'].includes(x.action))return result
  delete data.version
  if(await store('PATCH',rev,data))return result
  await new Promise(r=>setTimeout(r,Math.random()*120))
 }
 throw Error('busy')
}
module.exports={execute}
