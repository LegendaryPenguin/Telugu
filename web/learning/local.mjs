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
  const controls=voiceTools(api,tools,{enabled,useConnection,stop,transcribe,request})
  const {useVoice,Start,Bar,Capture,Prompt,Cue,Edit}=controls
  const {Talk,LessonTalk,Recent}=conversations(api,tools,{...controls,useConnection,request,stop,Microphone,player})
  function Teach({Card,voice,...props}){
    const [started,remember]=useState(!!voice.mode)
    useEffect(()=>{if(voice.mode)remember(true)},[voice.mode])
    return started||voice.mode?h(Say,{repeat:true,reply:props.phrase,example:props.example,voice,onDone:props.onNext}):
      h(Card,{...props,voice})
  }
  function LearnAction({phrase,voice}){
    return h('div',{className:'tc-learn'},h(Bookmark,{phrase}),
      voice.notice&&text(voice.notice,'tc-warn'),h(Start,{voice}))
  }
  function Say({reply,partner,situation,choices,hideCue,onDone,voice,repeat=false,example,lessonId}){
    const [choice,pick]=useState(),[take,save]=useState(),[meaning,show]=useState(false),[cue,hint]=useState(false)
    const [pending,wait]=useState(false),[note,update]=useState(null),[edit,editing]=useState(false)
    const [hindi,toggle]=useState(storage.get('hindi')===true)
    const [intro,queue]=useState(true),[tries,count]=useState(0),[manual,single]=useState(false)
    const serial=useRef(0),sent=useRef(false)
    const source=useClip(take?.blob)
    const goal=choices&&choice!==undefined?choices.replies[choice]:reply
    const needsChoice=!!choices&&choice===undefined
    const running=!!voice?.mode
    const hintData=guides[lessonId?.replace(/^family-/,'')]
    const skilled=(storage.get('skills')||{})[goal.id]?.mastered
    const hide=hideCue||partner&&skilled
    useEffect(()=>{
      if(partner&&!running)audio.speak(partner.te,{variant:'partner',rate:1})
      return ()=>{serial.current++;stop()}
    },[partner])
    function receive(heard,blob,edited=false){
      const result=guide.assess(heard,goal),id=++serial.current
      const needsCoach=!!(heard&&!result.known&&token())
      save({heard,blob,choice,result,edited});update(null);wait(needsCoach);editing(false)
      if(needsCoach)request('/v1/telugu',{mode:'coach',heard,goal:{en:goal.en,roman:goal.roman}},45000)
        .then(advice=>{if(id===serial.current)update(advice)})
        .catch(()=>{if(id===serial.current)update({tip:'Translation unavailable. Compare the example or retry.'})})
        .finally(()=>{if(id===serial.current)wait(false)})
    }
    function retry(){
      serial.current++;save(null);update(null);wait(false);editing(false);stop();queue(false)
      count(tries+1)
    }
    const result=take?.result,matched=result?.score===100
    const supported=cue||meaning||take?.edited||tries>0
    const graded=result?.score!==undefined&&!supported
    const prompt=hide&&!cue?(partner?'Listen and reply.':'Start the conversation.'):(situation||goal.en)
    const translation=result?.en||romanize(note?.meaning)
    const next=self=>{
      if(sent.current)return
      sent.current=true;stop()
      if(repeat)return onDone()
      if(tries>0&&matched&&!take.edited&&self===undefined){
        // The learner needed the example. Revisit without scoring the recognition error.
        const bank=storage.get('guidedRetries')||{}
        storage.set('guidedRetries',{...bank,[goal.id]:Date.now()})
      }
      confirmAttempt(goal,{...take,self},supported,onDone)
    }
    useEffect(()=>{
      if(!take||!running||edit||pending)return
      if(!matched&&(tries>0||result.score===undefined&&!result.fix)){
        voice.pause()
        return
      }
      if(matched){
        const id=setTimeout(()=>{if(!document.hidden)next()},2400)
        return ()=>clearTimeout(id)
      }
    },[take,running,pending,edit])
    function correct(){voice?.pause();editing(true)}
    const model=h('div',{className:'tc-model'},text(goal.roman,'tc-roman'),text(goal.en))
    const tip=result?.tip&&result.known?result.tip:romanize(note?.tip)
    const status=matched?'✓ Meaning matches':result?.fix?'Almost there':result?.score===0?'Try a small change':'I heard'
    const media=repeat?goal:partner
    const showIntro=running&&intro&&media&&!take
    const autoFix=running&&take&&!matched&&!pending&&tries===0&&(result.score===0||result.fix)
    const help=()=>{voice?.pause();hint(true)}
    return h('section',{className:'tc-list tc-say'},
      partner&&!take&&h('div',{className:'tc-bubble'},label('They say'),
        !running&&h(AudioButtons,{text:partner.te,variant:'partner'}),
        button(meaning?'Hide meaning':'Show meaning',()=>{voice?.pause();show(!meaning)},'link'),
        meaning&&h('div',null,text(partner.roman,'tc-roman'),text(partner.en))),
      h('div',{className:'tc-panel tc-turn'},
        !take&&h(React.Fragment,null,
          label(repeat?'Listen and repeat':partner?'Your turn':'Say it in Telugu'),
          repeat?h(React.Fragment,null,model,!running&&h(AudioButtons,{text:goal.te})):h('h2',{className:'tc-title'},prompt),
          repeat&&goal.note&&text(romanize(goal.note),'tc-muted'),
          repeat&&example&&text(example.roman+' · '+example.en,'tc-muted'),
          cue&&hintData&&h('div',null,
            hindi&&text(hintData[2],'tc-hint'),
            button(hindi?'Hide Hindi':'Hindi hint in English letters',()=>{toggle(!hindi);storage.set('hindi',!hindi)},'link')),
          cue&&(!hide||!partner)&&text('Starts with “'+goal.roman.split(' ')[0]+'…”','tc-muted'),
          needsChoice&&h('div',{className:'tc-tabs'},choices.labels.map((name,i)=>button(name,()=>pick(i),'quiet',{key:i}))),
          showIntro?h(Prompt,{voice,phrase:media,variant:repeat?'model':'partner',rate:repeat ? .78 : 1,finish:()=>queue(false)}):
          needsChoice?running&&h(Bar,{voice,status:'Choose a reply · Mic off'}):
          running&&intro&&!media?h(Cue,{voice,line:prompt,finish:()=>queue(false)}):
          running?h(Capture,{voice,receive}):
          h(React.Fragment,null,voice?.notice&&text(voice.notice,'tc-warn'),
            voice?.available&&!manual?h(React.Fragment,null,h(Start,{voice}),button('One turn at a time',()=>single(true),'link')):
            h(React.Fragment,null,h(Microphone,{receive}),voice?.available&&button('Use hands-free',()=>{single(false);voice.start()},'link'))),
          !needsChoice&&h('div',{className:'tc-links'},
            !repeat&&!cue&&button(hide?'English hint':'Hint',help,'link'),
            repeat?button('Skip repeat',()=>next(),'link'):
            button('Compare without recording',()=>{voice?.pause();receive('')},'link'))),
        take&&h(React.Fragment,null,
          take.heard&&h('div',{role:'status',className:'tc-feedback '+(matched?'ok':'')},
            label(status),text(result.roman,'tc-roman'),
            text(translation||(pending?'Translating on your PC…':'Meaning unclear · ungraded')),
            !matched&&tip&&text(tip,'tc-tip')),
          !take.heard&&label('Compare your answer'),
          !matched&&!edit&&h('div',null,take.heard&&label('One way to say it'),model),
          edit?h(Edit,{initial:result.roman,apply:value=>receive(value,take.blob,true),cancel:()=>editing(false)}):
          h(React.Fragment,null,
            running?(autoFix?h(Prompt,{voice,phrase:goal,variant:'model',rate:.82,finish:retry}):
              h(Bar,{voice,status:matched?'Next in a moment…':'Checking your reply…'})):
              h('div',{className:'tc-links'},h(AudioButtons,{text:goal.te}),button('Try again',retry,matched?'link':'quiet')),
            take.heard&&button('Edit what I said',correct,'link'),
            !running&&(graded||repeat?button('Continue',()=>next(),'primary'):
              h(React.Fragment,null,take.edited&&text('You corrected the transcript. Choose how it went.','tc-muted'),
                h('div',{className:'tc-tabs'},button('Got it',()=>next(true),'selected'),button('Review later',()=>next(false),'quiet')))),
            !running&&h('details',null,h('summary',null,'More options'),
              source&&h('audio',{controls:true,src:source,'aria-label':'My recording'}),
              h(Bookmark,{phrase:goal}),button('Continue without a score',()=>nextUnscored(),'link'))))))
    function nextUnscored(){
      if(sent.current)return
      sent.current=true;stop();onDone(false,choice,undefined)
    }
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
        h('details',null,h('summary',null,'Connection settings'),button('Disconnect this browser',()=>{keep(false);disconnect()},'link'))))
  }
  return {Say,Pair,Status,Teach,LearnAction,Bar,useVoice,LessonTalk,Recent,transcribe,paired:enabled,refresh,launch}
}
