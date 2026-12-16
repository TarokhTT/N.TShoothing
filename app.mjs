import {translate as tr,numberText as num,playerName,requestText,language,persian,selector} from './locale.mjs'
import {names,stats} from './rules.mjs'
import {api,update,player,cloud} from './database.mjs'
import {preload,arena,gun,play} from './game.mjs'
import {preferences as prefs,melody} from './audio.mjs'
const get=query=>document.querySelector(query),main=get('main'),nav=get('nav'),footer=get('footer')
const button=(key,label,style='')=>`<button class="${style}" data-key="${key}">${label}</button>`
const avatar=index=>`<i class="avatar p${index}"></i>`
const number=id=>'NT-'+String(id).padStart(6,'0')
const date=time=>time?new Date(time).toLocaleDateString(persian?'fa-IR':'en-US'):'—'
const escapeText=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;')
const latest=()=>state.matches.at(-1)
let current=login
let state,selected,busy=false,notice
function background(file,style=''){
 document.body.className=style+(prefs.effects?'':' still')
 document.body.style.setProperty('--scene','url("assets/'+file+'")')
 main.scrollTop=0
}
function show(content,file='main-menu-bg.jpg',style=''){
 background(file,style)
 nav.innerHTML=button('home',player===null?'N.T':playerName(player))+button('board',tr('Leaderboard'))+button('history',tr('History'))+(player===null?'':button('settings',tr('Settings'))+button('choose',tr('Switch')))+button('exit',tr('Exit'))+selector()
 footer.textContent=tr(cloud?'Private arena · Online':'Demo mode · Saved in this browser only')
 main.innerHTML='<section>'+content+'</section>'
}
function login(){
 current=login
 background('main-menu-bg.jpg','entry')
 nav.innerHTML=selector();footer.innerHTML=playerName(0)+' <em>♥</em> '+playerName(1)
 main.innerHTML=`<form><img class="crest" src="assets/nt-logo.png" alt="N.T"><h1>N.T SHOOTING <span>RACE</span></h1><div class="tag">${tr('Love')} <em>•</em> ${tr('Aim')} <em>•</em> ${tr('Win')}</div>
 <div class="access"><input type="password" required autocomplete="current-password" aria-label="${tr('Private access password')}" placeholder="${tr('Private access password')}"><button class="primary">${tr('Play Now')}</button></div></form>`
 get('form').onsubmit=event=>{event.preventDefault();run('login')}
}
function choose(){
 current=choose
 show('<h2>'+tr('Choose your player')+'</h2><div class="pair">'+names.map((name,index)=>{
  const [score,best,wins]=stats(state,index)
  return button('pick'+index,`${avatar(index)}<small>${tr('PLAYER')} ${num('0'+(index+1))}</small><h2>${playerName(index)}</h2><img src="assets/${gun(index)}-showcase.png"><div>${num(score)} ${tr('pts')} · ${tr('Best')} ${num(best)} · ${num(wins)} ${tr('wins')}</div>`,'card p'+index)
 }).join('')+'</div>')
}
function home(){
 current=home
 if(player===null)return choose()
 const match=latest(),turn=match?.turns[player],other=match?.turns[1-player]
 const fresh=!match||match.done
 const waiting=!fresh&&(turn?.end||other&&!other.end)
 const status=fresh?tr('30 seconds · Three moving targets'):other?.end?[playerName(1-player),tr('has completed their round!'),num(other.score),tr('pts'),tr('Your turn is ready!')].join(' '):waiting?tr('Waiting for')+' '+playerName(1-player):tr('Your clock is running')
 show(`${avatar(player)}<small>${tr('N.T HEART SHOOTING ARENA')}</small><h2>${playerName(player)}</h2><p>${status}</p>
 ${waiting?button('home',tr('Refresh')):button('start',fresh?tr('New match'):turn?tr('Resume'):tr('Start turn'),'primary')}
 ${match?button('view'+match.id,number(match.id)+' · '+tr('Results')):''}
 <p>${tr('Aim and click, or drag and release. Center to edge: 100 / 70 / 40 / 10.')} ${tr('Hold right click or Shift to focus.')}</p>`,arena(player),'theme'+player)
}
function board(){
 current=board
 show('<h2>'+tr('Leaderboard')+'</h2><div class="heart"><b>N.T</b>'+names.map((name,index)=>'<strong>'+playerName(index)+' · '+num(stats(state,index)[0])+'</strong>').join('')+'</div><div class="pair">'+[0,1].sort((first,second)=>stats(state,second)[0]-stats(state,first)[0]).map(index=>`<article>${avatar(index)}<h3>${playerName(index)}</h3>${stats(state,index).map((value,key)=>'<label>'+tr(['Total score','Best score','Total wins','Matches played','Last played','Win rate'][key])+'<b>'+(key===4?date(value):num(value))+'</b></label>').join('')}</article>`).join('')+'</div>')
}
function summary(match){
 return names.map((name,index)=>playerName(index)+': '+(match.turns[index]?num(match.turns[index].score):tr('Pending'))).join(' · ')+'<br>'+tr(match.status)+(match.winner!=null?' · '+tr('Winner')+': '+playerName(match.winner):'')+'<br>'+(match.reward?escapeText(requestText(match.reward.text))+' · '+tr(match.reward.status):'')
}
function history(){
 current=history
 show('<h2>'+tr('Match history')+'</h2>'+([...state.matches].reverse().map(match=>button('view'+match.id,number(match.id)+' · '+date(match.created)+'<br>'+summary(match),'row')).join('')||'<p>'+tr('Your first match will appear here.')+'</p>'))
}
function detail(id,wish=false){
 current=()=>detail(id,wish)
 selected=id
 const match=state.matches[id-1],reward=match.reward
 const title=!match.done?tr('Match in progress'):match.winner===null?tr("IT'S A DRAW! ❤️"):tr('Winner')+': '+playerName(match.winner)+(match.winner?' 🎀':' 👑')
 if(match.done)match.winner===null?melody(440,440,330):player!==null&&player!==match.winner?melody(523,440,330):melody(392,523,659,784)
 const choices=['A romantic date','A small surprise gift','Choosing a movie for movie night','A special dinner','A personal handwritten message','Custom request']
 let actions=''
 if(match.done&&match.winner!=null){
  if(!reward&&player===match.winner)actions=wish?`<select aria-label="${tr('Reward')}">${choices.map(choice=>'<option value="'+choice+'">'+tr(choice)+'</option>').join('')}</select><input maxlength="240" placeholder="${tr('Custom request')}" hidden>${button('ask',tr('Send request'),'primary')}`:button('wish',tr("Winner’s reward ❤️"),'primary')
  if(reward?.recipient===player)actions=reward.status==='PENDING'?button('ACCEPTED',tr('Accept'))+button('DECLINED',tr('Decline')):reward.status==='ACCEPTED'?button('COMPLETED',tr('Mark completed')):''
 }
 show(`<small>${number(id)} · ${date(match.created)}</small><h2>${wish?tr("Winner’s reward ❤️"):title}</h2>${avatar(0)} ${avatar(1)}<p>${summary(match)}</p>${actions}${button('home',match.done?tr('Next match'):tr('Back'))}`,wish?'reward-screen-bg.jpg':'victory-screen.jpg',match.done?'victory':'')
 if(get('main select'))get('main select').onchange=()=>{get('input').hidden=get('main select').selectedIndex!==5;melody(660,880)}
}
function settings(){
 current=settings
 show('<h2>'+tr('Settings')+'</h2>'+['music','sound','ambient'].map((key,index)=>`<label>${tr(['Music','Shooting & effects','Ambience'][index])}<input id="${key}" type="range" value="${prefs[key]}"></label>`).join('')+
 ['effects','shake','feedback'].map((key,index)=>`<label>${tr(['Visual effects','Camera shake','Hit feedback'][index])}<input type="checkbox" id="${key}" ${prefs[key]?'checked':''}></label>`).join('')+
 ['size','glow'].map((key,index)=>`<label>${tr(index?'Glow':'Reticle size')}<input type="range" id="${key}" min="${index?0:50}" max="150" value="${prefs[key]}"></label>`).join('')+
 `<label>${tr('quality')}<select id="quality">${['High','Medium','Low'].map(value=>'<option value="'+value+'" '+(prefs.quality===value?'selected':'')+'>'+tr(value)+'</option>').join('')}</select></label>
 <p>N.T Shooting Race · ${tr('Made for Tarokh & Nooshin. ❤️')}</p><p>${tr('Click or lift your finger to score. Allow 0.4s between shots. Leaving does not pause the 30-second turn.')}</p>`+button('save',tr('Save'),'primary'))
}
async function select(index,pin){
 await api('select',{player:index,pin})
 state=await update()
 Object.assign(prefs,defaults,state.settings[player])
 home()
}
const defaults={...prefs}
async function run(key){
 if(busy)return
 busy=true;get('output').textContent=''
 try{
  if(key==='exit'){await api('logout');return login()}
  if(key==='login'){
   await api('login',{password:get('input').value})
   melody(392,523,659)
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)await Promise.race([main.animate([{opacity:1},{opacity:0,scale:'1.1'}],400).finished,new Promise(resolve=>setTimeout(resolve,450))])
   key='choose'
  }
  if(key.startsWith('pick')){
   selected=Number(key.at(-1))
   if(cloud){current=()=>show('<h2>'+playerName(selected)+'</h2><input type="password" placeholder="'+tr('Personal code')+'">'+button('verify',tr('Enter')));return current()}
   return await select(selected)
  }
  if(key==='verify')return await select(selected,get('input').value)
  if(key==='settings')return settings()
  if(key==='save'){
   const value={...prefs}
   for(const field of main.querySelectorAll('input,select'))value[field.id]=field.type==='range'?Number(field.value):field.type==='checkbox'?field.checked:field.value
   state=await update('settings',{value});Object.assign(prefs,value);return home()
  }
  if(key==='start'){
   const id=latest()?.id??0
   background('loading-screen.jpg');main.innerHTML='<h2>'+tr('Preparing arena…')+'</h2>'
   await preload()
   state=latest()?.turns[player]&&!latest().done?await update():await update('start',{id})
   if(!latest().turns[player]||latest().turns[player].end)return home()
   nav.innerHTML='';footer.innerHTML=''
   background(arena(player),'playing theme'+player)
   return play(latest(),id=>run('view'+id))
  }
  if(key==='wish')return detail(selected,true)
  if(['ask','ACCEPTED','DECLINED','COMPLETED'].includes(key)){
   const value=key!=='ask'?key:get('input').hidden?get('main select').value:get('input').value
   if(!value.trim())throw Error('Enter your request.')
   state=await update(key==='ask'?'ask':'respond',{id:selected,value})
   return detail(selected)
  }
  state=await update()
  if(key.startsWith('view'))return detail(Number(key.slice(4)))
  ;({home,choose,history,board})[key]()
 }catch(error){
  if(key==='start'||document.body.classList.contains('playing'))show(button('home',tr('Return to arena')))
  get('output').textContent=tr(error.message)
  clearTimeout(notice);notice=setTimeout(()=>get('output').textContent='',5000)
 }finally{busy=false}
}
document.onchange=event=>{
 if(!event.target.matches('.language'))return
 const fields=[...main.querySelectorAll('input,select')].map(field=>[field.value,field.checked,field.hidden])
 language(event.target.value)
 get('output').textContent=''
 current()
 main.querySelectorAll('input,select').forEach((field,index)=>{
  if(fields[index])[field.value,field.checked,field.hidden]=fields[index]
 })
}
document.onclick=event=>{const key=event.target.closest('button')?.dataset.key;if(key)run(key)}
document.addEventListener('error',event=>{if(event.target.tagName==='IMG')event.target.hidden=true},true)
login()
