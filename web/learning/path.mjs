// Keep progress keyed by the original activity and phrase IDs, independent of order.
export function arrange(course,get) {
  const byKey=new Map(course.map(m=>[m.id.slice(7),m]))
  byKey.delete('repair')
  // Use explicit audience labels whenever casual and respectful prompts coexist.
  for(const [id,en] of Object.entries({'greet-2':'How are you? (respectful)','greet-3':'I’m doing well. And you? (respectful)','doing-1':'What are you doing? (respectful)','eating-1':'Did you eat? (respectful)','eating-5':'Did you eat? (familiar)','place-1':'Where are you? (respectful)','g6':'Where are you? (familiar)'}))get(id).en=en
  get('introduce-1').note='Use your own name in place of Kiran.'
  get('eating-5').note='Use this with a friend. For an elder, say tinnaaraa?'
  get('g10').note='Use kaadu to correct a statement, like “No, that’s not it.” To decline an offer, use vaddu.'
  get('register-4').note='Nuvvu? means “And you?” with a close friend.'
  get('fast-1').note='Ask this of a friend. Etlaa means how.'
  const phrase=id=>{
    const value=get(id)
    if(!value)throw Error('Missing phrase '+id)
    return value
  }
  function set(id,title,goal,ids,rows){
    const m=byKey.get(id)||{kind:'lesson',id:'family-'+id}
    const turns=rows.map(([a,b,situation])=>({partner:a?phrase(a):undefined,reply:phrase(b),situation}))
    Object.assign(m,{title,goal,setting:goal,turns,branch:null,variation:null,coaching:0})
    if(ids)m.core=ids.split(' ').map(phrase)
    byKey.set(id,m)
    return m
  }
  set('greet','Say hello to a friend','You run into a friend after class. Say hello, answer their question and ask it back.',
    'greet-1 fast-1 register-4',[
      [null,'greet-1','Greet your friend.'],
      ['fast-1','register-4','Say you’re doing well and ask how they are.']])
  set('quick','Yes, no, okay, really?','Your friend asks if you’re doing well. Give a short answer and react to news.',
    'chat-yes g10 chat-okay react-1',[
      ['fast-1','register-4','Say you’re doing well. Ask about them.'],
      ['chat-im-well','chat-okay','Acknowledge their answer with “Okay.”'],
      [null,'react-1','They share a surprise. Ask “Really?”']])
  set('register','A friend or an elder?','You greet a relative and a friend on the same call. Change how you ask “And you?”',
    'greet-2 greet-3 fast-2 register-4',[
      ['greet-2','greet-3','Tell your elder you’re well and ask back respectfully.'],
      ['fast-2','register-4','Now give the same answer to a close friend.']])
  set('ask-doing','What are you doing?','Start a chat with a friend. Learn the question and one short reply.',
    'fast-3 doing-4 doing-1',[
      ['fast-3','doing-4','Tell your friend you’re studying.'],
      [null,'fast-3','Ask your friend what they’re doing.']])
  set('doing','Studying, working or cooking?','Your friend calls while you’re busy. Change your answer to fit the moment.',
    'doing-4 doing-2 doing-3',[
      ['fast-3','doing-2','You’re at work. Say you’re working.'],
      ['doing-1','doing-3','Later a relative calls. You’re cooking now.']])
  set('exchange-0','Your first conversation','A friend calls after class. Answer, check in and find out what they’re doing.',null,[
    [null,'greet-1','Pick up and say hello.'],
    ['fast-2','register-4','Say you’re well and ask back.'],
    ['chat-im-well','fast-3','Find out what they’re doing.'],
    ['doing-3','chat-okay','Acknowledge what you heard.'],
    ['fast-3','doing-4','Tell them you’re studying.']])
  const meal=byKey.get('eating')
  meal.title='Did you eat? What did you have?'
  meal.core='eating-5 eating-2 eating-6 eating-7 eating-8 eating-9'.split(' ').map(phrase)
  byKey.get('offers').core='offers-1 offers-2 offers-3 eating-4'.split(' ').map(phrase)
  byKey.get('home-instructions').core='home-instructions-1 home-instructions-2 home-instructions-3 register-3'.split(' ').map(phrase)
  byKey.get('practice-4').turns[0].situation='Say you’re at home.'
  byKey.get('problem').turns[2]={partner:phrase('chat-teach'),reply:phrase('problem-3'),situation:'Say you’ll try the suggestion.'}
  set('place','Where are you? Where are you going?','A friend wants to find you. Ask where they are and say where you are.',
    'g6 place-2 place-3 q2 eta-1',[
      ['g6','place-2','Tell your friend you’re home.'],
      [null,'q2','Ask where they’re going.'],
      ['eta-1','g6','They’re on the way. Ask where they are now.']])
  set('drinks','Ask for what you want','Your friend is getting drinks. Ask for tea or decline, then offer them some.',
    'q6 drinks-2 fd6 drinks-3 drinks-1',[
      ['q6','drinks-2','Ask for tea.'],
      ['drinks-3','fd6','A friend offers another cup. Say you don’t want any.']])
  set('prefer','Likes and dislikes','Talk about your favorite drink and compare two options.',
    'prefer-1 prefer-2 prefer-3',[
      ['q6','prefer-1','Tell your friend you like coffee.'],
      ['drinks-3','prefer-2','Tell them you prefer tea.']])
  set('exchange-3','A call before lunch','You’re at home. A friend calls to check in and take your drink order.',null,[
    ['g6','place-2','Tell them you’re at home.'],
    ['fast-3','doing-3','Say you’re cooking.'],
    ['eating-5','eating-6','Tell them you haven’t eaten yet.'],
    ['eating-8','eating-9','Tell them you’re about to eat.'],
    ['q6','drinks-2','Ask for tea.']])
  set('free','Are you free? Let’s meet','A friend suggests going out. Explain when you have time.',
    'p7 free-3 free-2 free-1 days-2',[
      ['p7','free-3','You’re busy right now.'],
      [null,'days-2','Suggest meeting tomorrow.']])
  set('days','Today, tomorrow and yesterday','Talk about being home and make a plan for tomorrow.',
    'days-1 days-3 days-2 s6',[
      [null,'days-1','Explain that you’ll be home today.'],
      ['s6','days-2','Suggest tomorrow.']])
  set('introduce','Introduce yourself and your family','Meet someone at a family gathering. Use your own name and introduce a parent.',
    'introduce-1 introduce-2 introduce-3 parents-1 parents-2',[
      ['introduce-2','introduce-1','Give your own name. Kiran is an example.'],
      [null,'introduce-3','Tell them you’re learning Telugu.'],
      [null,'parents-1','Introduce your mom.']])
  set('practice-1','A one-minute catch-up','Your friend calls to make plans. Listen first and try to answer from memory.',null,[
    ['fast-2','register-4','Check in with your friend.'],
    ['g6','place-2','Tell them where you are.'],
    ['fast-3','doing-4','Say what you’re doing.'],
    ['eating-5','eating-2','You already ate.'],
    ['eating-7','chat-idli','Tell them you had idli.'],
    ['p7','free-3','Explain you’re busy now.'],
    ['s6','days-2','Suggest meeting tomorrow.'],
    ['chat-okay','chat-okay','Confirm the plan.']]).coaching=1
  set('fast','Catch a quick greeting','A cousin runs words together. Listen for the familiar greeting.',
    'fast-1 fast-2 fast-3',[['fast-2','register-4','Answer your cousin.'],['fast-3','doing-2','Say you’re working.']])
  set('practice-11','Talk to two people','Switch between a cousin and a relative on a call.',null,[
    ['fast-2','register-4','Ask how your cousin is doing too.'],
    ['place-1','place-2','Tell your relative you’re home.'],
    ['mixed-2','mixed-3','Offer to share your location on WhatsApp.']]).coaching=1
  const home=byKey.get('family-phrase')
  home.goal='Find out what a relative calls something at home.'
  home.turns[1]={partner:phrase('chat-teach'),reply:phrase('family-phrase-3'),situation:'After trying the word, check whether you got it right.'}
  byKey.get('practice-8').turns[1]={partner:phrase('directions-2'),reply:phrase('chat-left'),situation:'Check that you should turn left.'}
  byKey.get('phone').core='phone-1 chat-hear chat-cant-hear phone-2 phone-3'.split(' ').map(phrase)
  byKey.get('taste').core='taste-1 taste-2 taste-3 eating-3 eating-10'.split(' ').map(phrase)
  const order=[
    ['Your first conversation','greet quick register ask-doing doing exchange-0'],
    ['Everyday check-ins','eating place drinks prefer exchange-3'],
    ['Making a connection','free days introduce practice-1'],
    ['Calls and family','phone parents siblings photo-who exchange-1 practice-2'],
    ['At the table','offers taste exchange-2 practice-3'],
    ['Around the house','home-instructions find practice-4'],
    ['Keep a conversation going','react why feeling exchange-9 practice-10'],
    ['Making plans','time invite exchange-4 practice-5'],
    ['Yesterday and tomorrow','arrived yesterday tomorrow negative exchange-5 practice-6'],
    ['Telangana and Hyderabad listening','fast local mixed family-phrase exchange-10 practice-11'],
    ['Visits and family occasions','welcome help wishes photo exchange-8 practice-9'],
    ['Shops and restaurants','price quantity available order exchange-6 practice-7'],
    ['Getting around Hyderabad','destination directions auto eta exchange-7 practice-8'],
    ['Longer conversations','story problem together voice-note exchange-11 practice-12']
  ]
  const next=order.flatMap(([unit,keys])=>keys.split(' ').map(k=>Object.assign(byKey.get(k),{unit})))
  if(new Set(next).size!==byKey.size||next.length!==byKey.size)throw Error('Check course ordering.')
  course.splice(0,course.length,...next)
}
