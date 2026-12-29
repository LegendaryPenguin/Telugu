// The live, prebuilt course is newer than the original TSX in web/src.
// Keep the Vite runtime, lesson player, speech modules, FSRS and all asset IDs.
// This adapter is pinned to one input. Refuse to deploy over an unknown build.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
const dir=path.dirname(fileURLToPath(import.meta.url))
const read=file=>fs.readFileSync(file,'utf8')
const digest=data=>createHash('sha256').update(data).digest('hex')
const archive='course.tgz'
const out='dist'
if(fs.existsSync(archive)){
  execFileSync('tar',['xzf',archive,'.vercel/output/static'])
  fs.cpSync('.vercel/output/static',out,{recursive:true})
}else if(process.env.COURSE_STATIC){
  fs.cpSync(process.env.COURSE_STATIC,out,{recursive:true})
}else throw Error('Supply the pinned course.tgz or a COURSE_STATIC directory. See learning/README.md.')
const js='index-B9-32vDo.js',css='index-8oywATah.css'
let source=read(out+'/assets/'+js)
if(digest(source)!=='95a27c3a16db8f82083de2850109c0579cfdd127d4b5696eb5fbacd005fbdb81')throw Error('Unexpected course version. Check the adapter before updating.')
const modules=['feedback','swaps','coaching','exchanges','path','session','practice','hub'].map(name=>read(path.join(dir,name+'.mjs')).replace(/^export /gm,'')).join('\n')
function edit(start,end,replacement){
  const i=source.indexOf(start),j=end?source.indexOf(end,i+start.length):i+start.length
  if(i<0||j<0||source.lastIndexOf(start)!==i)throw Error('Missing or ambiguous integration point: '+start)
  source=source.slice(0,i)+replacement+source.slice(j)
}
const replace=(from,to)=>edit(from,null,to)
// Bind to the current course data after its original decks have initialized.
replace('const Kt=Yr.filter',`
const Coach=(()=>{
${modules}
const lookup=id=>lh.get('family-'+id)||wy().find(p=>p.id===id)
weave(ch,lookup)
arrange(ch,lookup)
for(const deck of [...rs,...ih])deck.phrases=deck.phrases.filter(p=>!['family-greet-4','family-repair-1','family-repair-2','family-repair-3','family-repair-4','family-eating-11','u2','u3','u4'].includes(p.id))
Object.assign(dh.find(m=>m.id==='understanding'),{title:'Short answers',goal:'Give an answer or ask what a word means.'})
Yr.splice(0,Yr.length,...ch,...dh)
return createHub({React:S,warmup:Ky,choices:Pn,turnSteps:ma,canPlay:Wn,partnerVoice:te=>!!ai.partner?.[ri(te)],phrases:wy(),course:ch,lessonPhrases:hh,AudioButtons:Ve,
  audio:Re,saveReview:wh,recordScore:Fr,useStore:gt,due:Ch,reviewId:ut.id,
  Penguin:ls,Household:gg,Recorder:Uy,ListenPacks:yg})
})();
const Kt=Yr.filter`)
replace('ut:Yr.find(t=>t.id===e)','ut:Yr.find(t=>t.id===e)??Coach.friends.find(t=>t.id===e)')
replace('function ph(e){if(e.kind','function ph(e){if(e.id.startsWith("friends-"))return "Friend";if(e.kind')
replace('S.useState("course"),[n,r]=S.useState(null)','S.useState("today"),[n,r]=S.useState(null)')
replace('function l(){my(),r(as),window.scrollTo(0,0)}','function l(){Coach.storage.set("session3:"+as,null);r(as);window.scrollTo(0,0)}')
replace('Start over at Lesson 1','Revisit Lesson 1')
replace('Family course complete','Course complete')
replace('children:[e==="course"&&s.jsx(lg','children:[s.jsx(Coach.Tab,{tab:e,open:r}),e==="course"&&s.jsx(lg')
edit('children:[s.jsxs("section",{className:"space-y-3",children:[s.jsx("h2",{className:"text-2xl font-black text-duo-eel",children:"Practice a conversation"','s.jsx(yg,{})','children:[')
replace('s.jsx(yg,{}),s.jsx(gg,{}),s.jsxs("details"','s.jsx(yg,{}),["localhost","127.0.0.1","[::1]"].includes(location.hostname)&&s.jsxs("details"')
edit('children:[s.jsx(Wu,{label:"Learn"','function Wu({','children:s.jsx(Coach.Navigation,{tab:e,select:id=>{i(false);t(id)}})})})]})}')
replace('Sounds & your Hindi head-start','Sounds and rhythm')
edit('function Nh({','function Ve(','function Nh(){return null}')
edit('function Fy(){','function oi(){','function Fy(){return s.jsx(Coach.Sounds,{})}')
replace('children:"Start the course"','children:"Finish sound practice"')
// Keep player state across exits. The old progress store remains authoritative.
replace('function Xy({moduleId:e,onExit:t}){var D,Z;','function Xy({moduleId:e,onExit:t}){var D,Z;const [resume]=S.useState(()=>Coach.position(e)),[seen]=S.useState(()=>resume.seen||Object.keys(Coach.skills()));')
replace('[i,o]=S.useState(!1),[l,u]=S.useState(),[c,f]=S.useState(),d=S.useMemo(()=>n?Ky(n,Date.now()):[],[n])','[i,o]=S.useState(!!resume.branch),[l,u]=S.useState(()=>Im.find(item=>item.label===resume.food)),[c,f]=S.useState(),d=S.useMemo(()=>resume.warm??(n?Coach.warmup(n,Ky(n,Date.now())):[]),[n])')
replace('[g,x]=S.useState(0),[b,M]=S.useState(0),[m,p]=S.useState([]),y=S.useRef(!1),w=g>=h.length,v=h[g];','[g,x]=S.useState(resume.step||0),[b,M]=S.useState(resume.correct||0),[m,p]=S.useState(resume.missed||[]),y=S.useRef(!1),w=g>=h.length,v=h[g];Coach.usePosition(e,w,g,i,l,d,b,m,seen);')
replace('children:i[0].roman}),i[0].te','children:i[0].roman+" — "+i[0].en}),i[0].te')
replace('function a(i){i.key==="Enter"&&(i.preventDefault(),n())}','function a(i){i.key==="Enter"&&i.target===document.body&&(i.preventDefault(),n())}')
replace('s.jsx("p",{className:"mt-3 text-center text-xs font-semibold text-duo-hare",children:"Say it out loud a couple of times, then continue."})','s.jsx(Coach.TeachExtra,{phrase:e}),s.jsx("p",{className:"mt-3 text-center text-sm font-semibold text-duo-wolf",children:"Look away and say it once. Then check the example."})')
// Recognition is a hypothesis. Save a grade only on Continue, never on a disputed take.
edit('Qn=!a||dn!==void 0?re(ie,Ci):void 0;','v({heard:ie,score:Qn','Qn=Coach.guide.assess(ie,Ci).score;')
edit('w.score!==void 0&&s.jsxs("div",{role:"status"','w.note&&s.jsx("p"', 'w.heard&&s.jsx(Coach.Feedback,{heard:w.heard,goal:z,onDispute:()=>v({...w,heard:"",score:void 0,note:"No score saved. Compare the example or record again."})}),')
replace('onClick:()=>c(!h&&(w.score??0)>=pn,w.choice,w.score)','onClick:()=>Coach.confirmAttempt(z,w,h,c)')
replace('children:z.roman}),n&&s.jsx("p"','children:z.roman}),s.jsx("p"')
edit('!P&&w.score===void 0&&s.jsx("a"',']})]}),s.jsx(Yt','s.jsx(Coach.Bookmark,{phrase:z}),(h||w.score===void 0)&&s.jsx(Coach.SelfCheck,{take:w,update:v})')
replace('children:"Which is closest to what you said?"','children:w.heard?s.jsxs(s.Fragment,{children:[Coach.romanize(w.heard)," · ",Coach.guide.assess(w.heard).en||"Meaning unclear. Choose your intent."]}):"Which is closest to what you said?"')
edit('a&&c&&s.jsxs("div",{className:"text-sm",children:[s.jsxs("span"', 'n==="error"&&s.jsx("div"', 'a&&s.jsx(Coach.Feedback,{heard:a.heardText,goal:Coach.guide.identify(e)}),')
edit('function ag({phrase:e,onDone:t})','function ig(', 'function ag({phrase:e,onDone:t}){return s.jsx(Wy,{reply:e,localTranscription:false,onDone:(ok,choice,score)=>t(score===undefined?undefined:ok)})}')
edit('h&&s.jsxs("p",{className:"text-sm",children:["Heard "', 'e.model.includes("[")','h&&s.jsx(Coach.Feedback,{heard:h}),s.jsx(Coach.Transcript,{line:L,pack:e}),')
replace('function A(k){k?(u(k),w("Check what the app heard, then send it."))','function A(k){k?(u(Coach.romanize(k)),w(Coach.guide.assess(k).en||"Check the words before sending. Meaning uncertain."))')
replace('children:k.text}),k.turn','children:Coach.romanize(k.text)}),k.turn')
replace('children:k.turn.en','children:Coach.romanize(k.turn.en)')
replace('"💡 ",k.turn.correction','"💡 ",Coach.romanize(k.turn.correction)')
replace('children:"My family phrases"','children:"My own phrases"')
replace('en:t.trim(),roman:r.trim(),te:"",note:i.trim()','en:Coach.romanize(t.trim()),roman:Coach.romanize(r.trim()),te:"",note:Coach.romanize(i.trim())')
replace('function xh(){return[...wy(),...Or().custom]}','function xh(){return[...wy(),...Or().custom.map(p=>({...p,roman:Coach.romanize(p.roman),en:Coach.romanize(p.en),note:Coach.romanize(p.note)}))]}')
replace('const e=gt(f=>f.custom),[t,n]','const e=gt(f=>f.custom).map(p=>({...p,roman:Coach.romanize(p.roman),en:Coach.romanize(p.en),note:Coach.romanize(p.note)})),[t,n]')
replace('A.status==="recording"?"Finish recording":L?"Checking speech…":w?"Record again":"Record my reply"','A.status==="recording"?"Finish recording":L?"Listening…":w?"Try again":et.available()&&!l&&!xe?"Check my words":"Record my reply"')
replace('R&&s.jsxs("div",{className:', 'et.available()&&!l&&!xe&&s.jsx("p",{className:"tc-copy",children:"Your browser may send speech to its recognition service. For private playback, choose Record only."}),R&&s.jsxs("div",{className:')
replace('A.status==="recording"&&s.jsx("p",{role:"status"', 'et.available()&&!l&&!xe&&oi()&&!k&&s.jsx("button",{type:"button",className:"tc-btn link",onClick:()=>{Re.stop();v(undefined);I(undefined);A.start()},children:"Record only • listen back"}),A.status==="recording"&&s.jsx("p",{role:"status"')

