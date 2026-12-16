export const names=['Tarokh','Nooshin'], duration=30000, radius=54
export function targets(seed,time){
 return [0,1,2].map(lane=>{
  const phase=seed*(lane+1)+lane*17, seconds=time/1000
  return [170+lane*330+80*Math.sin(phase+seconds*1.63)+24*Math.cos(phase+seconds*3.2),
   275+72*Math.cos(phase+seconds*1.31)+23*Math.sin(phase+seconds*3.71)]
 })
}
export function points(seed,[time,x,y]){
 const distance=Math.min(...targets(seed,time).map(([cx,cy])=>Math.hypot(x-cx,y-cy)))
 return [100,70,40,10].find((_,index)=>distance<=radius*(index+1)/4)??0
}
export const empty=()=>({matches:[],settings:[{},{}]})
export function settle(state,now){
 const match=state.matches.at(-1)
 if(!match||match.done)return
 for(const turn of match.turns)if(turn&&!turn.end&&now>=turn.start+duration)turn.end=turn.start+duration
 const count=match.turns.filter(turn=>turn?.end).length
 if(count===2){
  match.done=true
  const [first,second]=match.turns.map(turn=>turn.score)
  match.winner=first===second?null:Number(second>first)
  match.status=match.winner===null?'MATCH_DRAW':'MATCH_COMPLETED'
 }else if(!match.turns.some(turn=>turn&&!turn.end))match.status='WAITING_FOR_SECOND_PLAYER'
}
export function change(state,player,{action,id,shot,value},now){
 const check=ok=>{if(!ok)throw Error('Action unavailable. Refresh the arena.')}
 check(player===0||player===1)
 settle(state,now)
 let match=state.matches.at(-1)
 if(action==='read')return
 if(action==='settings'){
  check(['English','فارسی'].includes(value.language)&&['High','Medium','Low'].includes(value.quality)&&typeof value.effects==='boolean'&&['music','sound','ambient'].every(key=>Number.isFinite(value[key])&&value[key]>=0&&value[key]<=100))
  for(const key of ['shake','feedback'])if(key in value)check(typeof value[key]==='boolean')
  for(const key of ['size','glow'])if(key in value)check(Number.isFinite(value[key])&&value[key]>=0&&value[key]<=150)
  state.settings[player]=Object.fromEntries(['language','quality','effects','music','sound','ambient','shake','feedback','size','glow'].filter(key=>key in value).map(key=>[key,value[key]]))
 }else if(action==='start'){
  check(id===(match?.id??0))
  if(!match||match.done){
   match={id:id+1,created:now,seed:Math.random()*1000,turns:[null,null]}
   state.matches.push(match)
  }
  check(!match.turns[player]&&!match.turns.some(turn=>turn&&!turn.end))
  match.status=match.turns.some(Boolean)?'SECOND_TURN_IN_PROGRESS':'FIRST_TURN_IN_PROGRESS'
  match.turns[player]={start:now+3000,score:0,hits:0,shots:0,last:-500}
 }else if(action==='shot'){
  const turn=match?.turns[player]
  check(turn&&!turn.end&&match.id===id&&Array.isArray(shot)&&shot.length===3&&shot.every(Number.isFinite))
  const [time,x,y]=shot,elapsed=now-turn.start
  check(elapsed>=0&&time>=0&&time<duration&&Math.abs(time-elapsed)<1800&&time-turn.last>=400&&x>=0&&x<=1000&&y>=0&&y<=560)
  turn.last=time
  turn.shots++
  const score=points(match.seed,shot)
  turn.score+=score
  if(score)turn.hits++
 }else{
  match=state.matches.find(item=>item.id===id)
  check(match?.done&&match.winner!==null)
  const reward=match.reward
  if(action==='ask'){
   check(!reward&&player===match.winner&&typeof value==='string'&&value.trim()&&value.length<=240)
   match.reward={creator:player,recipient:1-player,text:value.trim(),status:'PENDING',created:now}
  }else{
   check(action==='respond'&&reward?.recipient===player&&
    (reward.status==='PENDING'&&['ACCEPTED','DECLINED'].includes(value)||reward.status==='ACCEPTED'&&value==='COMPLETED'))
   reward.status=value
  }
 }
}
export function stats(state,player){
 const turns=state.matches.map(match=>match.turns[player]).filter(turn=>turn?.end)
 const wins=state.matches.filter(match=>match.winner===player).length
 return [turns.reduce((sum,turn)=>sum+turn.score,0),turns.reduce((best,turn)=>Math.max(best,turn.score),0),wins,turns.length,turns.at(-1)?.end,Math.round(100*wins/Math.max(1,state.matches.filter(match=>match.done).length))+'%']
}
