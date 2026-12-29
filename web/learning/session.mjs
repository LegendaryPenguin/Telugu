// Keep new material, listening, independent production and review distinct.
const localDay=ms=>new Date(ms).toDateString()
export function recordSkill(old,kind,success,context,now=Date.now()){
  const r={...old,last:now}
  if(kind==='show'||success===undefined)return r
  const listening=kind==='listen'
  const flag=listening?'heard':'spoke'
  r[flag]=success
  if(!success){
    r.misses=(r.misses||0)+1
    r.mastered=false
    r[listening?'listenMiss':'sayMiss']=true
    if(!listening)delete r.first
  }else{
    r[listening?'listenMiss':'sayMiss']=false
    if(!listening){
      if(r.heard&&r.first&&localDay(r.first.time)!==localDay(now)&&context&&context!==r.first.context)r.mastered=true
      r.first??={time:now,context}
    }
  }
  return r
}
const stage=r=>r.mastered?'Mastered':r.spoke?'Speakable':r.heard?'Understood':'Introduced'
const missions=[
 'Greet a friend in Telugu and ask how they are. Listen for their answer.',
 'Ask a friend what they’re doing. Tell them what you’re doing too.',
 'Send a short voice note about your day without looking at the example.',
 'At lunch, ask a friend what they ate. Name one thing you ate too.',
 'Offer someone a drink. Tell them what you prefer.',
 'Make a plan with a friend and confirm the day out loud.',
 'Introduce yourself to a relative and ask about someone at home.'
]
const drinkWords=[['tea','tea','chai','టీ'],['coffee','coffee','coffee','కాఫీ'],['neellu','water','paani','నీళ్లు'],['paalu','milk','doodh','పాలు']]
const endings=[
 ['kaavaali','I want','chahiye','కావాలి'],['vaddu','I don’t want','nahi chahiye','వద్దు'],
 ['ishtam','I like','pasand hai','ఇష్టం'],['ishtam ledu','I don’t like','pasand nahi hai','ఇష్టం లేదు']
]
export function compose(noun,verb){
  const [word,meaning,hindi,te]=drinkWords[noun], [end,intent,hint,teEnd]=endings[verb]
  return {id:'build-'+noun+'-'+verb,roman:'naaku '+word+' '+end+'.',en:intent+' '+meaning+'.',te:'నాకు '+te+' '+teEnd+'.',hint:'Mujhe '+hindi+' '+hint+'.'}
}
export function sessions(api,tools){
  const {React,course,lessonPhrases,AudioButtons,phrases,canPlay,partnerVoice,choices,turnSteps}=api
  const {button,text,label,storage,get,Example,ChangeOne}=tools
  const {createElement:h,useState}=React
  const skills=()=>storage.get('skills')||{}
  function mark(p,kind,success,context){
    const bank=skills()
    if(kind==='speak'&&success===true){
      const extra=storage.get('guidedRetries')||{}
      if(extra[p.id]){delete extra[p.id];storage.set('guidedRetries',extra)}
    }
    bank[p.id]=recordSkill(bank[p.id],kind,success,context)
    storage.set('skills',bank)
  }
  function prepare(m,seen){
    const plan=[],core=m.kind==='lesson'?lessonPhrases(m):[]
    if(m.id==='family-greet')plan.push({kind:'start'})
    for(const p of core)plan.push({kind:'teach',phrase:p})
    if(m.id==='family-eating')plan.push({kind:'meal-vocabulary'})
    if(core.length)plan.push({kind:'pattern'})
    const pool=core.filter(p=>canPlay(p.te))
    for(const [i,p] of pool.entries()){
      const options=choices(p,core,i+9)
      if(options.length>1)plan.push({kind:'listen',phrase:p,options})
    }
    for(const phrase of core)plan.push({kind:'recall',phrase})
    // Both sides of a branch share one preparation list, so switching a
    // reply cannot shift the current index or skip the follow-up.
    const known=new Set([...seen,...core.map(p=>p.id)])
    const extra=[]
    for(const t of [...(m.turns||[]),...(m.variation||[])])for(const p of [t.partner,t.reply]){
      if(p&&!known.has(p.id)){extra.push(p);known.add(p.id)}
    }
    for(let i=0;i<extra.length;i+=3)plan.push({kind:'preview',lines:extra.slice(i,i+3)})
    return plan
  }
  function steps(m,alt,seen=Object.keys(skills())){
    return [...prepare(m,seen),...turnSteps(m,alt)]
  }
  function warmup(m,base){
    if(!m.unit)return base
    const bank=skills(),scheduled=new Set(base.map(v=>v.phrase.id))
    const retries=storage.get('guidedRetries')||{}
    const candidates=phrases.filter(p=>bank[p.id]&&!scheduled.has(p.id)&&!lessonPhrases(m).includes(p))
      .sort((a,b)=>Number(!!retries[b.id])-Number(!!retries[a.id])||priority(bank[b.id])-priority(bank[a.id])||bank[a.id].last-bank[b.id].last)
    const items=[...base]
    for(const p of candidates){
      if(items.length>=3)break
      const r=bank[p.id]
      if(!retries[p.id]&&(r.mastered||(!priority(r)&&localDay(r.last)===localDay(Date.now()))))continue
      const options=choices(p,candidates,items.length)
      items.push(!retries[p.id]&&r.listenMiss&&canPlay(p.te)&&options.length>1?
        {kind:'listen',phrase:p,review:true,options}:{kind:'recall',phrase:p,review:true})
    }
    return items
  }
  function priority(r){return r.sayMiss||r.listenMiss?3:!r.spoke?2:!r.heard?1:0}
  function Preview({lines,next}){
    return h('section',{className:'tc-list'},label('Before the conversation'),h('h2',{className:'tc-title'},'Listen for these lines'),
      text('These are new in this scene. Play each one and say it aloud before you begin.'),
      lines.map(p=>h(Example,{p,key:p.id})),button('Ready to talk',next,'primary'))
  }
  function Hindi({value}){
    const [show,toggle]=useState(!!storage.get('hindi'))
    return h('div',null,show&&text(value,'tc-hint'),button(show?'Hide Hindi':'Hindi hint in English letters',()=>{
      toggle(!show);storage.set('hindi',!show)
    },'link'))
  }
  function Builder({lesson,next,full=false}){
    const like=lesson==='prefer'
    const [noun,pick]=useState(like?1:0),[verb,choose]=useState(like?2:0)
    const [task,ask]=useState(null),[shown,reveal]=useState(false)
    const model=compose(noun,verb)
    function tabs(list,index,action){
      return h('div',{className:'tc-tabs'},list.map(([name,i])=>button(name,()=>action(i),index===i?'selected':'quiet',{key:i,'aria-pressed':index===i})))
    }
    const options=full?[0,1,2,3]:like?[2,3]:[0,1]
    const attempts=storage.get('built')||{}
    const order=options.flatMap(v=>[3,2,1,0].map(n=>compose(n,v))).sort((a,b)=>
      Number(attempts[a.id]?.passed??false)-Number(attempts[b.id]?.passed??false)||(attempts[a.id]?.time||0)-(attempts[b.id]?.time||0))
    const tryNew=()=>{ask(order.find(p=>p.id!==task?.id&&p.id!==model.id));reveal(false)}
    const check=pass=>{
      storage.set('built',{...attempts,[task.id]:{...task,passed:pass,time:Date.now()}})
      if(next&&pass)next()
      else if(!pass){pick(Number(task.id.split('-')[1]));choose(Number(task.id.split('-')[2]));ask(null);reveal(false)}
      else tryNew()
    }
    if(task)return h('section',{className:'tc-panel'},label('Your turn • speak from memory'),
      text(task.en,'tc-roman'),text(task.roman.split(' ')[1]+' = '+drinkWords[task.id.split('-')[1]][1]),
      h(api.Recorder,{key:task.id,onStart:()=>reveal(false)}),
      !shown?button('I said it • Check',()=>reveal(true),'primary'):
      h('div',{className:'tc-example'},text(task.roman,'tc-roman'),text(task.en),h(Hindi,{value:task.hint}),
        canPlay(task.te)&&h(AudioButtons,{text:task.te}),text('Did you say it before looking?'),
        button('Yes, I got it',()=>check(true),'primary'),button('Practice this again',()=>check(false),'option')),
      button('Back to the pattern',()=>ask(null),'link'),next&&button('Continue lesson',next,'link'))
    return h('section',{className:'tc-panel'},label('Build a sentence'),text('Change the drink, then change what you mean. Say each sentence aloud.'),
      tabs(drinkWords.slice(0,full||noun===3?4:3).map((p,i)=>[p[1],i]),noun,pick),
      tabs(options.map(i=>[endings[i][1],i]),verb,choose),
      h('div',{className:'tc-example','aria-live':'polite'},
        h('div',{className:'tc-parts'},[['Naaku','to me'],[drinkWords[noun][0],drinkWords[noun][1]],[endings[verb][0],endings[verb][1]]].map(([a,b])=>h('div',{key:a},h('strong',null,a),h('small',null,b)))),
        text(model.en),h(Hindi,{value:model.hint}),canPlay(model.te)&&h(AudioButtons,{text:model.te})),
      button('Try a new combination',tryNew,'primary'),next&&button('Continue lesson',next,'link'))
  }
  function PatternStep({m,next}){
    const id=m.id.slice(7)
    if(['drinks','prefer'].includes(id))return h(Builder,{lesson:id,next})
    const [name,why,hindi]=guides[id]
    return h('section',{className:'tc-list'},label('Change one part'),text(name,'tc-roman'),text(why),h(Hindi,{value:hindi}),
      h(ChangeOne,{spec:swaps[id],track:id}),button('Continue to listening',next,'primary'))
  }
  function Mission({m}){
    const i=course.indexOf(m)
    const message=i<0?'Send a friend a voice note about this situation.':i<15?missions[[0,0,0,1,1,2,3,1,4,4,3,5,5,6,5][i]]:
      'Try this with someone you know. '+m.goal
    const key='mission:'+m.id
    const [done,toggle]=useState(!!storage.get(key))
    return h('div',{className:'tc-panel'},label('Real-world mission'),text(message),
      button(done?'✓ Tried it in real life':'Mark as tried',()=>{storage.set(key,!done);toggle(!done)},done?'selected':'option',{'aria-pressed':done}))
  }
  function Bank({open}){
    const bank=skills(),built=Object.values(storage.get('built')||{})
    const [filter,select]=useState('All'),[query,search]=useState('')
    const rows=phrases.filter(p=>bank[p.id]).sort((a,b)=>bank[b.id].last-bank[a.id].last)
    const filters=['All','Introduced','Understood','Speakable','Mastered','Needs work','Not recent']
    const matches=(p,f)=>{
      const r=bank[p.id]
      return f==='All'||stage(r)===f||(f==='Needs work'&&(r.sayMiss||r.listenMiss))||(f==='Not recent'&&Date.now()-r.last>=7*86400000)
    }
    const visible=rows.filter(p=>matches(p,filter)&&(p.roman+' '+p.en).toLowerCase().includes(query.toLowerCase().trim()))
    const tested=Object.entries(storage.get('variations')||{})
    return h('details',{className:'tc-panel'},h('summary',null,'My vocabulary · '+rows.length+' phrases'),
      text('Understood = recognized by ear. Speakable = said successfully. Mastered = understood and said in different contexts on different days. A miss brings it back.'),
      h('div',{className:'tc-tabs tc-filters'},filters.map(f=>button(f+' · '+rows.filter(p=>matches(p,f)).length,()=>select(f),filter===f?'selected':'quiet',{key:f,'aria-pressed':filter===f}))),
      h('input',{className:'tc-search',placeholder:'Search words or meanings',value:query,onChange:e=>search(e.target.value),'aria-label':'Search vocabulary'}),
      visible.length?visible.map(p=>{
        const r=bank[p.id]
        return h('details',{key:p.id},h('summary',null,p.roman+' · '+stage(r)),text('Listening '+(r.heard?'✓':'—')+' · Speaking '+(r.spoke?'✓':'—')+' · '+(r.misses||0)+' misses · '+new Date(r.last).toLocaleDateString()),h(Example,{p}))
      }):text(rows.length?'No matches here yet.':'Your first phrases will appear as you practice.'),
      h('h3',{className:'tc-tip'},'Patterns you’ve tried'),
      tested.map(([id,r])=>button(guides[id][0]+' · '+(r.ok?'Said it':'Try again'),()=>open('family-'+id),'option',{key:id})),
      built.map(p=>h('p',{key:p.id,className:'tc-copy'},p.roman+' — '+p.en+' · '+(p.passed?'Said it':'Try again'))))
  }
  function level(v){
    if(!v)return ''
    if(v.kind==='teach')return 'Learn · Listen and repeat'
    if(v.kind==='listen')return v.review&&partnerVoice(v.phrase.te)?'Practice · Another voice':'Practice · Listen without the words'
    if(v.kind==='recall'&&!v.conversation)return 'Practice · Recall'
    return ''
  }
  return {steps,level,warmup,skills,mark,Preview,PatternStep,Builder,Mission,Bank}
}