replace('Try the conversation with a family member.', 'Try this with a friend or relative.')
replace('n>0&&e.kind!=="roleplay"&&!e.unit','n>0&&e.kind!=="roleplay"&&!e.unit&&e.id!==ut.id')


replace('v.review&&A&&(j??0)>=pn&&wh(k.id,null)','A&&(j??0)>=pn&&wh(k.id,null)')

replace('repairPhrase:n.id==="family-eating"?tl.repeat.roman:void 0,','')
replace('repairPhrase:o="inkosaari cheppandi",','')
edit('onClick:F,children:p?"Replay the repeat"', 'onClick:()=>{d(!f),g(!0)},children:f?', '')
edit('x&&s.jsxs("p",{className:"text-sm text-duo-wolf",children:["Say "', 'f&&s.jsxs("p",{className:"text-sm font-semibold text-duo-wolf",children:[t.roman','')
replace('I handled a follow-up, or asked for a repeat and then answered.','I handled a follow-up in my own words.')
replace(' Ask one real question and use a repeat request if you need it.','')
replace('Ask for a repeat or repeat the direction back.","inkosaari cheppandi."','Confirm the direction and thank them.","sare, thanks!"')
replace('function hh(e){return e.kind','function hh(e){if(e.core)return e.core;return e.kind')
replace('function qy(e,t){var','function qy(e,t,seen){if(e.unit)return Coach.steps(e,t,seen);var')
replace('...qy(n,i)]','...qy(n,i,seen)]')
replace('e.kind==="roleplay"?[]:Ch(t,r)','Ch(t,r)')
replace('A.kind!=="meal-vocabulary"','!["meal-vocabulary","pattern","preview"].includes(A.kind)')
replace('Re.speak(v.phrase.te,{rate:r})','Re.speak(v.phrase.te,{rate:v.kind==="teach"?Math.min(.76,r):r,variant:v.review?"partner":"model"})')
replace('function N(){x(A=>A+1)}function $(A,z,j=!1){','function N(){if(v?.kind==="teach")Coach.mark(v.phrase,"show");if(v?.kind==="preview")for(const p of v.lines)Coach.mark(p,"show");x(A=>A+1)}function $(A,z,j=!1){Coach.mark(A,j?"listen":"speak",z,v.review?"review":v.conversation?e+"-scene":e);')
replace('(v==null?void 0:v.kind)==="teach"&&s.jsx(ng,','Coach.level(v)&&s.jsx("p",{className:"tc-label mb-3",children:Coach.level(v)}),v?.kind==="preview"&&s.jsx(Coach.Preview,{lines:v.lines,next:N},g),v?.kind==="pattern"&&s.jsx(Coach.PatternStep,{m:n,next:N},g),(v==null?void 0:v.kind)==="teach"&&s.jsx(ng,')
replace('function rg({phrase:e,options:t,onDone:n})','function rg({phrase:e,options:t,onDone:n,review})')
replace('s.jsx(rg,{phrase:v.phrase,options:v.options','s.jsx(rg,{phrase:v.phrase,review:v.review,options:v.options')
replace('bg-white py-6",children:s.jsx(Ve,{text:e.te})','bg-white py-6",children:s.jsx(Ve,{text:e.te,variant:review?"partner":"model"})')

