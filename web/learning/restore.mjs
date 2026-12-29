// A normal Git build has no prebuilt archive. Recover only the public course
// assets from the immutable, original production deployment (never from main).
// Validate against the file list & SHA256 pins created from the owner's archive.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {setTimeout as wait} from 'node:timers/promises'
const base='https://telugu-3qx1as6s4-legendarypenguins-projects.vercel.app/'
const pins=JSON.parse(fs.readFileSync(new URL('./static-files.json',import.meta.url),'utf8'))
const sha=data=>createHash('sha256').update(data).digest('hex')
async function recover(){
 const root=fs.mkdtempSync(path.join(process.cwd(),'.course-'))
 const entries=Object.entries(pins)
 async function copy(){
  for(let item; (item=entries.pop()); ){
   const [name,digest]=item
   if(!/^[a-zA-Z0-9_./-]+$/.test(name)||name.includes('..')||name.startsWith('/'))throw Error('Unexpected asset path')
   const dest=path.join(root,name)
   fs.mkdirSync(path.dirname(dest),{recursive:true})
   for(let attempt=0;attempt<3;attempt++){
    try{
     const url=base+(name==='index.html'?'':name)
     const res=await fetch(url,{signal:AbortSignal.timeout(20000)})
     if(!res.ok)throw Error('HTTP '+res.status)
     const bytes=Buffer.from(await res.arrayBuffer())
     if(sha(bytes)!==digest)throw Error('Unexpected file content')
     fs.writeFileSync(dest,bytes)
     break
    }catch(error){
     if(attempt===2)throw Error('Could not restore '+name+' ('+error.message+'). Stopping to protect the current course.')
     await wait(400*(attempt+1))
    }
   }
  }
 }
 try{
   await Promise.all(Array.from({length:8},copy))
   process.env.COURSE_STATIC=root
   await import('./build.mjs')
   await import('./test.mjs')
 }finally{fs.rmSync(root,{recursive:true,force:true})}
}
if(process.env.COURSE_STATIC||fs.existsSync('course.tgz')){
 await import('./build.mjs')
 await import('./test.mjs')
}else await recover()
