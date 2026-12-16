import {relief} from './relief.mjs'
import {impact,atmosphere} from './effects.mjs'
import {names,points,targets,radius,duration} from './rules.mjs'
import {scenery,sight} from './scene.mjs'
import {translate as tr,numberText as num,playerName} from './locale.mjs'
import {player,clock,update} from './database.mjs'
import {preferences,tone,melody} from './audio.mjs'
export const gun=index=>index?'nooshin-sniper':'tarokh-awp'
export const arena=index=>'arena-'+names[index].toLowerCase()+'.jpg'
export async function preload(){
 await Promise.allSettled([arena(player),gun(player)+'-fps.png','popup-'+names[player].toLowerCase()+'.png'].map(file=>{
  const asset=new Image()
  asset.src='assets/'+file
  return asset.decode()
 }))
}
export function play(match,finish){
 const turn=match.turns[player],accent=player?'#ff9ddd':'#ffcb63'
 const root=document.querySelector('main')
 root.innerHTML=`<div class="hud"><b>${playerName(player)}</b><span id="clock"></span><span id="total"></span><span id="hits"></span></div>
 <div class="field"><canvas width="1000" height="560"></canvas><div class="weapon"><img src="assets/${gun(player)}-fps.png"><i class="spark"></i><i class="mist"></i></div>
 <aside style="background-image:url(assets/popup-${names[player].toLowerCase()}.png)"><strong dir="rtl">${tr(player?'آفرین جوجویی قوی و تیرانداز من ❤️':'آفرین شوشویی گوی من ❤️')}</strong><small>${tr("From")} ${playerName(1-player)}</small></aside><div class="count"></div></div>
 <small>NT-${String(match.id).padStart(6,'0')} · ${tr(match.status)} · <span id="sync">${tr("LIVE")}</span></small>`
 const find=selector=>root.querySelector(selector)
 const canvas=find('canvas'),context=canvas.getContext('2d'),popup=find('aside')
 const aim=[500,280],bursts=[]
 let previous,frameTime=0,pending=Promise.resolve(),ended=false,hide
 function move(event){
  const rect=canvas.getBoundingClientRect()
  aim[0]=Math.min(1000,Math.max(0,(event.clientX-rect.left)*1000/rect.width))
  aim[1]=Math.min(560,Math.max(0,(event.clientY-rect.top)*560/rect.height))

 }
 const elapsed=()=>clock()-turn.start
 const weapon=find('.weapon'),motion=preferences.effects&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const model=relief(weapon,player,preferences.quality)
 const controller=new AbortController()
 let focusing=false,focus=0,confirmed=-1,drift=0,lift=0
 for(const key of ['keydown','keyup'])window.addEventListener(key,event=>{
  if(event.key==='Shift')focusing=event.type==='keydown'
 },{signal:controller.signal})
 canvas.oncontextmenu=event=>event.preventDefault()
 function shoot(event){
  move(event)
  if(ended||event.button!==0||elapsed()<0||elapsed()>=duration||frameTime-turn.last<400)return
  const shot=[frameTime,...aim],score=points(match.seed,shot)
  turn.last=frameTime;turn.score+=score;turn.shots++;if(score)turn.hits++
  bursts.push(shot.concat(score))
  if(score&&preferences.feedback)confirmed=frameTime+165
  if(motion){
   weapon.animate([{rotate:'0deg'},{rotate:player?'3deg':'5deg',translate:'3% 4%',offset:.13},{rotate:'-1deg',translate:'-1% 1%',offset:.55},{rotate:'0deg'}],{duration:390,easing:'ease-out'})
   weapon.animate([{filter:'brightness(1.55)'},{filter:'brightness(1)'}],175)
   find('.spark').animate([{opacity:1,scale:1},{opacity:0,scale:2}],100)
   find('.mist').animate([{opacity:.55},{opacity:0,translate:'-20% -90%',scale:2}],370)
   if(preferences.shake)document.body.animate([{'--kick':'-3px'},{'--kick':'2px'},{'--kick':'0px'}],140)
  }
  tone(player?1200:320,.08,'triangle','sound',.18)
  tone(player?740:180,.26,player?'triangle':'sawtooth')
  if(score)melody(880,score===100?1760:1100)
  if(score===100){
   clearTimeout(hide);popup.style.display='grid'
   popup.animate([{opacity:0,scale:'.7'},{opacity:1,scale:'1'}],200)
   hide=setTimeout(()=>popup.style.display='none',1450)
  }
  pending=pending.then(()=>update('shot',{id:match.id,shot})).catch(()=>find('#sync').textContent=tr('Shot not saved'))
 }
 canvas.onpointermove=move
 canvas.onpointerdown=event=>{if(event.button===2){focusing=true;canvas.setPointerCapture(event.pointerId)}else if(event.pointerType==='mouse')shoot(event);else move(event)}
 canvas.onpointerup=event=>{if(event.button===2)focusing=false;else if(event.pointerType!=='mouse')shoot(event)}
 function circle(x,y,size,fill){
  context.beginPath();context.arc(x,y,size,0,Math.PI*2)
  if(fill){context.fillStyle=fill;context.fill()}else context.stroke()
 }
 async function render(){
  const time=elapsed()
  if(time>=duration){
   ended=true;model?.cleanup();controller.abort();find('#clock').textContent=num(0);melody(523,392,294)
   find('.count').textContent=tr('Time!')
   await pending
   return finish(match.id)
  }
  frameTime=Math.max(0,Math.floor(time))
  const seconds=Math.ceil((duration-frameTime)/1000),count=time<0?Math.ceil(-time/1000):time<500?tr('GO!'):''
  const signal=count||seconds
  if(signal!==previous&&(count||seconds<=5))tone(count===tr('GO!')?950:420)
  previous=signal
  find('.count').textContent=num(count)
  find('#clock').textContent=num(seconds)+' '+tr('s')
  find('#total').textContent=num(turn.score)+' '+tr('pts')
  find('#hits').textContent=num(turn.hits)+'/'+num(turn.shots)+' '+tr('hits')
  context.clearRect(0,0,1000,560)
  find('#clock').classList.toggle('urgent',seconds<=10)
  find('.hud').style.setProperty('--remaining',100*(duration-frameTime)/duration+'%')
  focus+=((focusing?1:0)-focus)*(motion?.18:1)
  drift+=((aim[0]-500)/65-drift)*.11
  lift+=((aim[1]-280)/60-lift)*.11
  const kick=motion?Math.max(0,1-(frameTime-(bursts.at(-1)?.[0]??-500))/180):0
  const sway=motion?Math.sin(time*.0025)*.55:0
  weapon.style.transform='perspective(850px) translate('+(drift*.64+focus*12)+'%,'+(lift*.55+focus*15+sway)+'%) rotateY('+(-drift*.85)+'deg) rotateX('+(lift*.7)+'deg) rotateZ('+(drift*.22+sway*.4)+'deg)'
  model?.draw(drift*.038,lift*.042,motion?time:0,kick)
  scenery(context,player,frameTime,aim,preferences)
  if(motion&&preferences.quality==='High')atmosphere(context,player,frameTime)
  context.lineWidth=3;context.strokeStyle='#180f17'
  for(const [x,y] of targets(match.seed,frameTime)){
   context.save()
   if(time<0&&motion){context.translate(x,y);context.scale(Math.min(1,(time+3000)/650),Math.min(1,(time+3000)/650));context.translate(-x,-y)}
   context.fillStyle='#10071780';context.beginPath();context.ellipse(x,497,57,8,0,0,Math.PI*2);context.fill()
   const stand=context.createLinearGradient(x-6,0,x+6,0)
   stand.addColorStop(0,'#150f17');stand.addColorStop(.4,accent);stand.addColorStop(1,'#261726')
   context.fillStyle=stand;context.fillRect(x-6,y,12,497-y)
   context.fillRect(x-33,490,66,8)
   circle(x+(x-500)*.017,y+5,radius+5,'#241c21')
   circle(x,y,radius+5,accent)
   circle(x,y,radius+4,'#17121c')
   ;['#fff1da','#251e29',accent,'#ce1838'].forEach((color,index)=>circle(x,y,radius*(4-index)/4,color))
   const reflection=context.createLinearGradient(x-40,y-50,x+24,y+54)
   reflection.addColorStop(0,'#ffffff65');reflection.addColorStop(.44,'#ffffff00');reflection.addColorStop(1,'#21021166')
   circle(x,y,radius,reflection)
   circle(x,y,3,'white');context.restore()
  }
  context.textAlign='center';context.font='bold 29px Arial'
  while(bursts.length&&frameTime-bursts[0][0]>650)bursts.shift()
  for(const [start,x,y,score] of bursts){
   const age=(frameTime-start)/650
   if(age>1)continue
   context.strokeStyle=accent;circle(x,y,8+age*40)
   context.fillStyle='white'
   context.strokeText('+'+num(score),x,y-30-age*46);context.fillText('+'+num(score),x,y-30-age*46)
   if(motion&&preferences.quality!=='Low')impact(context,player,age,score,x,y,preferences.quality)
  }
  sight(context,aim,player,preferences,frameTime,frameTime<confirmed,focus)
  requestAnimationFrame(render)
 }
 render()
}
