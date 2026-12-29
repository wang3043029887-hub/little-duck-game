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
    const fair=process.argv.includes('--fair')
    const hammer=process.argv.includes('--hammer')
    const pair=process.argv.includes('--pair')
    const phone=process.argv.includes('--phone')
    const core=![fair,hammer,pair,phone].some(Boolean)
    const checks=core?['hammer-menu','start','routes','town','legacy','cake']:[]
    if(core&&process.argv.includes('--extended'))checks.push('arrival','explore','journal','postcard','delivery','recovery','lantern','journey','complete-trip')
    if(core&&process.argv.includes('--models'))checks.push('crafts-art','wild-art','manor-art','street-detail','home-shelf')
    if(fair)checks.push('fair-all','fair-street','fair-layout','fair-visitors','fair-recovery')
    if(hammer)checks.push('hammer-menu','arena','hammer')
    if(pair)checks.push('hammer-pair','keepsake-trip','hammer-screen')
    if(phone)checks.push('phone','device-quality')
    for(const name of checks){
      console.log('Checking '+name)
      const args=[path.join(__dirname,name+'.cjs')]
      if(name==='device-quality')args.push('--hammer')
      if(name==='phone'&&process.argv.includes('--full'))args.push('--full')
      const result=spawnSync(process.execPath,args,{
        cwd:root,env:{...process.env,SITE:site},stdio:'inherit',windowsHide:true,
        timeout:!core?1800000:['home-shelf','journal','explore','delivery','wild-art','lantern','journey','complete-trip'].includes(name)?480000:180000})
      if(result.status!==0)throw result.error||Error('Failed: '+name)
    }
    console.log('Browser checks passed')
  }finally{stop()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
