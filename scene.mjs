export function scenery(ctx,player,time,aim,prefs){
 if(prefs.quality==='Low')return
 const high=prefs.quality==='High',motion=prefs.effects&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const camera=motion?(aim[0]-500)*.00017+Math.sin(time*.0007)*.025:0
 const project=([side,height,depth])=>[500+(side-camera)*500/depth,254+(height-1.8)*500/depth]
 const metal=player?'#ffbbef':'#f4bf6b',dark=player?'#321e42':'#1c1214'
 function face(vertices,color){
  ctx.beginPath()
  for(const vertex of vertices)ctx.lineTo(...project(vertex))
  ctx.closePath();ctx.fillStyle=color;ctx.fill()
 }
 function pillar(side,depth,width,top,bottom){
  const left=side-width,right=side+width,back=depth+width*2
  const near=project([left,0,depth])[0],far=project([right,0,depth])[0]
  const paint=ctx.createLinearGradient(near,0,far,0)
  paint.addColorStop(0,dark);paint.addColorStop(.15,metal);paint.addColorStop(.22,dark)
  paint.addColorStop(.68,player?'#a56897':'#67432b');paint.addColorStop(.92,dark);paint.addColorStop(1,metal)
  const edge=side>0?left:right
  face([[edge,top,depth],[edge,top,back],[edge,bottom,back],[edge,bottom,depth]],dark)
  face([[left,top,depth],[right,top,depth],[right,bottom,depth],[left,bottom,depth]],paint)
 }
 function lamp(side,height,depth,index){
  const [horizontal,vertical]=project([side,height,depth])
  const scale=500/depth
  ctx.save();ctx.translate(horizontal,vertical);ctx.scale(scale,scale)
  const glow=ctx.createRadialGradient(0,0,0,0,0,.82)
  glow.addColorStop(0,player?'#ffbafaaf':'#ffb743bc');glow.addColorStop(1,'transparent')
  ctx.fillStyle=glow;ctx.fillRect(-.82,-.82,1.64,1.64)
  ctx.fillStyle=metal;ctx.shadowColor=metal;ctx.shadowBlur=10
  ctx.font='.28px serif';ctx.textAlign='center'
  if(player){ctx.scale(.01,.01);ctx.font='28px Georgia';ctx.fillText('♥',0,8);ctx.font='19px Georgia';ctx.fillText('⋈',0,-13)}
  else for(let wick=-1;wick<=1;wick++){
   ctx.fillRect(wick*.135-.013,-.04,.026,.18)
   ctx.beginPath();ctx.ellipse(wick*.135,-.08,.028,.068+(motion?.019*Math.sin(index+wick+time*.017):0),0,0,Math.PI*2);ctx.fill()
  }
  ctx.restore()
 }
 ctx.save()
 const floor=ctx.createLinearGradient(0,310,0,560)
 floor.addColorStop(0,'transparent');floor.addColorStop(1,player?'#241235bb':'#190f0bc9')
 ctx.fillStyle=floor;ctx.fillRect(0,310,1000,250)
 for(let line=-3;line<=3;line++){
  const side=line*1.4+.7
  face([[side,4,3],[side+.02,4,3],[side+.02,4,17],[side,4,17]],metal+'77')
 }
 for(let depth=15;depth>=4;depth-=1.25){
  face([[-6,4,depth],[6,4,depth],[6,4,depth+.04],[-6,4,depth+.04]],metal+'44')
 }
 for(const depth of [12,8.4,6]){
  for(const sign of [-1,1]){
   const side=sign*5.35
   face([[side-.4,4,depth],[side+.4,4,depth],[side*.6,4,depth-1.3],[side*.48,4,depth-1.3]],'#10081866')
   pillar(side,depth,.19,-5.2,4)
   for(const level of [-1.6,2.6,3.45,3.8])pillar(side,depth-.085,.28,level,level+.16)
   lamp(side-sign*.35,-.34,depth-.28,depth)
   if(high){
    ctx.save();ctx.globalAlpha=.23
    lamp(side-sign*.35,8.34,depth-.28,depth);ctx.restore()
   }
  }
 }
 for(const depth of [15,10,7]){
  pillar(0,depth,.016,-6,-1.1)
  lamp(0,-1.06,depth,depth)
 }
 if(high&&motion){
  ctx.fillStyle=metal
  for(let index=0;index<68;index++){
   const depth=4+index%11
   const [horizontal,vertical]=project([Math.sin(index*32)*6,4-((time*.00025+index*1.39)%7),depth])
   ctx.globalAlpha=.4+.3*Math.cos(index+time*.003)
   ctx.fillRect(horizontal,vertical,12/depth,12/depth)
  }
 }
 ctx.restore()
}
export function sight(ctx,aim,player,prefs,time,confirmed,focus){
 const [horizontal,vertical]=aim
 ctx.save();ctx.translate(horizontal,vertical)
 if(focus){
  const vignette=ctx.createRadialGradient(0,0,110,0,0,230)
  vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#070310dd')
  ctx.globalAlpha=focus;ctx.fillStyle=vignette;ctx.fillRect(-1000,-560,2000,1120);ctx.globalAlpha=1
 }
 const hue=player?'#ffb8ef':'#ffcb62'
 ctx.scale(prefs.size/100,prefs.size/100)
 ctx.shadowBlur=prefs.glow*.08;ctx.shadowColor=hue
 for(const outline of [true,false]){
  ctx.lineWidth=outline?4:1.5
  ctx.strokeStyle=outline?'#140916':confirmed?'#fff':hue
  for(let part=0;part<4;part++){
   ctx.rotate(Math.PI/2)
   ctx.beginPath();ctx.arc(0,0,22+focus*6,.18,1.39);ctx.stroke()
   ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(33,0);ctx.stroke()
   ctx.beginPath();ctx.moveTo(30,-4);ctx.lineTo(26,0);ctx.lineTo(30,4);ctx.stroke()
   if(confirmed){ctx.beginPath();ctx.moveTo(7,7);ctx.lineTo(14,14);ctx.stroke()}
  }
 }
 ctx.rotate(prefs.effects?time*.001:0)
 ctx.fillStyle=player?'#a9ebff':'#ff6446'
 for(let tick=0;tick<12;tick++){ctx.rotate(Math.PI/6);ctx.fillRect(36,-.8,2,1.6)}
 ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill();ctx.strokeStyle='white';ctx.stroke()
 ctx.restore()
}
