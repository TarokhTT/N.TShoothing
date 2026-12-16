export function impact(ctx,player,age,score,left,top,quality){
 const count=(score===100?34:score?19:7)*(quality==='High'?1:.5)
 const colors=player?['#fff','#ffa3dd','#aadfff','#cc9dff']:['#ffce68','#ff7035','#fff3bb','#ffae48']
 ctx.save()
 ctx.translate(left,top)
 ctx.globalCompositeOperation='lighter'
 const spread=1-(1-age)**3
 ctx.globalAlpha=(1-age)**2
 const halo=ctx.createRadialGradient(0,0,0,0,0,60)
 halo.addColorStop(0,colors[0]);halo.addColorStop(1,'transparent')
 ctx.fillStyle=halo;ctx.fillRect(-60,-60,120,120)
 ctx.lineWidth=1.8
 for(let index=0;index<count;index++){
  const angle=index*2.39996
  const distance=spread*(30+(index*41)%62)
  const horizontal=Math.cos(angle)*distance,vertical=Math.sin(angle)*distance+age*age*34
  ctx.globalAlpha=(1-age)*(.6+.4*Math.cos(age*9+index))
  ctx.fillStyle=ctx.strokeStyle=colors[index%4]
  if(score===100&&index%4===0){
   ctx.font='16px Georgia';ctx.fillText('♥',horizontal,vertical)
  }else if(player){
   ctx.fillRect(horizontal-4,vertical-1,8,2);ctx.fillRect(horizontal-1,vertical-4,2,8)
  }else{
   ctx.beginPath();ctx.moveTo(horizontal,vertical)
   ctx.lineTo(horizontal+Math.cos(angle)*11*(1-age),vertical+Math.sin(angle)*11*(1-age));ctx.stroke()
  }
 }
 ctx.restore()
}
export function atmosphere(ctx,player,time){
 ctx.save();ctx.globalCompositeOperation='lighter'
 for(let index=0;index<42;index++){
  const depth=(index%7+1)/7,phase=index*8.43+time*.001
  const left=500+Math.sin(index*12.98)*490+Math.sin(phase)*16
  const top=560-((time*.034*depth+index*79)%580)
  ctx.globalAlpha=(.24+.14*Math.sin(phase*2))*depth
  ctx.fillStyle=player?'#ffaddd':'#ffb348'
  if(player&&index%3===0){
   ctx.font=(10+depth*12)+'px Georgia';ctx.fillText('♥',left,top)
  }else{
   ctx.beginPath();ctx.ellipse(left,top,depth*2,depth*(player?2:5),.4,0,Math.PI*2);ctx.fill()
  }
 }
 ctx.restore()
}
