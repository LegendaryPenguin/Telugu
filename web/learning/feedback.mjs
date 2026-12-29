// Preserve meaning and register. Never translate a guess by copying the target.
const vowels = 'అ ఆ ఇ ఈ ఉ ఊ ఋ ఎ ఏ ఐ ఒ ఓ ఔ'.split(' ')
const marks = '్ ా ి ీ ు ూ ృ ె ే ై ొ ో ౌ'.split(' ')
const sounds = 'a aa i ee u oo ru e e ai o o au'.split(' ')
const consonants = Object.fromEntries(Array.from('కఖగఘఙచఛజఝఞటఠడఢణతథదధనపఫబభమయరలవశషసహళఱ').map((c,i)=>[c,'k kh g gh ng ch chh j jh ny t th d dh n t th d dh n p ph b bh m y r l v sh sh s h l r'.split(' ')[i]]))
const scripts=/[\u0900-\u097f\u0c00-\u0c7f]/
export function romanize(input=''){
  const str=String(input??'').normalize('NFC')
  if(!scripts.test(str)) return str
  let out=''
  for(let i=0;i<str.length;i++){
    const c=str[i],v=vowels.indexOf(c),m=marks.indexOf(str[i+1])
    if(consonants[c]){
      out+=consonants[c]+(m<0?'a':m===0?'':sounds[m])
      if(m>=0)i++
    }else if(v>=0)out+=sounds[v]
    else if(c==='ం')out+=/[పఫబభమ\s]/.test(str[i+1]||' ')?'m':'n'
    else if(c==='ః')out+='h'
    else if(/[౦-౯]/.test(c))out+=String(c.charCodeAt(0)-0xc66)
    else if(!scripts.test(c))out+=c
  }
  return out.trim()
}
const key=s=>s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'')
const extras=[
 ['నాకు కాఫీ కావాలి','naaku coffee kaavaali','I’d like coffee.'],
 ['నాకు నీళ్లు కావాలి','naaku neellu kaavaali','I’d like water.'],
 ['నాకు టీ వద్దు','naaku tea vaddu','I don’t want tea.'],
 ['నాకు కాఫీ వద్దు','naaku coffee vaddu','I don’t want coffee.'],
 ['నాకు టీ ఇష్టం','naaku tea ishtam','I like tea.'],
 ['నాకు సహాయం కావాలి','naaku sahaayam kaavaali','I need help.'],
 ['నాకు టైం కావాలి','naaku time kaavaali','I need time.'],
 ['నాకు తెలియదు','naaku teliyadu','I don’t know.'],
 ['నాకు తెలుసు','naaku telusu','I know.'],
 ['నువ్వు ఎలా ఉన్నావు','nuvvu elaa unnaavu','How are you?'],
 ['ఎలా ఉన్నారు','elaa unnaaru','How are you?'],
 ['ఎలా ఉన్నావు','elaa unnaavu','How are you?'],
 ['బాగున్నాను మీరు','baagunnaanu, meeru?','I’m doing well. And you? (respectful)'],
 ['బాగున్నాను నువ్వు','baagunnaanu, nuvvu?','I’m doing well. And you? (familiar)'],
 ['మీ పేరేంటి','mee perenti?','What’s your name?'],
 ['నేను బాగున్నాను','nenu baagunnaanu','I’m doing well.'],
 ['టీ కావాలి','tea kaavaali','I’d like tea.'],
 ['కాఫీ కావాలి','coffee kaavaali','I’d like coffee.'],
 ['మళ్ళీ చెప్పండి','malli cheppandi','Please say that again.'],
 ['చెప్పండి','cheppandi','Please tell me.'],
 ['వద్దు','vaddu','No, thanks.'],
 ['బాగున్నాను','baagunnaanu','I’m fine.']
].map(([te,roman,en])=>({te,roman,en}))
const equivalents=[
 ['etlaa unnaaru','meeru etlaa unnaaru','elaa unnaaru'],
 ['nuvvu etlaa unnaavu','etlaa unnaavu','etlunnav','elaa unnaavu','nuvvu elaa unnaavu','nuvvu etla unnav'],
 ['naaku tea kaavaali','tea kaavaali'],
 ['inkosaari cheppandi','malli cheppandi','malli cheppagalaraa'],
 ['inkosaari cheppu','malli cheppu'],
 ['mee peru enti','mee perenti','mee peru emiti'],
 ['nenu baagunnaanu meeru','baagunnaanu meeru','nenu bagunnanu meeru','bagunnanu meeru'],
 ['nenu baagunnaanu nuvvu','baagunnaanu nuvvu','nenu bagunnanu nuvvu','bagunnanu nuvvu'],
 ['nenu baagunnaanu','baagunnaanu','nenu bagunna']
].map(a=>a.map(key))
const items={tee:'tea',tea:'tea',kaaphee:'coffee',kaafee:'coffee',kaaphi:'coffee',coffee:'coffee',neellu:'water',neella:'water',neeru:'water',neelluu:'water',annam:'rice',biryaanee:'biryani',biryaani:'biryani',biryani:'biryani',dosa:'a dosa',doshe:'a dosa',sahaayam:'help',saayam:'help',time:'time',taim:'time',paalu:'milk',chaay:'chai',chaayi:'chai'}
const dictionary={...items,naaku:'to me',neeku:'to you',meeku:'to you (respectful)',nenu:'I',meeru:'you (respectful)',nuvvu:'you',mee:'your',naa:'my',maa:'our',em:'what',emi:'what',eppudu:'when',ekkada:'where',ippudu:'now',malli:'again',mallee:'again',konchem:'a little',baagundi:'it’s good',repu:'tomorrow',ninna:'yesterday',eeroju:'today',ippude:'just now',undi:'there is',ledu:'no / absent',vaddu:'don’t want',kaavaali:'want',ishtam:'like',ivvandi:'please give',sare:'okay',avunu:'yes',cheppandi:'please say',cheppu:'tell me',enduku:'why',intlo:'at home',phone:'phone',vanta:'cooking',pani:'work',chestunnaanu:'I’m doing',vastaanu:'I’ll come',tinnaanu:'I ate',tinnaavaa:'did you eat?',tinnaaraa:'did you eat? (respectful)'}
function readPattern(input){
 const tokens=input.toLowerCase().replace(/[.,?!]/g,'').trim().split(/\s+/)
 const [who,item,verb]=tokens
 if(who==='naaku'&&Object.hasOwn(items,item)&&tokens.length===4&&verb==='ishtam'&&tokens[3]==='ledu')
   return {roman:input,en:'I don’t like '+items[item]+'.'}
 if(tokens.length===3&&who==='naaku'&&Object.hasOwn(items,item)){
   const verbEn={kaavaali:'I’d like',kaavali:'I’d like',vaddu:'I don’t want',ishtam:'I like'}[verb]
   if(typeof verbEn==='string') return {roman:input,en:verbEn+' '+items[item]+'.'}
 }
 return null
}
export function makeGuide(phrases){
  const dict=new Map()
  for(const p of [...phrases,...extras,...drinkWords.flatMap((_,i)=>endings.map((_,v)=>compose(i,v)))]){
    for(const s of [p.te,p.roman,p.te&&romanize(p.te)]){
      if(s&&!dict.has(key(s)))dict.set(key(s),p)
    }
  }
  function identify(raw,goal){
    const q=key(raw||'')
    if(!q)return null
    if(goal&&[goal.te,goal.roman].some(x=>x&&key(x)===q))return goal
    const name=romanize(raw).match(/^naa peru ([a-z]+)[.!]?$/i)
    return dict.get(q)||dict.get(key(romanize(raw)))||readPattern(romanize(raw))||(name?{roman:romanize(raw),en:'My name is '+name[1]+'.'}:null)
  }
  function assess(raw,goal){
    const found=identify(raw,goal)
    const roman=romanize(found?.roman||raw),en=romanize(found?.en)
    const parts=roman.toLowerCase().split(/[^a-z]+/).filter(w=>Object.hasOwn(dictionary,w)).map(w=>w+' = '+dictionary[w]).slice(0,6)
    const unknown={roman,en,parts,known:!!en,score:undefined,tip:'Compare your meaning with the example. Different wording can work too.'}
    if(!goal)return unknown
    const rawKey=key(romanize(raw))
    if(goal.id==='family-greet-3'&&/^(?:nenu)?baa?gunnaa?numeeru(?:e|ae)nti$/.test(rawKey))
      return {...unknown,known:true,fix:true,en:'I’m doing well. What about you? (likely meaning)',tip:'“Meeru?” already asks “And you?” here. Leave out “enti” for a natural reply.'}
    const canonical=key(goal.roman)
    if(!found&&equivalents.some(group=>group.includes(rawKey)&&group.includes(canonical)))
      return {...unknown,known:true,en:goal.en,score:100,tip:'That works too.'}
    if(!found)return unknown
    const a=key(roman),b=key(goal.roman)
    const words=roman.toLowerCase().match(/[a-z]+/g)||[]
    const want=goal.roman.toLowerCase().match(/[a-z]+/g)||[]
    const changes=words.filter((w,i)=>want[i]!==w)
    const pairs=[
      ['tinnava','tinnaaraa'],['nuvvuetlaaunnaavu','meeruetlaaunnaaru'],
      ['etlaaunnaavu','etlaaunnaaru'],['emchestunnav','emchestunnaaru'],
      ['inkosaaricheppu','inkosaaricheppandi']
    ]
    for(const [peer,elder] of pairs){
      if((peer===a&&elder===b)||(peer===b&&elder===a))
        return {...unknown,tip:'Same idea, different audience. Use “'+(a===peer?roman:goal.roman)+'” with a close friend and “'+(b===elder?goal.roman:roman)+'” for an elder.'}
    }
    if(a===b||key(en)===key(goal.en)||equivalents.some(group=>group.includes(a)&&group.includes(b)))
      return {...unknown,score:100,tip:a===b?'That matches the example.':'That works too. Here’s another way to say it.'}
    if(goal.id==='family-introduce-1'&&/^naa peru /i.test(roman))
      return {...unknown,tip:'Your name belongs after naa peru. Check that the app heard it correctly.'}
    const meanings={kaavaali:'want',vaddu:'don’t want',ishtam:'like','ishtam ledu':'don’t like',nuvvu:'you with a friend',meeru:'you with an elder',pani:'work',vanta:'cooking',ninna:'yesterday',repu:'tomorrow',eeroju:'today',ippude:'right now',tarvaata:'later',...items}
    const diff=(from,to)=>Object.hasOwn(meanings,from)&&Object.hasOwn(meanings,to)?
      '“'+from+'” means “'+meanings[from]+'”. Use “'+to+'” for “'+meanings[to]+'”.':
      'To match this prompt, change “'+from+'” to “'+to+'”. Keep the rest.'
    if(words[0]==='naaku'&&want[0]==='naaku'&&words[1]===want[1]&&Object.hasOwn(items,words[1])&&words.length>=3&&want.length>=3)
      return {...unknown,score:0,tip:diff(words.slice(2).join(' '),want.slice(2).join(' '))}
    if(unknown.en&&key(unknown.en)!==key(goal.en)&&words.length===want.length&&words.length>1&&changes.length===1){
      const index=words.findIndex((w,i)=>w!==want[i])
      return {...unknown,score:goal.id?.includes('introduce-1')?undefined:0,tip:diff(words[index],want[index])}
    }
    return unknown
  }
  return {identify,assess}
}
