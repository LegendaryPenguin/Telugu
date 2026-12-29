// Add a transfer exercise after each set of short lessons. The same words
// resurface in a different conversation. Later replies start with less support.
export function weave(course,lookup){
  const exchanges=[
    ['Switch from an elder to a friend','Two people take turns on a call. Listen for who is speaking and change your reply.',[
      ['greet-2','greet-3','An elder checks in. Say you’re well and ask about them.'],
      ['fast-2','register-4','Your friend takes the phone. Answer casually and ask back.'],
      ['fast-3','u3','You missed the question. Ask your friend to repeat it.'],
      ['g4','doing-4','Now you catch it. Tell your friend you’re studying.']]],
    ['Who’s in the photo?','You’re showing a family photo to a friend. Answer, then ask about their family.',[
      ['photo-who-1','photo-who-2','Point out your older sister.'],
      ['chat-sister','chat-here','Say she is right here.'],
      ['parents-1','parents-3','Your friend introduces their mom. Ask how she is.'],
      ['chat-mom-well','chat-good','Acknowledge the good news.']]],
    ['Someone offers you more','A relative is serving lunch. Answer politely, then check in with a friend at the table.',[
      ['eating-1','eating-2','An older relative asks if you ate. Say yes in a full sentence.'],
      ['chat-more','offers-3','You’ve had enough. Compliment the food.'],
      ['drinks-3','offers-2','Decline tea politely.'],
      ['chat-okay','eating-5','Now turn to a close friend. Ask if they ate.'],
      ['eating-2','eating-7','They have eaten. Find out what they ate.'],
      ['chat-idli','react-2','Acknowledge what your friend had.']]],
    ['A friend calls while you cook','A friend phones you. Pick up on the regional wording and say what you’re doing.',[
      ['local-2','place-2','Say you are at home.'],
      ['fast-3','doing-3','Tell them you’re cooking.'],
      ['eating-5','eating-3','You haven’t eaten yet.'],
      ['eating-8','eating-10','Explain you’ll eat later.']]],
    ['Make plans when today falls through','You and a friend want to meet. Listen for a change and find another time.',[
      ['p7','free-3','You’re busy now.'],
      ['s6','days-2','Suggest tomorrow.'],
      ['time-2','time-3','Offer to come at six.'],
      ['together-2','together-3','Repeat the whole plan so neither of you forgets.']]],
    ['Yesterday, now and tomorrow','A relative calls to catch up. Anchor each answer to the day they ask about.',[
      ['yesterday-3','yesterday-2','Tell them you cooked at home yesterday.'],
      ['doing-1','doing-2','Say you’re working now.'],
      ['time-1','tomorrow-1','Tell them you’ll come tomorrow.'],
      ['chat-okay','tomorrow-2','Promise to call tomorrow too.']]],
    ['Order when the first choice is gone','Ask about a dish and work out a backup order. Listen for the difference between yes and sold out.',[
      ['chat-yes','available-1','Ask if there is biryani.'],
      ['available-2','available-3','Point at another dish and ask for that instead.'],
      ['chat-takeaway','chat-to-go','Ask to take it away.'],
      ['chat-okay','order-3','Check if you can pay by card.']]],
    ['Find a friend in town','You’re meeting a friend. Repeat the direction before taking the turn.',[
      ['g6','eta-1','Tell your friend you’re on the way.'],
      ['directions-2','chat-left','Confirm you heard left.'],
      ['chat-yes','eta-2','Say how many minutes you’ll be. Use ten.'],
      ['chat-arrive','arrived-2','Tell them you’ve just arrived.']]],
    ['Join a family celebration','You arrive at a family gathering. Listen for the occasion before giving your wishes.',[
      ['welcome-1','chat-thanks','Thank your host.'],
      ['chat-bday','wishes-1','Wish them a happy birthday.'],
      ['chat-thanks','photo-1','Suggest a photo together.'],
      ['chat-yes','photo-2','Ask everyone to look this way.']]],
    ['Hear a friend’s update','Use a short reaction, ask a follow-up, then acknowledge the outcome.',[
      ['feeling-1','why-1','Your friend sounds tired. Ask what happened.'],
      ['story-1','why-3','Encourage them to keep telling the story.'],
      ['story-3','react-2','Show that you followed the ending.'],
      ['feeling-3','chat-good','Acknowledge that they’re feeling better.']]],
    ['Switch between fast and careful speech','Recognize a shortened question, then shift from a friend to an elder.',[
      ['fast-2','register-4','Answer a casual greeting.'],
      ['local-2','place-3','Tell your friend you’re at the office.'],
      ['mixed-1','chat-meeting-over','Confirm your meeting is over.'],
      ['doing-1','repair-1','An elder joins. Ask them to slow down politely.'],
      ['doing-1','doing-2','Now answer the repeated question.']]],
    ['Stay in the conversation','A friend calls with a problem. Ask about it, follow up and decide when to catch up again.',[
      ['story-1','why-1','Ask what happened.'],
      ['problem-1','why-3','Find out what happened next.'],
      ['story-3','chat-good','React to the outcome.'],
      ['voice-note-3','chat-yes','Agree to speak tomorrow.'],
      ['time-2','together-3','Suggest meeting tomorrow at six instead.']]]
  ]
  const order=[0,1,9,2,3,4,5,10,8,6,7,11]
  const groups=order.map((original,index)=>{
    const lessons=course.slice(original*5,original*5+5)
    const [title,setting,rows]=exchanges[original]
    const turns=rows.map(([from,to,situation])=>({partner:lookup(from),reply:lookup(to),situation}))
    if(turns.some(t=>!t.partner||!t.reply))throw Error('Missing phrase for '+title)
    return [...lessons.slice(0,4),{id:'family-exchange-'+original,title,unit:lessons[0].unit,
      kind:'roleplay',goal:setting,setting,turns,coaching:index<4?0:1},lessons[4]]
  })
  course.splice(0,course.length,...groups.flat())
}