replace('e.unit&&!o&&s.jsxs("fieldset"','e.unit&&s.jsx(Coach.Mission,{m:e}),e.unit&&!o&&s.jsxs("fieldset"')
replace('i?"Nicely done!":"Correct answer:",detail:i?e.note:', 'i?"Nicely done!":"Correct answer:",detail:i?e.roman+" — "+e.en+(e.note?" · "+e.note:""):')
replace('targetScript:e.te,onScored:a=>Fr({phraseId:e.id,score:a.overall,at:Date.now()})','targetScript:e.te')

// New asset URLs and HTML revision allow existing Workbox installations to update.
let html=read(out+'/index.html'),sw=read(out+'/sw.js')
for(const [old,data,ext] of [[js,source,'js'],[css,read(out+'/assets/'+css)+'\n'+read(path.join(dir,'learning.css')),'css']]){
  const name='speaking-'+digest(data).slice(0,12)+'.'+ext
  fs.writeFileSync(out+'/assets/'+name,data)
  html=html.replaceAll(old,name);sw=sw.replaceAll(old,name)
  console.log(name)
}
fs.writeFileSync(out+'/index.html',html)
fs.writeFileSync(out+'/sw.js',sw.replace(/url:"index.html",revision:"[^"]+"/,'url:"index.html",revision:"'+digest(html).slice(0,32)+'"'))

