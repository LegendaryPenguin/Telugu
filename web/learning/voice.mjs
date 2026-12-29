// A hands-free session belongs to one mounted lesson or one conversation.
// The capture component exists for a single turn and never during playback.
export function voiceTools(api,tools,local){
  const {React,recognizer,useRecorder,canRecord,audio}=api
  const {createElement:h,useState,useEffect,useRef}=React
  const {button,text}=tools
  const {enabled,useConnection,stop,transcribe,request}=local
  function useVoice(done=false){
    const connection=useConnection()
    const [mode,set]=useState(''),[notice,explain]=useState('')
    const canLocal=enabled()&&['ready','legacy'].includes(connection)&&canRecord()&&typeof AudioContext!=='undefined'
    const available=canLocal?'local':!enabled()&&recognizer.available()?'browser':''
    function pause(reason=''){stop();set('');explain(reason)}
    function start(){
      if(!available||document.hidden)return
      stop();window.speechSynthesis?.getVoices?.();explain('');set(available)
    }
    useEffect(()=>{
      if(!mode)return
      if(done||mode!==available){pause(done?'':'Connection changed. Start again when ready.');return}
      const hide=()=>{if(document.hidden)pause('Paused while you were away.')}
      const leave=()=>pause()
      const key=e=>{if(e.key==='Escape')pause()}
      document.addEventListener('visibilitychange',hide)
      window.addEventListener('pagehide',leave)
      window.addEventListener('keydown',key)
      return ()=>{
        document.removeEventListener('visibilitychange',hide)
        window.removeEventListener('pagehide',leave)
        window.removeEventListener('keydown',key)
      }
    },[mode,available,done])
    return {mode:mode===available&&!done?mode:'',available,start,pause,notice,clear:()=>explain('')}
  }
  function Start({voice,chat=false}){
    if(!voice?.available)return null
    return h('div',{className:'tc-enable'},
      button(chat?'Start conversation':'Start hands-free',voice.start,'primary'),
      text(voice.available==='local'?(chat?'Speak after the greeting. Replies send automatically.':'Auto-listen for this lesson. Pause anytime.'):'Hands-free uses your browser’s speech service. Audio may leave your device.','tc-muted'))
  }
  function Bar({voice,status='Hands-free on · Mic off',live=false}){
    return h('div',{className:'tc-live'+(live?' listening':'')},
      h('span',{role:'status'},h('i',{'aria-hidden':true}),status),
      button('Pause',()=>voice.pause(),'quiet',{'aria-label':'Pause hands-free'}))
  }
  // Drop the recorder on cancel, including pending permissions and late transcripts.
  function Capture({voice,receive}){
    const [stage,set]=useState('Opening mic…')
    const live=useRef(false)
    const fail=msg=>{if(live.current)voice.pause(msg)}
    async function deliver(heard,blob){
      if(!live.current||document.hidden)return
      if(!heard){fail('I didn’t catch that. No score saved.');return}
      receive(heard,blob)
    }
    const rec=useRecorder(async blob=>{
      if(!live.current||document.hidden)return
      set('Checking your words…')
      try{await deliver(await transcribe(blob),blob)}
      catch{fail('No transcript came back from your PC. Check the connection and try again.')}
    })
    useEffect(()=>{
      live.current=true
      const timer=setTimeout(async()=>{
        if(!live.current||document.hidden)return
        try{
          if(voice.mode==='local')await rec.start()
          else {
            set('Listening…')
            const result=await recognizer.scoreAttempt('')
            await deliver(result.heardText?.trim())
          }
        }catch{fail('No clear speech. Check microphone access or try again.')}
      },380)
      const limit=setTimeout(()=>fail('Paused after waiting for an answer.'),44000)
      return ()=>{live.current=false;clearTimeout(timer);clearTimeout(limit);if(voice.mode==='browser')recognizer.cancel()}
    },[])
    useEffect(()=>{
      if(rec.error)fail(rec.error==='no-speech'?'Paused after silence. Ready when you are.':'Check microphone permission and try again.')
    },[rec.error])
    const listening=stage==='Listening…'||rec.status==='recording'
    return h(Bar,{voice,live:listening,status:listening?'Listening…':stage})
  }
  // The recorder only mounts after the actual ended event. Failed playback
  // must not open a mic or advance a lesson.
  function Cue({line,voice,finish}){
    useEffect(()=>{
      let live=true,msg
      const synth=window.speechSynthesis
      function end(){if(live&&!document.hidden){live=false;finish()}}
      const timer=setTimeout(()=>{
        if(!live||document.hidden)return
        try{
          const english=synth?.getVoices?.().find(v=>v.localService&&/^en(-|_|$)/i.test(v.lang))
          if(!english||!window.SpeechSynthesisUtterance){end();return}
          msg=new window.SpeechSynthesisUtterance(line)
          msg.lang=english.lang;msg.voice=english;msg.rate=.96
          msg.onend=end;msg.onerror=end;synth.speak(msg)
        }catch{end()}
      },100)
      const limit=setTimeout(()=>{if(live)voice.pause('Read the prompt, then try again.')},20000)
      return ()=>{
        clearTimeout(timer);clearTimeout(limit)
        const cancel=live&&msg
        live=false
        if(cancel)synth.cancel()
      }
    },[])
    return h(Bar,{voice,status:'Your prompt'})
  }
  function Prompt({phrase,voice,finish,variant='partner',rate=1}){
    useEffect(()=>{
      let live=true,sound,url
      function cleanup(){
        live=false;clearTimeout(limit)
        if(sound){sound.onended=sound.onerror=null;sound.pause()}
        if(url)URL.revokeObjectURL(url)
      }
      function fail(){if(live){cleanup();voice.pause('Couldn’t play that line. Replay it or open the meaning.')}}
      const limit=setTimeout(fail,45000)
      async function play(){
        try{
          audio.stop()
          let src=phrase.te&&api.clip(phrase.te,variant)
          if(!src&&phrase.te&&voice.mode==='local'){
            const blob=await request('/v1/audio/speech',{input:phrase.te})
            if(!live)return
            src=url=URL.createObjectURL(blob)
          }
          if(!src||!live||document.hidden){fail();return}
          sound=new Audio(src);sound.playbackRate=rate
          sound.onended=()=>{if(live&&!document.hidden){cleanup();finish()}}
          sound.onerror=fail
          await sound.play()
        }catch{fail()}
      }
      const delay=setTimeout(play,110)
      return ()=>{clearTimeout(delay);cleanup()}
    },[])
    return h(Bar,{voice,status:variant==='partner'?'Listen to their turn':'Listen, then repeat'})
  }
  function Edit({initial,apply,cancel}){
    const [value,set]=useState(romanize(initial))
    const valid=value.trim()&&/[a-z]/i.test(value)&&!scripts.test(value)
    return h('form',{className:'tc-edit',onSubmit:e=>{e.preventDefault();if(valid)apply(value.trim())}},
      h('label',null,'What you said in English letters',
        h('input',{className:'tc-search',value,autoFocus:true,autoComplete:'off',maxLength:350,spellCheck:false,onChange:e=>set(e.target.value)})),
      h('div',{className:'tc-tabs'},button('Use correction',undefined,'selected',{type:'submit',disabled:!valid}),button('Cancel',cancel,'quiet')))
  }
  return {useVoice,Start,Bar,Capture,Prompt,Cue,Edit}
}
