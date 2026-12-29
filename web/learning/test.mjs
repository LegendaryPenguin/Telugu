import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {guides} from './coaching.mjs'
import {swaps} from './swaps.mjs'
import {romanize} from './feedback.mjs'
const read=p=>fs.readFileSync('dist/'+p,'utf8')
const name=read('index.html').match(/assets\/speaking-[\w]+\.js/)[0]
const script=read(name).replace('return {...tools,...session,...local,Tab','return {testVoice:localTools,...tools,...session,...local,Tab')
assert.ok(read('sw.js').includes(name))
assert.equal(script.includes('lang:"te"'),false)
const previous={course:{'family-greet':{completed:true,bestPct:95}},custom:[],cards:{},speakingReview:{}}
const scope={document:{createElement:()=>({relList:{supports:()=>true}})},console,window:{},navigator:{},setTimeout,clearTimeout,
  localStorage:{getItem:key=>key==='telugu-speak-state-v1'?JSON.stringify(previous):null},location:{hostname:'example.com'}}
const runtime=vm.runInNewContext(script.split('Sg({immediate:!0});')[0]+'\n;({Coach,ch,dh,wy,zu,fh,qy,Or,ri})',scope)
const {Coach,ch,dh,wy,zu,fh,qy,Or,ri}=runtime
const {get,guide}=Coach
assert.equal(Or().course['family-greet'].bestPct,95)
assert.equal(ch.length,73)
assert.equal(new Set(ch.map(m=>m.id)).size,73)
assert.equal(zu.length,14)
assert.ok(zu.every(u=>u.lessons.length>=3))
assert.equal(Object.keys(swaps).length,49)
assert.equal(Object.keys(guides).length,49)
const recordings=JSON.parse(read('audio/elevenlabs-playback.json')).model
const others=new Set(JSON.parse(read('audio/manifest.json')))
const check=p=>{
  assert.ok(p?.te&&p.en&&p.roman,JSON.stringify(p))
  assert.ok(!/[\u0900-\u097f\u0c00-\u0c7f]/.test(p.en+p.roman+(p.note||'')))
  assert.ok(recordings[ri(p.te)]||others.has(ri(p.te)),p.id)
  assert.equal(guide.assess(p.te,p).score,100,p.id)
}
wy().forEach(check)
for(const lesson of [...ch,...Coach.friends,...dh]){
  assert.equal(fh(lesson.id),lesson)
  for(const alt of [false,true])for(const v of qy(lesson,alt)){
    if(['recall','teach','listen'].includes(v.kind))check(v.phrase)
    if(v.partner)check(v.partner)
  }
  if(lesson.unit&&lesson.kind==='lesson'){
    const key=lesson.id.slice(7)
    assert.ok(guides[key]&&swaps[key],key)
    for(const id of guides[key][3].split(' '))check(get(id))
    for(const [,id,word] of swaps[key].slice(1)){
      const p=get(id)
      check(p);assert.ok(p.roman.toLowerCase().includes(word),word)
    }
  }
}
const coffee=guide.assess('నాకు కాఫీ కావాలి',get('drinks-2'))
assert.equal(coffee.en,'I’d like coffee.')
assert.match(coffee.tip,/coffee.*tea/)
assert.equal(coffee.score,0)
assert.equal(guide.assess('నాకు టీ కావాలి',get('drinks-2')).score,100)
assert.equal(guide.assess('టీ కావాలి',get('drinks-2')).score,100)
assert.match(guide.assess('తిన్నవా?',get('eating-1')).tip,/elder/)
const unknown=guide.assess('నాకు ఎక్స్ కావాలి',get('drinks-2'))
assert.ok(unknown.parts.length>0&&!unknown.en&&unknown.score===undefined)
assert.ok(!/[\u0900-\u097f\u0c00-\u0c7f]/.test(romanize('తెలుగు हिन्दी నమస్తే')))
assert.equal(guide.assess('',get('greet-1')).score,undefined)
console.log('Passed: original progress, all lessons, variants, audio references, meaning, register, unknown speech and worker manifest.')

