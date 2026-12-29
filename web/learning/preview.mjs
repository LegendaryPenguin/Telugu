// Reproduce a preview from this directory, without touching production.
import {readFileSync} from 'node:fs'
const token=process.env.VERCEL_TOKEN
if (!token) throw Error('Set VERCEL_TOKEN for the owner of the existing project.')
const modules=['build.mjs','test.mjs','learning.css','practice.mjs','feedback.mjs','coaching.mjs','swaps.mjs','hub.mjs','exchanges.mjs','session.mjs','voice.mjs','conversation.mjs','local.mjs','path.mjs']
const files=[
  {file:'web/course.tgz',sha:'434303f09b6273bb07a33fc81366b7bef3c54b86'},
  {file:'web/package.json',data:JSON.stringify({name:'telugu-course',private:true,scripts:{build:'node build.mjs'}})},
  {file:'web/build.mjs',data:'import "./learning/build.mjs"; import "./learning/test.mjs"'},
  ...modules.map(name=>({file:'web/learning/'+name,data:readFileSync(new URL(name,import.meta.url),'utf8')}))]
const body={
 name:'telugu-app',project:'prj_USJlMlRZeJ82iIGN581xpQWksTr3',files,
 projectSettings:{framework:null,outputDirectory:'dist',buildCommand:'node build.mjs',installCommand:'node --version'}
}
const response=await fetch('https://api.vercel.com/v13/deployments?teamId=team_TcLLOnreeNldxrkaU6p9Kcdp',{
 method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)
})
if(!response.ok)throw Error('Preview request failed with status '+response.status)
const deployment=await response.json()
console.log('Preview requested',deployment.id,deployment.url)
