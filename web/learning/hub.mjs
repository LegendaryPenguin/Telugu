export function createHub(api) {
  const {React,course,useStore,due,audio,reviewId,Penguin,Household,Recorder,ListenPacks}=api
  const {createElement:h,useState,useEffect}=React
  const tools=practiceTools(api)
  const session=sessions(api,tools)
  const local=localTools(api,tools)
  const {friends,storage,button,text,label,Example,Pattern,get,position}=tools
  const units=[...new Set(course.map(m=>m.unit))]
  const title=t=>h('h2',{className:'tc-title'},t)
  const all=course.concat(friends)
  const fold=(name,content,key=name)=>h('details',{key,className:'tc-panel'},h('summary',null,name),content)
  function Situation({open}) {
    const [mode,choose]=useState('Friends')
    const scenarios=mode==='Friends'?friends:course.filter(m=>m.kind==='roleplay'&&(mode==='Group'?['family-practice-9','family-practice-11','family-exchange-0','family-exchange-2','family-exchange-10'].includes(m.id):m.id.startsWith('family-practice-')))
    return h('section',{className:'tc-list'},label('Speak • Real situations'),title('Who are you talking to?'),
      h('div',{className:'tc-tabs'},['Friends','Family','Group'].map(t=>button(t,()=>choose(t),mode===t?'selected':'quiet',{key:t,'aria-pressed':t===mode}))),
      scenarios.map(m=>button(h(React.Fragment,null,h('strong',null,m.title),h('small',null,m.setting)),()=>open(m.id),'row',{key:m.id})))
  }
  function Drill({module}) {
    const [index,change]=useState(0),[shown,show]=useState(false)
    const ph=module.turns[index]
    return h('section',{className:'tc-panel'},label('Listen first • '+(index+1)+' of '+module.turns.length),
      text(module.setting),h(api.AudioButtons,{text:ph.partner.te,variant:'partner'}),text(ph.situation,'tc-tip'),
      h(Recorder,{key:index,onStart:()=>show(false)}),
      !shown?button('I said it • Compare answers',()=>show(true),'primary'):
      h('div',null,label('Your friend'),text(ph.partner.roman,'tc-roman'),text(ph.partner.en),
        label('One possible reply'),h(Example,{p:ph.reply}),
        button(index+1===module.turns.length?'Go again':'Next turn',()=>{audio.stop();show(false);change((index+1)%module.turns.length)},'primary')))
  }
  function Tab({tab,open}){
    const state=useStore(x=>x)
    const [search,query]=useState('')
    const [ids,setIds]=useState(()=>storage.get('saved')||[])
    useEffect(()=>{
      const sync=()=>setIds(storage.get('saved')||[])
      window.addEventListener('saved-phrases',sync)
      return ()=>window.removeEventListener('saved-phrases',sync)
    },[])
    const queue=due(Date.now()),saved=ids.map(id=>api.phrases.find(p=>p.id===id)).filter(Boolean)
    const completed=course.filter(m=>state.course[m.id]?.completed).length
    const last=all.find(m=>m.id===storage.get('last')&&position(m.id).step!==undefined)
    const next=last||course.find(m=>!state.course[m.id]?.completed)||course.find(m=>!state.course[m.id]?.learned)||course[0]
    const dueButton=()=>button(queue.length?'Review '+queue.length+' due prompts':'Review is up to date',()=>open(reviewId),'option',{disabled:!queue.length})
    const focus=next.kind==="lesson"?next:course.find(m=>m.kind==="lesson"&&m.unit===next.unit)||course[0]
    const start=[0,1,4,0,1,3,2,4,2,3,0,1,3,2][Math.max(0,units.indexOf(focus.unit))]
    const pick=Array.from({length:friends.length},(_,i)=>(start+i)%friends.length).find(i=>!state.course[friends[i].id]?.completed)??start
    useEffect(()=>()=>audio.stop(),[])
    if(tab==='course') {
      const term=search.trim().toLowerCase()
      const results=all.filter(m=>[m.title,m.unit,m.goal,...api.lessonPhrases(m).flatMap(p=>[p.roman,p.en])].join(' ').toLowerCase().includes(term))
      return h('div',{className:'tc-list'},h('input',{type:'search',className:'tc-search',value:search,placeholder:'Find a lesson, meaning or Telugu phrase', 'aria-label':'Find a lesson',onChange:e=>query(e.target.value)}),
        term&&(results.length?results.map(m=>button(m.title,()=>open(m.id),'option',{key:m.id})):text('No matching lesson. Try “tea”, “friend” or “repu”.')),
        fold('Browse all '+Object.keys(guides).length+' patterns',course.filter(m=>m.kind==='lesson').map(m=>m.id.slice(7)).map(key=>fold(guides[key][0]+' · '+api.course.find(m=>m.id==='family-'+key).title,h(Pattern,{lesson:key,initial:true}),key))),
        button('Practice sounds in English letters',()=>open('primer'),'link'))
    }
    if(tab==='talk')return h('div',{className:'tc-list'},h(local.Pair),fold('Build your own sentences',h(session.Builder,{full:true})),h(Situation,{open}),
      text('Use the mic for speech recognition or practice without recording. Your browser may send audio to its speech service. For playback alone, use the voice note below.'),
      fold('Practice a voice note and listen back',h(Drill,{module:friends[pick]})))
    if(tab==='review')return h('section',{className:'tc-list'},label('Review • Listen and speak'),title('What needs another try?'),
      dueButton(),queue.slice(0,5).map(({kind,phrase:p})=>fold((kind==='listen'?'Listen':'Say')+' · '+p.en,h(Example,{p}),kind+p.id)),
      h(session.Bank,{open}),title('Saved phrases'),saved.length?saved.map(p=>fold(p.en,h(Example,{p}),p.id)):text('Tap “Save in Review” in a lesson to keep a phrase here. Say it before you reveal the answer.'),
      h(Household),fold('Your progress and backup',h('div',null,units.map(unit=>{
        const lessons=course.filter(m=>m.unit===unit)
        return text(unit+' · '+lessons.filter(m=>state.course[m.id]?.completed).length+'/'+lessons.length+' practiced · '+lessons.filter(m=>state.course[m.id]?.learned).length+' learned')
      }),button('Export my progress',()=>{
        const extra=Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('speaking-v2:')).map(k=>[k,storage.get(k.slice(12))]))
        const url=URL.createObjectURL(new Blob([JSON.stringify({courseState:state,extra})],{type:'application/json'}))
        const a=document.createElement('a');a.download='telugu-progress.json';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
      }))))
    const bank=session.skills()
    const weak=Object.values(bank).filter(r=>r.sayMiss||r.listenMiss).length
    const previous=course.filter(m=>state.course[m.id]?.completed).sort((a,b)=>state.course[b.id].at-state.course[a.id].at)[0]
    const review=last?position(last.id).warm.length:session.warmup(next,api.warmup(next,Date.now())).length
    const unitIndex=units.indexOf(next.unit)+1
    const scene=next.kind==='roleplay'
    const parts=[
      ...(review?[[weak?'Revisit tricky phrases':'Recall earlier phrases','Start with a short warm-up.']]:[]),
      ...(!scene?[['Listen and copy',api.lessonPhrases(next).length+' phrases with English meanings.'],['Change the pattern',guides[next.id.slice(7)][0]]]:[]),
      ['Answer out loud',next.turns.length+' turns · '+(scene?'Use the cues if you need them.':'Try the conversation from memory.')],
      ['Take it into real life','Finish with a small task for a friend or relative.']
    ]
    return h('section',{className:'tc-list'},
      h('div',{className:'tc-hero'},label('Today   /   Unit '+(unitIndex||'practice')+' · '+(scene?'Conversation':'About 15 min')),
        h('div',{className:'tc-lead'},h('div',null,title(next.title),text(next.goal)),h(Penguin,{mood:'wave',size:79})),
        h('div',null,h('progress',{value:completed,max:course.length,'aria-label':'Course progress'}),text(completed+' of '+course.length+' activities practiced')),
        button(last?'Resume • Step '+(position(last.id).step+1):'Start today’s session',()=>open(next.id),'hero')),
      h('section',{className:'tc-panel'},label(last?'Your session':'Today’s plan'),
        parts.map(([title,copy],i)=>h('div',{className:'tc-step',key:i},h('span',null,i+1),h('div',null,h('strong',null,title),text(copy))))),
      previous&&!storage.get('mission:'+previous.id)&&h(session.Mission,{m:previous,key:previous.id}),
      queue.length?dueButton():null,
      fold('How to practice',h('div',null,text('Play the question, answer out loud, then check the example. Use the turtle for slower audio.'),
        text('Telugu and optional Hindi hints use English letters. You can practice without a microphone.'),
        button('Hear the sound guide',()=>open('primer')))))
  }
  function Navigation({tab,select}){
    return h('div',{className:'tc-nav'},[['today','Today','M4 11L12 4l8 7v9h-6v-6h-4v6H4z'],['course','Course','M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'],['talk','Speak','M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10v1a7 7 0 0 0 14 0v-1M12 18v4'],['review','Review','M4 11a8 8 0 1 1 2 7M4 5v6h6M12 8v5l3 2']].map(([id,name,path])=>
      button(h(React.Fragment,null,h('svg',{width:21,height:21,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:2,strokeLinejoin:'round',strokeLinecap:'round','aria-hidden':true},h('path',{d:path})),name),()=>{audio.stop();select(id);window.scrollTo(0,0)},tab===id?'active':'',{key:id,'aria-current':tab===id?'page':undefined})))
  }
  return {...tools,...session,...local,Tab,Navigation,romanize}
}