import {compose,recordSkill} from './session.mjs'
const excluded=['family-greet-4','family-eating-11','family-repair-1','family-repair-2','family-repair-3','u2','u3','u4']
for(const id of excluded)assert.equal(wy().some(p=>p.id===id),false)
assert.equal(fh('family-repair'),undefined)
assert.doesNotMatch(JSON.stringify([...ch,...dh,...Coach.friends]),/ask (them )?(for a repeat|to slow down)|inkosaari chepp|artham kaaledu|nemmadigaa|malli chepp/i)
assert.doesNotMatch(script,/Show repeat phrase|I asked them to repeat"\}\)|use a repeat request/)
const prepared=new Set()
scope.recordings=JSON.parse(read('audio/elevenlabs-playback.json'))
scope.audioKeys=[...others]
vm.runInNewContext('ai=recordings;for(const hash of audioKeys)cs.add(hash)',scope)
for(const m of [...ch,...Coach.friends]){
  const plan=qy(m,false,[...prepared])
  if(m.kind==='lesson'){
    assert.ok(plan.some(s=>s.kind==='pattern'))
    assert.ok(plan.some(s=>s.kind==='listen'),m.id)
  }
  for(const s of plan){
    if(s.kind==='teach')prepared.add(s.phrase.id)
    if(s.kind==='preview')for(const p of s.lines){check(p);prepared.add(p.id)}
    if(s.kind==='listen')assert.ok(s.options.includes(s.phrase.en)&&s.options.length>=2)
    if(s.phrase)assert.ok(prepared.has(s.phrase.id),m.id+' '+s.phrase.id)
    if(s.partner)assert.ok(prepared.has(s.partner.id),m.id+' '+s.partner.id)
    if(s.choices)for(const p of s.choices.replies)assert.ok(prepared.has(p.id))
  }
  for(const s of qy(m,true,[])){
    if(s.partner)assert.ok(prepared.has(s.partner.id))
    if(s.phrase)assert.ok(prepared.has(s.phrase.id))
  }
}
assert.equal(ch[5].id,'family-exchange-0')
assert.equal(ch[10].id,'family-exchange-3')
assert.equal(ch[14].id,'family-practice-1')
assert.equal(ch[3].core.includes(get('doing-4')),true)
assert.equal(qy(ch[0],false).filter(s=>s.kind==='preview').length,0)
assert.equal(qy(ch[0],false).filter(s=>s.kind==='listen').length,3)
assert.ok(qy(ch[5],false,[]).some(s=>s.kind==='preview'))
assert.ok(!qy(ch[5],false,[...prepared]).some(s=>s.kind==='preview'))
const now=new Date(2026,3,1,10).getTime()
let skill=recordSkill({},'listen',true,'first',now)
skill=recordSkill(skill,'speak',true,'first',now)
skill=recordSkill(skill,'speak',true,'scene',now+400)
assert.ok(!skill.mastered)
assert.ok(!recordSkill(skill,'speak',true,'first',now+86400000).mastered)
skill=recordSkill(skill,'speak',true,'scene',now+86400000)
assert.equal(skill.mastered,true)
assert.equal(recordSkill(skill,'listen',false,'scene').mastered,false)
for(let i=0;i<4;i++)for(let j=0;j<4;j++){
  const p=compose(i,j)
  assert.ok(guide.identify(p.te)?.en)
  assert.equal(guide.assess(p.te,p).score,100)
}
assert.match(guide.assess('నాకు కాఫీ వద్దు',compose(1,0)).tip,/don’t want.*kaavaali/)
assert.equal(guide.assess('naa peru Maya',get('introduce-1')).score,undefined)
console.log('Passed: activity order, prerequisites, excluded prompts, spoken patterns, listening and mastery.')

// Exercise the actual bundled voice UI with controlled input, without a mic or a laptop.
assert.equal(typeof Coach.Say,'function')
assert.equal(typeof Coach.Pair,'function')
assert.ok(!script.includes('Recording saved for replay. Speech scoring is unavailable in this browser.'))
const memory=new Map()
scope.localStorage.removeItem=k=>memory.delete(k)
scope.localStorage.setItem=(k,v)=>memory.set(k,v)
scope.localStorage.getItem=k=>memory.get(k)??null
scope.Blob=Blob
scope.AbortSignal=AbortSignal
scope.URL=URL
let requests=[],health={ok:true,service:'Nischays Ai',ready:true}
scope.fetch=async (u,options)=>{
  requests.push([u,options])
  return {ok:true,json:async()=>u.endsWith('/pair')?{token:'x'.repeat(43)}:u.endsWith('/health')?
      health:{text:'నమస్తే'}}
}
const setup=vm.runInNewContext(`(function(){
  let state=[],index=0
  const ui={createElement:(tag,props,...children)=>typeof tag==='function'?tag({...props,children}):{tag,props,children},
    useState:init=>{const i=index++;if(!(i in state))state[i]=typeof init==='function'?init():init;return [state[i],v=>state[i]=v]},
    useRef:v=>({current:v}),useEffect:()=>{}}
  const api={React:ui,AudioButtons:()=>null,audio:{stop(){}},canRecord:()=>true,recognizer:{available:()=>true,
      scoreAttempt:async()=>({heardText:'namaste!'})},useRecorder:()=>({status:'idle'}),phrases:wy()}
  return {ui:Coach.testVoice(api,{...Coach,Bookmark:()=>null,label:v=>ui.createElement('label',{},v),text:v=>ui.createElement('p',{},v),button:(v,onClick)=>ui.createElement('button',{onClick},v)}),reset:()=>{index=0;state=[]},render:(c,props={})=>{index=0;return c(props)}}
})()`,scope)
const nodes=v=>Array.isArray(v)?v.flatMap(nodes):v&&typeof v==='object'?[v,...nodes(v.children)]:[]
const scan=(tree,name)=>nodes(tree).find(n=>n.children?.includes(name))
let screen=setup.render(setup.ui.Pair)
assert.ok(scan(screen,'Basic mode'))
assert.ok(!nodes(screen).some(n=>n.tag==='input'))
assert.equal(requests.length,0)
scope.location.hash='#telugu-connect='+'a'.repeat(48)
await setup.ui.launch()
assert.equal(requests.length,0)
scope.location.origin='https://telugu-app.vercel.app'
scope.location.pathname='/'
scope.location.search=''
scope.history={replaceState:(_,__,url)=>{assert.equal(url,'/');scope.location.hash=''}}
scope.document.hidden=true
scope.window.top={}
await setup.ui.launch()
assert.equal(requests.length,0)
scope.window.self=scope.window.top
await setup.ui.launch()
assert.equal(scope.location.hash,'')
assert.equal(JSON.parse(requests[0][1].body).code,'a'.repeat(48))
setup.reset()
assert.ok(scan(setup.render(setup.ui.Pair),'Local AI ready'))
assert.equal(await setup.ui.transcribe(new Blob(['audio'])),'నమస్తే')
assert.equal(requests.length,3)
for(const [url,opt] of requests){
  assert.equal(new URL(url).origin,'http://127.0.0.1:8765')
  assert.equal(opt.redirect,'error')
  if(!url.endsWith('/pair'))assert.equal(opt.headers.Authorization,'Bearer '+'x'.repeat(43))
}
// A normal repeat visit should only check readiness, without issuing another credential.
health.ready=false
await setup.ui.launch()
setup.reset()
assert.ok(scan(setup.render(setup.ui.Pair),'Getting your AI ready…'))
assert.equal(requests.length,4)
assert.ok(requests.at(-1)[0].endsWith('/health'))
health.failed=true
await setup.ui.refresh()
setup.reset()
assert.ok(scan(setup.render(setup.ui.Pair),'Some AI features could not start'))
const originalFetch=scope.fetch
scope.fetch=async()=>{throw Error('offline')}
await setup.ui.refresh()
setup.reset()
assert.ok(setup.ui.paired())
assert.ok(scan(setup.render(setup.ui.Pair),'Waiting for your PC'))
scope.fetch=originalFetch
health.ready=true
await setup.ui.refresh()
setup.reset()
assert.ok(scan(setup.render(setup.ui.Pair),'Local AI ready'))
scan(setup.render(setup.ui.Pair),'Disconnect this browser').props.onClick()
assert.ok(!setup.ui.paired())
await setup.ui.launch()
assert.equal(requests.length,6)
assert.equal(requests.filter(([u])=>u.endsWith('/pair')).length,1)
memory.clear()
setup.reset()
const say=()=>setup.render(setup.ui.Say,{reply:get('greet-1'),onDone(){}})
await scan(say(),'Tap to speak').props.onClick()
const correct=say()
assert.ok(scan(correct,'Continue'))
assert.ok(!scan(correct,'One way to say it'))
assert.ok(!scan(correct,'Got it'))
assert.equal(requests.length,6)
console.log('Passed: automatic local launch, readiness, offline recovery, disconnect, one correct result.')
setup.reset()
const noMic=()=>setup.render(setup.ui.Say,{reply:get('greet-1'),onDone(){}})
scan(noMic(),'Compare without recording').props.onClick()
const compare=noMic()
assert.ok(scan(compare,'Got it')&&scan(compare,'Compare your answer'))
assert.ok(!scan(compare,'✓ Meaning matches'))
assert.equal(requests.length,6)
for(const input of ['nenu baagunnaanu meeru enti','నేను బాగున్నాను మీరు ఏంటి']){
  const advice=guide.assess(input,get('greet-3'))
  assert.ok(advice.fix&&advice.tip.includes('Meeru')&&advice.score===undefined)
  assert.ok(!advice.en.includes('తెలుగు'))
}
for(const input of ['baagunnaanu meeru','bagunnanu meeru'])assert.equal(guide.assess(input,get('greet-3')).score,100)
assert.notEqual(guide.assess('baagunnaanu nuvvu',get('greet-3')).score,100)
assert.equal(guide.assess('mee perenti',get('introduce-2')).score,100)
assert.ok(script.includes('Coach.useVoice(w)')&&script.includes('Coach.LessonTalk,{lesson:e}'))
assert.ok(script.includes('voice:hands,reply:xe')&&script.includes('Start hands-free'))
console.log('Passed: greeting feedback, alternate wording, hands-free course and lesson conversation hooks.')
