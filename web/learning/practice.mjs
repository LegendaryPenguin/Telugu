export function practiceTools(api) {
  const {React,phrases,AudioButtons,saveReview,recordScore}=api
  const {createElement:h,useState,useEffect}=React
  const guide=makeGuide(phrases)
  const byId=new Map(phrases.map(p=>[p.id,p]))
  const get=id=>byId.get('family-'+id)||byId.get(id)
  const button=(label,fn,kind='quiet',more={})=>h('button',{type:'button',className:'tc-btn '+kind,onClick:fn,...more},label)
  const text=(msg,cl='tc-copy')=>h('p',{className:cl},msg)
  const label=msg=>text(msg,'tc-label')
  const storage={
    get(k){try{return JSON.parse(localStorage.getItem('speaking-v2:'+k))}catch{return null}},
    set(k,v){try{localStorage.setItem('speaking-v2:'+k,JSON.stringify(v))}catch{}}
  }
  const friends=[
    ['Catch up after class','Your friend calls while you’re studying. Check in and make time to talk.',[
      ['fast-2','register-4','Tell them you’re doing well and ask about them.'],
      ['fast-3','doing-4','Say you’re studying.'],
      ['d8','free-3','Explain you’re busy right now.'],
      ['chat-okay','phone-3','Tell them you’ll call again.']]],
    ['Make lunch plans','Your friend wants to know if you’ve eaten. Decide when to eat.',[
      ['eating-5','eating-3','Say you haven’t eaten yet.'],
      ['eating-8','eating-9','Tell them you’re about to eat.'],
      ['chat-lunch','chat-yes','Agree to eat together.'],
      ['q6','drinks-2','Your friend asks what you want. Ask for tea.']]],
    ['Hear a friend’s story','Your friend has some news. React and ask what happened.',[
      ['story-1','why-1','Ask what happened.'],
      ['story-2','why-3','Ask what happened after that.'],
      ['story-3','chat-good','React to the good news.']]],
    ['Find each other','Your friend is looking for you. Listen for the local way of asking where you are.',[
      ['local-2','eta-1','Say you’re on your way.'],
      ['q3','eta-2','Tell them you’ll arrive in ten minutes.'],
      ['chat-arrive','arrived-2','Tell them you just arrived.']]],
    ['Reschedule a visit','You are still in a meeting. Arrange another time to meet.',[
      ['mixed-1','chat-still-meeting','Say the meeting is still going on.'],
      ['chat-come','days-2','Suggest meeting tomorrow.'],
      ['time-2','time-3','Say you’ll come at six.']]]
  ].map(([title,setting,rows],i)=>({
    id:'friends-'+i,unit:'Friends',kind:'roleplay',title,goal:setting,setting,coaching:0,
    turns:rows.map(([a,b,situation])=>({partner:get(a),reply:get(b),situation}))
  }))
  function Feedback({heard,goal,onDispute}){
    const result=guide.assess(heard,goal)
    return h('div',{className:'tc-feedback '+(result.score===100?'ok':''),role:'status'},
      label('What I heard'),result.roman&&text(result.roman,'tc-roman'),
      text(result.en||'I can’t translate this reliably. Compare with the example or try again.'),
      !result.en&&result.parts.length>0&&text('Words I recognize • '+result.parts.join(' · '),'tc-tip'),
      goal&&result.known&&text(result.tip,'tc-tip'),
      goal&&result.score===0&&text('Try saying “'+goal.roman+'” — '+goal.en,'tc-tip'),
      onDispute&&button('That’s not what I said',onDispute,'link'))
  }
  function confirmAttempt(goal,take,hinted,next){
    const result=guide.assess(take.heard,goal)
    if(take.self!==undefined) return next(take.self,take.choice,take.self?100:0)
    if(result.score===undefined||hinted)return next(false,take.choice,undefined)
    const at=Date.now()
    recordScore({phraseId:goal.id,score:result.score,at})
    saveReview(goal.id,result.score===100?null:{score:0,at})
    next(result.score===100,take.choice,result.score)
  }
  function SelfCheck({take,update}){
    return h('div',{className:'tc-pattern'},label('Self-check • optional'),text('Could you give a reply with this meaning before seeing the example?'),
      h('div',{className:'tc-tabs'},[true,false].map(ok=>button(ok?'Got it':'Review later',()=>update({...take,self:take.self===ok?undefined:ok}),take.self===ok?'selected':'quiet',{key:String(ok),'aria-pressed':take.self===ok}))),
      take.self!==undefined&&text(take.self?'Continue to count your own check.':'This will return in review.'))
  }
  function Bookmark({phrase}){
    const [ids,set]=useState(()=>storage.get('saved')||[])
    useEffect(()=>{
      const sync=()=>set(storage.get('saved')||[])
      window.addEventListener('saved-phrases',sync)
      return ()=>window.removeEventListener('saved-phrases',sync)
    },[])
    const saved=ids.includes(phrase.id)
    return button(saved?'Saved in Review':'Save in Review',()=>{
      const all=storage.get('saved')||[]
      const next=saved?all.filter(id=>id!==phrase.id):[...new Set([...all,phrase.id])]
      storage.set('saved',next);window.dispatchEvent(new Event('saved-phrases'))
    },'link',{'aria-pressed':saved})
  }
  function Example({p}){
    return h('div',{className:'tc-example'},text(p.roman,'tc-roman'),text(p.en),h(AudioButtons,{text:p.te}),h(Bookmark,{key:p.id,phrase:p}))
  }
  function ChangeOne({spec,track}){
    const [index,choose]=useState(0),[hidden,hide]=useState(true)
    const [frame,...opts]=spec
    const [,id,focus,meaning]=opts[index],p=get(id)
    const i=p.roman.toLowerCase().indexOf(focus)
    return h('section',{className:'tc-swap'},
      label('Try a variation'),text(frame,'tc-roman'),
      h('div',{className:'tc-tabs'},opts.map(([prompt],j)=>button(prompt,()=>{choose(j);hide(true)},index===j?'selected':'quiet',{key:prompt,'aria-pressed':index===j}))),
      hidden?h('div',null,text('Try the highlighted situation aloud. If it’s new, listen to the example first.'),button('Reveal the reply',()=>hide(false),'option')):
      h('div',null,h('p',{className:'tc-roman'},i<0?p.roman:h(React.Fragment,null,p.roman.slice(0,i),h('mark',null,p.roman.slice(i,i+focus.length)),p.roman.slice(i+focus.length))),
        text(p.en),text(focus+' = '+meaning,'tc-tip'),h(AudioButtons,{text:p.te}),
        track?h('div',{className:'tc-tabs'},[true,false].map(ok=>button(ok?'I said it':'Try again',()=>{
          storage.set('variations',{...(storage.get('variations')||{}),[track]:{ok,time:Date.now()}})
          if(ok)choose((index+1)%opts.length)
          hide(true)
        },'option',{key:String(ok)}))):button('Try another',()=>{choose((index+1)%opts.length);hide(true)},'link')))
  }
  function Pattern({lesson,initial=false}){
    const key=lesson?.replace(/^family-/,'');const data=guides[key]
    const [choice,set]=useState(null),[answer,reveal]=useState(false)
    const [hindi,toggle]=useState(storage.get('hindi')===true)
    if(!data)return null
    const [title,why,hint,ids]=data
    const list=ids.split(' ').map(get)
    const prompt=choice===null?null:list[choice]
    return h('div',{className:'tc-pattern'},
      label('How it works'),h('h3',null,title),text(why),
      hindi&&text('Spoken Hindi · '+hint,'tc-hint'),
      button(hindi?'Hide Hindi hints':'Hindi hint in English letters',()=>{
        storage.set('hindi',!hindi);toggle(!hindi)
      },'link'),
      swaps[key]&&h(ChangeOne,{spec:swaps[key]}),h('details',{open:initial||undefined},
        h('summary',null,'Practice the pattern'),
        text('Pick a meaning. Say it out loud before checking the example.'),
        list.map((p,i)=>button(p.en,()=>{set(i);reveal(false)},choice===i?'selected':'option',{key:p.id,'aria-pressed':choice===i})),
        prompt&&(answer?h('div',null,h(Example,{p:prompt}),button('Try the next one',()=>{set((choice+1)%list.length);reveal(false)})):
          button('Show me how to say it',()=>reveal(true),'primary'))))
  }
  function TeachExtra({phrase:p}){
    return h('div',null,h(Bookmark,{phrase:p}),text('2 · Tap Listen for normal speed.'))
  }
  function Sounds(){
    return h('section',{className:'tc-list'},label('Sound practice'),h('h2',null,'Listen, then copy the rhythm'),
      text('Use English letters as a guide. Play each example slowly, repeat it, then listen at normal speed.'),
      [['Long vowels','Hold aa in kaavaali and ee in neellu a little longer.','drinks-2','drinks-1'],
       ['Double consonants','Pause briefly on the doubled n in tinnaanu and the doubled k in ikkade.','eating-2','local-3'],
       ['Connected speech','Listen twice. The second speaker runs the same words together.','fast-1','fast-2'],
       ['Polite and casual','Notice how the ending changes when speaking respectfully to an elder and casually to a friend.','eating-1','eating-5']]
      .map(([title,body,a,b])=>h('details',{key:a,className:'tc-panel'},h('summary',null,title),text(body),h(Example,{p:get(a)}),h(Example,{p:get(b)}))))
  }
  const meanings={
    calls:'Hello, I’m well. / Yes, I can hear you.',people:'Where are they now?',
    table:'Please give me a little. / No, thank you.', 'check-in':'I’m working now.',
    meet:'Okay, let’s meet on that day at that time.',updates:'Let’s talk then. / I did that yesterday.',
    shop:'Please give me one plate. Is it that many rupees?',directions:'Okay, thanks!',
    gathering:'Shall I help?',news:'Really? What happened next?',local:'I’m right here. / I’ll be there in that many minutes.',
    'voice-notes':'I’m a little busy now. Let’s talk on that day at that time.'
  }
  function Transcript({line,pack}){
    return h('div',{className:'tc-pattern'},label('What they said'),text(romanize(line.te),'tc-roman'),text(line.meaning),
      label('One way to reply'),text(pack.model,'tc-roman'),text(meanings[pack.id]))
  }
  const checkpoint=id=>storage.get('session3:'+id)
  function usePosition(id,done,step,branch,food,warm,correct,missed,seen){
    useEffect(()=>{
      if(id==='family-review')return
      const current=done?null:{step,branch,food:food?.label,warm,correct,missed,seen}
      storage.set('session3:'+id,current)
      if(!done||storage.get('last')===id)storage.set('last',done?null:id)
    },[id,done,step,branch,food,warm,correct,missed])
    useEffect(()=>{window.scrollTo(0,0)},[step])
  }
  function position(id){
    const value=checkpoint(id)
    return value&&Array.isArray(value.warm)&&Number.isInteger(value.step)?value:{}
  }
  return {guide,ChangeOne,SelfCheck,Feedback,Bookmark,Pattern,TeachExtra,Example,Sounds,Transcript,confirmAttempt,position,usePosition,
    friends,get,storage,button,label,text}
}
