import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
import {guides} from './coaching.mjs'
import {swaps} from './swaps.mjs'
import {romanize} from './feedback.mjs'
const read=p=>fs.readFileSync('dist/'+p,'utf8')
const name=read('index.html').match(/assets\/speaking-[\w]+\.js/)[0]
const script=read(name)
assert.ok(read('sw.js').includes(name))
assert.equal(script.includes('lang:"te"'),false)
const previous={course:{'family-greet':{completed:true,bestPct:95}},custom:[],cards:{},speakingReview:{}}
const scope={document:{createElement:()=>({relList:{supports:()=>true}})},console,window:{},navigator:{},setTimeout,clearTimeout,
  localStorage:{getItem:key=>key==='telugu-speak-state-v1'?JSON.stringify(previous):null},location:{hostname:'example.com'}}
const runtime=vm.runInNewContext(script.split('Sg({immediate:!0});')[0]+'\n;({Coach,ch,dh,wy,zu,fh,qy,Or,ri})',scope)
const {Coach,ch,dh,wy,zu,fh,qy,Or,ri}=runtime
const {get,guide}=Coach
assert.equal(Or().course['family-greet'].bestPct,95)
assert.equal(ch.length,72)
assert.equal(new Set(ch.map(m=>m.id)).size,72)
assert.equal(zu.length,12)
assert.ok(zu.every(u=>u.lessons.length===6))
assert.equal(Object.keys(swaps).length,48)
assert.equal(Object.keys(guides).length,48)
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
