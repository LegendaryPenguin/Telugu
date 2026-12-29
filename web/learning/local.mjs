// Only a desktop launch or a remembered device can contact the local service.
export function localTools(api,tools){
  const {React,AudioButtons,audio,recognizer,useRecorder,canRecord,phrases}=api
  const {createElement:h,useState,useEffect,useRef}=React
  const {guide,storage,Bookmark,text,label,button,confirmAttempt,get}=tools
  const local='http://127.0.0.1:8765'
  const keyName='telugu-local-ai-v1'
  function token(){try{return localStorage.getItem(keyName)||''}catch{return ''}}
  const origin='https://telugu-app.vercel.app'
  let ticket='',phase='basic',flight=null,timer,epoch=0
  const listeners=new Set()
  function publish(value){phase=value;for(const listener of listeners)listener(value)}
  function useConnection(){
    const [state,set]=useState(phase)
    useEffect(()=>{listeners.add(set);set(phase);return()=>listeners.delete(set)},[])
    return state
  }
  function enabled(){return !!(ticket||token())}
  function disconnect(){
    epoch++;ticket='';clearTimeout(timer);stop()
    localStorage.removeItem(keyName);publish('basic')
  }
  function refresh(){
    if(flight)return flight
    if(!enabled()||location.origin!==origin||window.top!==window.self)return
    const run=epoch
    clearTimeout(timer)
    if(phase==='basic')publish('connecting')
    flight=(async()=>{
      try{
        if(ticket){
          const info=await request('/pair',{code:ticket},60000)
          if(run!==epoch)return
          if(!/^[\w-]{40,50}$/.test(info.token))throw Error()
          localStorage.setItem(keyName,info.token)
          ticket=''
        }
        const health=await request('/health',undefined,10000)
        if(run!==epoch)return
        if(!health.ok||health.service!=='Nischays Ai')throw Error()
        publish(health.ready===false?(health.failed?'failed':'warming'):health.ready===true?'ready':'legacy')
      }catch(error){
        if(run===epoch)publish(error.message==='unauthorized'?'expired':'offline')
      }finally{
        flight=null
        if(run===epoch&&enabled()&&phase!=='expired'&&!document.hidden)
          timer=setTimeout(refresh,phase==='warming'?1800:phase==='offline'?12000:45000)
      }
    })()
    return flight
  }
  function launch(){
    if(location.origin!==origin||window.top!==window.self)return
    const match=/^#telugu-connect=([0-9a-f]{48})$/i.exec(location.hash||'')
    if(match){
      history.replaceState(history.state,'',location.pathname+(location.search==='?desktop=1'?'':location.search))
      ticket=match[1]
      if(flight){epoch++;return flight.then(refresh)}
    }
    return refresh()
  }
  if(location.origin===origin&&window.top===window.self){
    window.addEventListener('hashchange',launch)
    window.addEventListener('pageshow',launch)
    window.addEventListener('storage',event=>{
      if(event.key!==keyName&&event.key!==null)return
      epoch++;clearTimeout(timer);ticket=''
      publish(token()?'connecting':'basic')
      Promise.resolve(flight).then(refresh)
    })
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(timer);else refresh()})
    launch()
  }
  async function request(path,data,wait=45000){
    const raw=data instanceof Blob
    const headers=path==='/pair'?{}:{Authorization:'Bearer '+token()}
    if(!raw&&data)headers['Content-Type']='application/json'
    const res=await fetch(local+path,{cache:'no-store',referrerPolicy:'no-referrer',redirect:'error',credentials:'omit',
      method:data?'POST':'GET',headers,body:raw?data:JSON.stringify(data),signal:AbortSignal.timeout(wait)})
    if(!res.ok)throw Error(res.status===401?'unauthorized':'Local AI could not process that request.')
    return path==='/v1/audio/speech'?res.blob():res.json()
  }
  const transcribe=async blob=>(await request('/v1/transcribe?language=te',blob)).text?.trim()||''
  const player={current:null,url:null}
  function stop(){
    audio.stop()
    player.current?.pause()
    if(player.url)URL.revokeObjectURL(player.url)
    player.current=player.url=null
  }
  function useClip(blob){
    const [url,set]=useState('')
    useEffect(()=>{
      if(!blob){set('');return}
      const src=URL.createObjectURL(blob)
      set(src)
      return ()=>URL.revokeObjectURL(src)
    },[blob])
    return url
  }
  function Microphone({receive,localOnly=false,disabled=false}){
    const [busy,working]=useState(false),[problem,warn]=useState(''),[playback,manual]=useState(false)
    const active=useRef(true)
    const connection=useConnection()
    const paired=enabled(), browser=!localOnly&&!paired&&recognizer.available()&&!playback
    const recording=useRecorder(async blob=>{
      if(!active.current)return
      if(!paired){receive('',blob);return}
      working(true)
      try{
        const heard=await transcribe(blob)
        if(active.current){
          if(heard)await receive(heard,blob)
          else warn('No clear words detected. Try a little closer. No score saved.')
        }
      }catch{if(active.current)warn('Local AI did not respond. Check the connection in Speak. No score saved.')}
      finally{if(active.current)working(false)}
    })
    useEffect(()=>{active.current=true;return()=>{active.current=false;if(browser)recognizer.cancel()}},[browser])
    async function start(){
      stop();warn('')
      if(recording.status==='recording'){recording.stop();return}
      if(!browser){await recording.start();return}
      working(true)
      try{
        const heard=(await recognizer.scoreAttempt('')).heardText.trim()
        if(!heard)throw Error()
        if(active.current)await receive(heard)
      }catch{if(active.current)warn('No transcript came back. Try again, or choose playback only.')}
      finally{if(active.current)working(false)}
    }
    const running=recording.status==='recording'
    if(paired&&!running&&!busy&&!['ready','legacy'].includes(connection))return h(Status,{})
    const caption=busy?(browser?'Listening…':'Checking your words…'):running?'Finish speaking':recording.status==='waiting'?'Opening mic…':browser||paired?'Tap to speak':'Record for playback'
    return h('div',{className:'tc-mic'},
      (browser||canRecord())?button(caption,start,'primary',{disabled:disabled||busy||recording.status==='waiting'}):text('Microphone unavailable. Say it aloud and compare.'),
      (problem||recording.error)&&h('p',{role:'status',className:'tc-warn'},problem||'No recording received. Check microphone access and try again.'),
      !running&&!busy&&h('div',{className:'tc-muted'},paired?'Local mode · Your PC processes this recording.':browser?
        h(React.Fragment,null,'Your browser may send audio to its speech service. ',canRecord()&&button('Playback only',()=>manual(true),'link')):
        h(React.Fragment,null,'Playback only · No translation or score. ',recognizer.available()&&button('Use browser recognition',()=>manual(false),'link'))))
  }
  function Say({reply,partner,situation,choices,hideCue,onDone}){
    const [choice,pick]=useState(),[take,save]=useState(),[meaning,show]=useState(false),[cue,hint]=useState(false)
    const [pending,wait]=useState(false),[note,update]=useState(null)
    const serial=useRef(0)
    const source=useClip(take?.blob)
    const goal=choices&&choice!==undefined?choices.replies[choice]:reply
    const needsChoice=!!choices&&choice===undefined
    useEffect(()=>{
      if(partner)audio.speak(partner.te,{variant:'partner',rate:1})
      return ()=>{serial.current++;stop()}
    },[partner])
    async function receive(heard,blob){
      const result=guide.assess(heard,goal),id=++serial.current
      save({heard,blob,choice,result});update(null)
      if(heard&&!result.known&&token()){
        wait(true)
        try{
          const advice=await request('/v1/telugu',{mode:'coach',heard,goal:{en:goal.en,roman:goal.roman}},45000)
          if(id===serial.current)update(advice)
        }catch{if(id===serial.current)update({tip:'Translation unavailable. Compare the example or retry.'})}
        finally{if(id===serial.current)wait(false)}
      }
    }
    function retry(){serial.current++;save(null);update(null);wait(false);stop()}
    const result=take?.result
    const matched=result?.score===100
    const supported=cue||meaning
    const graded=result?.score!==undefined&&!supported
    const prompt=hideCue&&!cue?(partner?'Listen and answer in your own words.':'Start the conversation.'):(situation||goal.en)
    const translation=result?.en||romanize(note?.meaning)
    const next=self=>{stop();confirmAttempt(goal,{...take,self},supported,onDone)}
    return h('section',{className:'tc-list tc-say'},
      partner&&h('div',{className:'tc-bubble'},label('They say'),h(AudioButtons,{text:partner.te,variant:'partner'}),
        button(meaning?'Hide meaning':'Show meaning',()=>show(!meaning),'link'),
        meaning&&h('div',null,text(partner.roman,'tc-roman'),text(partner.en))),
      h('div',{className:'tc-panel'},
        label(situation?'Your turn':'Say it in Telugu'),h('h2',{className:'tc-title'},prompt),
        hideCue&&!take&&button(cue?'Hide hint':'English hint',()=>hint(!cue),'link'),
        choices&&!take&&h('div',{className:'tc-tabs'},choices.labels.map((name,i)=>button(name,()=>pick(i),choice===i?'selected':'quiet',{key:i,'aria-pressed':choice===i}))),
        !take&&!needsChoice&&h(React.Fragment,null,h(Microphone,{receive}),button('Say it without recording · Compare',()=>receive(''),'link')),
        take&&h(React.Fragment,null,
          take.heard&&h('div',{role:'status',className:'tc-feedback '+(matched?'ok':'')},
            label(matched?'✓ Meaning matches':'I heard'),text(result.roman,'tc-roman'),
            translation?text(translation):text(pending?'Translating on your PC…':'Meaning unclear · ungraded'),
            !matched&&text(romanize(note?.tip)||(result.known?result.tip:result.parts.join(' · ')),'tc-tip')),
          !matched&&h('div',{className:'tc-example'},label('One way to say it'),text(goal.roman,'tc-roman'),text(goal.en)),
          h('div',null,h(AudioButtons,{text:goal.te}),button('Try again',retry,'link')),
          graded?button('Continue',()=>next(undefined),'primary'):
          h(React.Fragment,null,text('Could you say it before looking?','tc-muted'),h('div',{className:'tc-tabs'},
            button('Got it',()=>next(true),'quiet'),button('Review later',()=>next(false),'quiet'))),
          h('details',null,h('summary',null,'More options'),
            source&&h('audio',{controls:true,src:source,'aria-label':'My recording'}),
            h(Bookmark,{phrase:goal}),button('Continue without a score',()=>onDone(false,choice,undefined),'link'),
            take.heard&&button('That’s not what I said',retry,'link')))))
  }
  const messages={
    basic:'Basic mode',connecting:'Connecting to your PC…',warming:'Getting your AI ready…',
    ready:'Local AI ready',legacy:'Local AI connected',offline:'Waiting for your PC',
    failed:'Some AI features could not start',expired:'Reconnect this browser'
  }
  function Status({small=false}){
    const state=useConnection()
    if(state==='basic'&&small)return null
    return h('div',{className:'tc-device','data-state':state},
      h('strong',{role:'status'},messages[state]),
      ['failed','expired','offline'].includes(state)&&h(React.Fragment,null,
        text(state==='expired'?'Open Connect Telugu.cmd in Nischays Ai to link this browser.':
             state==='failed'?'Open Connect Telugu.cmd to check the models.':
             'Allow local network access for this site. If needed, open Connect Telugu.cmd in Nischays Ai.','tc-muted'),
        state!=='expired'&&button('Check again',refresh,'link')))
  }
  function Pair(){
    const state=useConnection()
    const connected=['ready','legacy'].includes(state)
    const [started,keep]=useState(connected)
    useEffect(()=>{if(connected)keep(true);if(state==='basic')keep(false)},[connected,state])
    return h('section',{className:'tc-panel'},label('Voice and conversation'),h(Status),
      state==='basic'?text('Run Connect Telugu.cmd once on this PC to enable local speech and conversation. This browser will remember your connection.','tc-muted'):
      h(React.Fragment,null,
        (connected||started)&&state!=='basic'&&h(Talk),
        button('Disconnect this browser',()=>{keep(false);disconnect()},'link')))
  }
  function Talk(){
    const [mode,select]=useState('Friend'),[lines,set]=useState([]),[working,busy]=useState(false)
    const [error,warn]=useState(''),[draft,hear]=useState(''),[finished,end]=useState(false)
    const seq=useRef(0)
    const opener=mode==='Friend'?get('fast-1'):get('greet-2')
    const last=lines.at(-1)
    useEffect(()=>()=>{seq.current++;stop()},[])
    function reset(m){seq.current++;stop();select(m);set([]);warn('');hear('');busy(false);end(false)}
    async function listen(row){
      stop()
      const current=++seq.current
      if(!row)return audio.speak(opener.te,{variant:'partner'})
      try{
        const clip=await request('/v1/audio/speech',{input:row.te})
        if(current!==seq.current)return
        player.url=URL.createObjectURL(clip)
        player.current=new Audio(player.url)
        await player.current.play()
      }catch{if(current===seq.current)warn('Voice playback unavailable. Open the meaning below.')}
    }
    async function send(){
      stop()
      const id=++seq.current
      const known=storage.get('skills')||{}
      busy(true);warn('')
      try{
        const recent=[{partner:opener.roman},...lines.slice(-4).map(v=>({you:v.heard,partner:v.reply}))]
        const ans=await request('/v1/telugu',{mode:'chat',heard:draft,audience:mode,recent,
          known:phrases.filter(p=>known[p.id]).sort((a,b)=>known[b.id].last-known[a.id].last).slice(0,24).map(p=>p.roman)},90000)
        if(id!==seq.current)return
        set([...lines,{...ans,heard:draft}]);hear('');busy(false);listen(ans)
      }catch{if(seq.current===id){warn('No reply received. Check your local AI connection and try again.');busy(false)}}
    }
    if(finished)return h('div',{className:'tc-list'},label('Conversation recap · '+lines.length+' replies'),
      lines.map((row,i)=>h('div',{key:i,className:'tc-example'},text(romanize(row.heard),'tc-roman'),text(romanize(row.meaning)||'Meaning uncertain'),row.tip&&text(romanize(row.tip),'tc-tip'))),
      button('New conversation',()=>reset(mode),'primary'))
    return h('div',{className:'tc-list'},
      h('div',{className:'tc-tabs'},['Friend','Elder'].map(m=>button(m,()=>reset(m),mode===m?'selected':'quiet',{key:m,disabled:working||!!lines.length||!!draft}))),
      last&&h('div',{className:'tc-you'},label('You'),text(romanize(last.heard)),text(romanize(last.meaning)||'Meaning uncertain')),
      h('div',{className:'tc-bubble',key:lines.length},label(mode),button(last?'Play reply':'Hear the greeting',()=>listen(last),'quiet',{disabled:working}),
        h('details',null,h('summary',null,'Show words and meaning'),text(romanize(last?.reply||opener.roman),'tc-roman'),text(romanize(last?.english||opener.en))),
        h('details',null,h('summary',null,'Help me answer'),text(romanize(last?.hint||get(mode==='Friend'?'register-4':'greet-3').roman)))),
      error&&text(error,'tc-warn'),
      draft?h('div',{className:'tc-pattern'},label('I heard'),text(romanize(draft),'tc-roman'),
        button(working?'Thinking…':'Send reply',send,'primary',{disabled:working}),button('Record again',()=>hear(''),'link',{disabled:working})):
      h(Microphone,{localOnly:true,receive:value=>hear(value)}),
      lines.length>0&&button('Finish and review',()=>{stop();end(true)},'link',{disabled:working}))
  }
  return {Say,Pair,Status,transcribe,paired:enabled,refresh,launch}
}
