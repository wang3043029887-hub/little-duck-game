// Use an ephemeral loopback service and each test's isolated Chrome profile.
const {spawn,spawnSync}=require('node:child_process')
const {once}=require('node:events')
const fs=require('node:fs')
const path=require('node:path')
const net=require('node:net')
const {setTimeout:delay}=require('node:timers/promises')
const root=path.resolve(__dirname,'../..')
async function main(){
  const portProbe=net.createServer()
  portProbe.listen(0,'127.0.0.1')
  await once(portProbe,'listening')
  const port=portProbe.address().port
  await new Promise(resolve=>portProbe.close(resolve))
  const site='http://127.0.0.1:'+port
  const python=process.platform==='win32'?path.join(root,'runtime','python.exe'):'python3'
  fs.mkdirSync(path.join(__dirname,'results','start'),{recursive:true})
  const child=spawn(python,['-I','-B','-X','utf8','launch.py','--no-browser','--port',String(port)],{cwd:root,stdio:'inherit',windowsHide:true})
  const stop=()=>{if(child.exitCode===null&&!child.killed)child.kill()}
  process.once('exit',stop)
  try{
    for(let i=0;i<100;i++){
      if(child.exitCode!==null)throw Error('Game server exited early')
      const ready=await fetch(site+'/api/manor').then(r=>r.text()).catch(()=>'')
      if(ready.startsWith('heya-complete-'))break
      if(i===99)throw Error('Game server failed to start')
      await delay(100)
    }
    for(const name of ['start','routes','town','legacy','cake']){
      const result=spawnSync(process.execPath,[path.join(__dirname,name+'.cjs')],{
        cwd:root,env:{...process.env,SITE:site},stdio:'inherit',windowsHide:true,timeout:180000})
      if(result.status!==0)throw result.error||Error('Failed: '+name)
    }
    console.log('Browser checks passed')
  }finally{stop()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
