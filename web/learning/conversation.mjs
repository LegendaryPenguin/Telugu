// The companion accepts recent dialogue, audience, and learned phrases.
// Keep open conversation separate from the lesson's scored recall queue.
export function conversations(api,tools,local){
  const {React,phrases,audio}=api
  const {createElement:h,useState,useEffect,useRef}=React
  const {storage,get,button,label,text}=tools
  const {useVoice,Bar,Start,Capture,Prompt,Edit,useConnection,request,stop,Microphone,player}=local
  const scenes=[
    ['Check in','Say how you’re doing and ask about them.','fast-1','greet-2','register-4','greet-3'],
    ['After class','Say what you’re doing and find time for a call.','fast-3','doing-1','doing-4','doing-4'],
    ['Lunch plans','Talk about what you ate and decide what to eat next.','eating-5','eating-1','eating-3','eating-3'],
    ['Weekend plans','Pick a day and time to meet.','time-2','free-1','time-3','days-2'],
    ['On the way','Explain where you are and when you’ll arrive.','g6','place-1','place-2','place-2']
  ]
  function Recent(){
    const [line,set]=useState(()=>storage.get('chatReview'))
    if(!line?.reply)return null
    return h('details',{className:'tc-panel'},h('summary',null,'From your last conversation'),
      text('Say this from memory first.'),text(line.english,'tc-tip'),
      h('details',null,h('summary',null,'Check my answer'),text(line.reply,'tc-roman')),
      button('I’ve practiced this',()=>{storage.set('chatReview',null);set(null)},'link'))
  }
  function LessonTalk({lesson}){
    const state=useConnection(),[open,change]=useState(false)
    if(!open&&!['ready','legacy'].includes(state))return null
    return h('section',{className:'tc-panel tc-after'},
      label('Converse · Optional'),
      open?h(Talk,{lesson}):text('Use these phrases in a new conversation. Your lesson progress is already saved.'),
      button(open?'Close conversation':'Practice with your AI partner',()=>change(!open),open?'link':'quiet'))
  }
  function Talk({lesson}){
    const first=lesson?.turns?.find(t=>t.partner)
    const elderFirst=first&&/respectful|elder|aunt|uncle/i.test(first.partner.en+' '+first.situation)
    const [mode,select]=useState(elderFirst?'Elder':'Friend'),[scene,choose]=useState(0)
    const [lines,set]=useState([]),[working,busy]=useState(false),[error,warn]=useState('')
    const [draft,hear]=useState(''),[editing,edit]=useState(false),[finished,end]=useState(false)
    const [listenFirst,queue]=useState(true),[manual,single]=useState(false),[playing,playingNow]=useState(false)
    const [reveal,show]=useState(false),[help,hint]=useState(false)
    const seq=useRef(0),inflight=useRef(false)
    const voice=useVoice(finished),run=voice.mode==='local'
    const last=lines.at(-1),elder=mode==='Elder'
    const row=scenes[scene]
    const opener=first?.partner||get(row[elder?3:2])
    const suggested=first?.reply||get(row[elder?5:4])
    const situation=lesson?.setting||lesson?.goal||row[1]
    const bank=storage.get('skills')||{}
    const learned=phrases.filter(p=>bank[p.id]).sort((a,b)=>bank[b.id].last-bank[a.id].last)
    const familiar=learned.filter(p=>bank[p.id].spoke).length
    const target=last?{te:last.te,roman:romanize(last.reply),en:romanize(last.english)}:opener
    const started=!!(run||manual||draft||lines.length>0||working)
    const auto=run&&!working&&!editing&&!finished&&!draft
    useEffect(()=>()=>{seq.current++;stop()},[])
    useEffect(()=>{
      if(!run)queue(true)
    },[run])
    useEffect(()=>{
      if(!draft||editing||working||!run||error)return
      const id=setTimeout(()=>{if(!document.hidden)send()},1600)
      return ()=>clearTimeout(id)
    },[draft,editing,working,run,error])
    function reset(){
      seq.current++;inflight.current=false;voice.pause();single(false);set([]);warn('');hear('')
      busy(false);end(false);edit(false);queue(true);show(false);hint(false);playingNow(false)
    }
    function finish(){
      seq.current++;voice.pause();busy(false);end(true);playingNow(false)
      const useful=lines.find(l=>l.tip&&l.english&&l.reply)||last
      if(useful?.reply&&useful.english)storage.set('chatReview',{reply:romanize(useful.reply),english:romanize(useful.english)})
    }
    function pause(){
      voice.pause();queue(true);playingNow(false)
    }
    function receive(value){
      if(!value)return
      hear(value);warn('');hint(false);show(false)
    }
    function resume(){
      if(working)return
      ++seq.current;stop();playingNow(false);single(false);queue(true);voice.start()
    }
    function changeDraft(){
      pause();edit(true);warn('')
    }
    function undo(){
      if(!last||working)return
      pause();set(lines.slice(0,-1));hear(last.heard);edit(true);warn('')
    }
    async function replay(){
      pause();warn('')
      const id=++seq.current
      if(!last)return audio.speak(opener.te,{variant:'partner'})
      playingNow(true)
      try{
        const clip=await request('/v1/audio/speech',{input:last.te})
        if(id!==seq.current||document.hidden){playingNow(false);return}
        player.url=URL.createObjectURL(clip);player.current=new Audio(player.url)
        player.current.onended=player.current.onerror=()=>{if(id===seq.current)playingNow(false)}
        await player.current.play()
      }catch{if(id===seq.current){show(true);playingNow(false);warn('Couldn’t play the reply. Read the words below.')}}
    }
    async function send(){
      if(!draft||inflight.current||editing)return
      stop();const id=++seq.current
      inflight.current=true;busy(true);warn('')
      try{
        const context={scene:lesson?.title||row[0],goal:situation,
          level:familiar<12?'New beginner. Use a short familiar question and one idea.':familiar<45?'Beginner. Reuse familiar words.':'Everyday conversation. Build on my last answer.',
          partner:opener.roman}
        const recent=[context,...lines.slice(-5).map(v=>({you:v.heard,partner:v.reply}))]
        const core=(lesson?.turns||[]).flatMap(t=>[t.partner,t.reply]).filter(Boolean)
        const known=[...new Set([...core,...learned].map(p=>p.roman))].slice(0,30)
        const ans=await request('/v1/telugu',{mode:'chat',heard:draft,audience:mode,recent,known},90000)
        if(id!==seq.current)return
        if(!ans.reply||!ans.english)throw Error()
        set([...lines,{...ans,heard:draft}]);hear('');queue(true);show(false);hint(false)
        if(!ans.te){pause();show(true);warn('This reply has no voice. You can still answer.')}
      }catch{if(id===seq.current){pause();warn('No reply received. Your words are saved here. Try sending again.')}}
      finally{if(id===seq.current){inflight.current=false;busy(false)}}
    }
    if(finished){
      const tips=lines.filter(l=>l.tip).slice(0,2)
      const successes=lines.filter(l=>l.meaning&&!l.tip)
      const newLines=lines.filter(l=>!learned.some(p=>key(p.roman)===key(romanize(l.reply)))).slice(0,2)
      return h('div',{className:'tc-list tc-chat'},
        label('Your recap · '+lines.length+(lines.length===1?' reply':' replies')),
        successes.length>0&&h('div',{className:'tc-example'},label('You communicated'),
          ...successes.slice(-2).map((l,i)=>h('p',{className:'tc-copy',key:i},romanize(l.meaning)))),
        tips.length>0&&h('div',{className:'tc-feedback'},label('Try next time'),
          ...tips.map(l=>h('div',{key:lines.indexOf(l)},text(romanize(l.heard),'tc-roman'),text(romanize(l.tip))))),
        newLines.length>0&&h('div',null,label('Expressions to keep'),
          ...newLines.map(l=>h('div',{key:lines.indexOf(l)},text(romanize(l.reply),'tc-roman'),text(romanize(l.english))))),
        h(Recent),h('details',null,h('summary',null,'Review every turn'),
          ...lines.map((l,i)=>h('div',{key:i,className:'tc-example'},text(romanize(l.heard),'tc-roman'),
            text(romanize(l.meaning)||'Meaning uncertain'),text(romanize(l.reply)),text(romanize(l.english))))),
        button('New conversation',reset,'primary'))
    }
    return h('div',{className:'tc-list tc-chat'},
      !started&&!lesson&&h('div',{className:'tc-tabs'},...['Friend','Elder'].map(m=>button(m,()=>{select(m);show(false);hint(false)},mode===m?'selected':'quiet',{key:m,'aria-pressed':mode===m}))),
      !started&&!lesson&&h('label',{className:'tc-label'},'Situation',
        h('select',{className:'tc-search',value:scene,onChange:e=>{choose(Number(e.target.value));show(false);hint(false)}},
          ...scenes.map(([title],i)=>h('option',{key:title,value:i},title)))),
      text(situation,'tc-goal'),
      last&&!draft&&h('div',{className:'tc-you'},label('You'),text(romanize(last.heard),'tc-roman'),
        text(romanize(last.meaning)||'Meaning uncertain'),button('Edit my last reply',undo,'link')),
      !draft&&h('div',{className:'tc-bubble'},
        h('div',{className:'tc-links'},label(mode),!run&&button(playing?'Playing…':started?'Replay':'Listen',replay,'link',{disabled:playing})),
        (reveal||(!run&&!started)||(!run&&manual&&familiar<12))&&text(target.roman,'tc-roman'),
        reveal&&text(target.en),
        help&&text(last?romanize(last.hint)||'Try a short answer.':suggested.roman+' · '+suggested.en,'tc-tip'),
        h('div',{className:'tc-links'},
          button(reveal?'Hide meaning':'Show meaning',()=>{pause();show(!reveal)},'link'),
          button(help?'Hide hint':'Help me answer',()=>{pause();hint(!help)},'link'))),
      error&&text(error,'tc-warn'),voice.notice&&text(voice.notice,'tc-warn'),
      draft&&h('div',{className:'tc-you'},label('You'),editing?
        h(Edit,{initial:draft,apply:v=>{hear(v);edit(false);warn('')},cancel:()=>edit(false)}):
        h(React.Fragment,null,text(romanize(draft),'tc-roman'),!working&&button('Edit words',changeDraft,'link'))),
      working?(run?h(Bar,{voice,status:'Thinking…'}):text('Thinking…','tc-muted')):
      editing?null:draft?h(React.Fragment,null,
        run?h(Bar,{voice,status:'Sending shortly…'}):button('Send reply',send,'primary'),
        button('Record again',()=>{hear('');warn('');queue(false)},'link')):
      auto?(listenFirst?h(Prompt,{key:lines.length,voice,phrase:target,finish:()=>queue(false)}):h(Capture,{voice,receive})):
      !playing&&h(React.Fragment,null,
        !manual&&voice.available==='local'&&(started?button('Resume hands-free',resume,'primary'):h(Start,{voice,chat:true})),
        manual||!voice.available?h(Microphone,{localOnly:true,receive}):
          !started&&button('One turn at a time',()=>{single(true);replay()},'link')),
      started&&h('div',{className:'tc-links'},
        manual&&!working&&!draft&&!playing&&voice.available==='local'&&button('Hands-free',resume,'link'),
        lines.length?button('Finish and review',finish,'quiet'):button('End conversation',reset,'link')))
  }
  return {Talk,LessonTalk,Recent}
}
