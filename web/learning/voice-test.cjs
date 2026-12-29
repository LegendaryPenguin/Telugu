// No browser permissions or model downloads. Exercise the production React bundle
// against a minimal in-memory DOM and simulated media and network events.
if(!process.argv[2]){
  const {execFileSync}=require('node:child_process')
  for(const test of ['full','learn','chat','edit','pause','hidden','silent','correction','stopChat'])
    execFileSync(process.execPath,[__filename,test],{stdio:'inherit'})
  process.exit(0)
}
const vm=require('vm'),fs=require('fs'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync('dist/'+n,'utf8')
const src=read(read('index.html').match(/assets\/speaking-[a-z0-9]+\.js/)[0]).split('Sg({immediate:!0});')[0]
const memory=new Map([['telugu-local-ai-v1','fixture']])
const localStorage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)}
class Elem extends EventTarget{
 constructor(name,doc){super();this.nodeName=this.tagName=name.toUpperCase();this.ownerDocument=doc;this.nodeType=name==='#'?3:1;this.style={setProperty(){}};this.namespaceURI='http://www.w3.org/1999/xhtml';this.attributes={};this.childNodes=[];this.relList={supports:()=>true};this.options=[]}
 setAttribute(k,v){this.attributes[k]=v}
 setAttributeNS(n,k,v){this.setAttribute(k,v)}
 getAttribute(k){return this.attributes[k]}
 removeAttribute(k){delete this.attributes[k]}
 appendChild(e){this.insertBefore(e,null)}
 insertBefore(e,x){if(e.parentNode)e.parentNode.removeChild(e);e.parentNode=this;this.childNodes.splice(x?this.childNodes.indexOf(x):this.childNodes.length,0,e)}
 removeChild(e){this.childNodes.splice(this.childNodes.indexOf(e),1);e.parentNode=null}
 set textContent(v){this.childNodes=[];this.content=v}
 get textContent(){return this.nodeType===3?this.nodeValue:(this.content||'')+this.childNodes.map(c=>c.textContent).join('')}
 get firstChild(){return this.childNodes[0]}
 get lastChild(){return this.childNodes.at(-1)}
 get nextSibling(){return this.parentNode?.childNodes[this.parentNode.childNodes.indexOf(this)+1]||null}
 focus(){}
 scrollIntoView(){}
 getBoundingClientRect(){return {top:0,bottom:40}}
 get props(){return this[Object.keys(this).find(k=>k.startsWith('__reactProps'))]||{}}
}
const doc=new Elem('document');doc.nodeType=9;doc.createElement=n=>new Elem(n,doc);doc.createElementNS=(_,n)=>doc.createElement(n)
doc.createTextNode=t=>Object.assign(doc.createElement('#'),{nodeValue:t})
doc.body=doc.createElement('body');doc.activeElement=doc.body;doc.documentElement=doc.createElement('html')
const container=doc.createElement('div')
const win=new EventTarget();win.window=win.top=win.self=win;win.scrollTo=()=>{}
win.HTMLIFrameElement=class{};win.HTMLElement=Elem
win.SpeechSynthesisUtterance=class{}
win.speechSynthesis={getVoices:()=>[{localService:true,lang:'en-US'}],speak:msg=>{
  if(recording)logs.push('English prompt over mic')
  speaking++
  setTimeout(()=>{speaking--;msg.onend()},35)
},cancel(){}}
const ms=n=>new Promise(r=>setTimeout(r,n))
let speaking=0,recording=0,nmic=0,recorders=[],logs=[],words=[],calls=[],silent=false
class Sound {
 constructor(src){this.src=src}
 async play(){if(recording)logs.push('overlap mic before speaker');speaking++;this.active=true;this.timer=setTimeout(()=>{this.pause();this.onended?.()},60)}
 pause(){if(this.active)speaking--;this.active=false;clearTimeout(this.timer)}
}
class Recorder{
 constructor(stream){this.stream=stream;this.state='inactive';recorders.push(this)}
 start(){this.state='recording'}
 stop(){if(this.state!=='recording')return;this.state='inactive';setTimeout(()=>{this.ondataavailable({data:new Blob(['fixture'])});this.onstop()},1)}
}
class AC{
 constructor(){this.state='running'}
 async resume(){}
 async close(){this.state='closed'}
 createMediaStreamSource(){return {connect(){},disconnect(){}}}
 createAnalyser(){let i=0;return {fftSize:20,disconnect(){},getFloatTimeDomainData(data){data.fill(++i<7&&!silent ? .1 : 0)}}}
}
const navigator={mediaDevices:{async getUserMedia(){
 if(speaking)logs.push('overlap speaker before mic')
 if(recording)logs.push('two mics')
 nmic++;recording++;let live=true
 return {getTracks(){return [{stop(){if(live)recording--;live=false}}]}}
}}}
const location={origin:'https://telugu-app.vercel.app',hostname:'telugu-app.vercel.app',hash:''}
const fetch=async (url,opt)=>{
 const path=url.replace('http://127.0.0.1:8765','')
 let result={}
 if(path==='/health')result={service:'Nischays Ai',ready:true,ok:true}
 if(path.startsWith('/v1/transcribe')){result={text:words.shift()||'namaste'};calls.push('transcribe')}
 if(path==='/v1/telugu'){calls.push(JSON.parse(opt.body));result={te:'ఏం చేస్తున్నావు?',reply:'em chestunnav?',english:'What are you doing?',meaning:'I am well.',tip:'Try the short form.',hint:'chaduvutunnaanu · I’m studying.'}}
 return {ok:true,json:async()=>result,blob:async()=>new Blob(['a'])}
}
let now=0
const env={document:doc,window:win,console,localStorage,location,navigator,MediaRecorder:Recorder,AudioContext:AC,performance:{now:()=>now},Audio:Sound,fetch,AbortController,AbortSignal,URL,Blob,Event,HTMLElement:Elem,Node:Elem,clearTimeout,setTimeout:(f,t)=>setTimeout(f,Math.min(t,Math.ceil(t/8))),setInterval,clearInterval}
Object.assign(win,env,{setInterval:(fn,t)=>setInterval(()=>{now+=t;fn()},4)})
doc.defaultView=win
env.aiFixture=JSON.parse(read('audio/elevenlabs-playback.json'));env.audioKeys=JSON.parse(read('audio/manifest.json'))
const {Coach,lo,s,Xy,Strict}=vm.runInNewContext(src+';ai=aiFixture;for(const k of audioKeys)cs.add(k);({Coach,lo,s,Xy,Strict:Yh.StrictMode})',env)
const root=lo.createRoot(container)
const render=(type,props={})=>root.render(s.jsx(Strict,{children:s.jsx(type,props)}))
const nodes=t=>[t,...t.childNodes.flatMap(nodes)]
const find=v=>nodes(container).find(n=>typeof v==='string'?n.textContent===v&&n.nodeName==='BUTTON':v(n))
const display=()=>container.textContent.slice(-650)
async function wait(v){
 for(let i=0;i<450;i++){if(typeof v==='function'?v():display().includes(v))return;await ms(10)}
 throw Error('Missing '+v+' in '+display())
}
async function click(v){await wait(()=>find(v));const n=find(v);assert(!n.props.disabled);n.props.onClick();await ms(15)}
async function lesson(step){
 localStorage.setItem('speaking-v2:session3:family-greet',JSON.stringify({step,seen:[],warm:[],missed:[],correct:0}))
 render(Xy,{moduleId:'family-greet',onExit(){}})
 await wait('Start hands-free')
}
const test=process.argv[2]
;(async()=>{
 await ms(40)
 if(test==='correction'){
   words=['nenu baagunnaanu meeru enti','nenu baagunnaanu meeru']
   function Test(){
     const voice=Coach.useVoice()
     return s.jsx(Coach.Say,{voice,reply:Coach.get('greet-3'),onDone:()=>voice.pause()})
   }
   render(Test);await click('Start hands-free');await wait('Almost there')
   await wait('✓ Meaning matches');await wait('Got it');assert.equal(nmic,2)
   assert(memory.has('speaking-v2:guidedRetries'))
 }else if(test==='stopChat'){
   render(Coach.Pair);await click('Start conversation');await wait('Sending shortly…')
   await click('Pause');await ms(300);assert.equal(calls.length,1)
   await click('Edit words');find(n=>n.nodeName==='INPUT').props.onChange({target:{value:'sare'}})
   await ms(30);find(n=>n.nodeName==='FORM').props.onSubmit({preventDefault(){}})
   await click('Send reply');await wait('I am well.')
   assert.equal(calls[1].heard,'sare')
 }else if(test==='chat'){
   words=['nenu baagunnaanu','chaduvutunnaanu']
   render(Coach.Pair)
   await click('Start conversation');await wait('I am well.');await wait('chaduvutunnaanu')
   await wait(()=>calls.filter(c=>c.mode==='chat').length===2)
   await wait('Listening…');await click('Finish and review');await wait('Try next time')
   assert.equal(calls.filter(c=>c.mode==='chat')[1].recent.length,2)
   assert(memory.has('speaking-v2:chatReview'))
 }else if(test==='learn'){
   words=['namaste','etlaa unnaavu','nenu baagunnaanu nuvvu']
   await lesson(1);await click('Start hands-free');await wait('Hands-free on · Mic off')
   assert.equal(nmic,3);await click('Pause')
 }else if(test==='pause'||test==='hidden'){
   await lesson(8);await click('Start hands-free');await wait('Listening…')
   if(test==='pause')await click('Pause')
   else{doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'))}
   await ms(300);assert.equal(calls.length,0)
 }else if(test==='edit'){
   words=['something else']
   await lesson(8);await click('Start hands-free');await wait('Edit what I said')
   await click('Edit what I said');find(n=>n.nodeName==='INPUT').props.onChange({target:{value:'namaste'}})
   await ms(30);find(n=>n.nodeName==='FORM').props.onSubmit({preventDefault(){}})
   await wait('✓ Meaning matches');await click('Got it');await wait('Start hands-free')
 }else if(test==='silent'){
   silent=true
   await lesson(8);await click('Start hands-free');await wait('Paused after silence');assert.equal(calls.length,0)
 }else{
   words=['namaste','etlaa unnaavu','nenu baagunnaanu nuvvu','namaste','nenu baagunnaanu nuvvu']
   await lesson(8);await click('Start hands-free')
   await wait('Conversation · 1 of 2');await wait('Practice with your AI partner')
   assert.equal(nmic,5)
   await click('Practice with your AI partner');await wait('Start conversation')
 }
 await ms(100);assert.equal(recording,0);assert.deepEqual(logs,[])
 console.log('Passed',test,nmic,'mic starts',calls.length,'requests')
 process.exit(0)
})().catch(e=>{console.error(e.message,display(),nmic,logs,calls);process.exit(1)})
