let context
export const preferences={shake:true,feedback:true,size:100,glow:85,music:24,ambient:20,sound:65,effects:true,quality:'High',language:'English'}
export function tone(frequency,length=.15,type='sine',channel='sound',delay=0){
 if(!context||!preferences[channel])return
 const oscillator=context.createOscillator(),gain=context.createGain(),start=context.currentTime+delay
 oscillator.type=type
 oscillator.frequency.setValueAtTime(frequency,start)
 if(type==='sawtooth')oscillator.frequency.exponentialRampToValueAtTime(36,start+length)
 gain.gain.setValueAtTime(.0001,start)
 gain.gain.linearRampToValueAtTime(preferences[channel]*.0012,start+.012)
 gain.gain.exponentialRampToValueAtTime(.0001,start+length)
 oscillator.connect(gain)
 if(channel==='ambient'&&context.createStereoPanner){
  const pan=context.createStereoPanner()
  pan.pan.value=Math.sin(start*.45)*.65
  gain.connect(pan).connect(context.destination)
 }else gain.connect(context.destination)
 oscillator.start(start);oscillator.stop(start+length)
}
export function melody(...notes){notes.forEach((note,index)=>tone(note,.45,'sine','sound',index*.1))}
document.addEventListener('pointerdown',event=>{
 if(!window.AudioContext)return
 if(!context){
  context=new AudioContext()
  let beat=0
  setInterval(()=>{
   if(document.hidden)return
   tone([294,440,554,659,554,440,330,392][beat++%8],1.6,'sine','music')
   if(beat%4===1)tone(147,3,'triangle','ambient')
  },760)
 }
 context.resume()
 if(event.target.closest('button'))tone(510,.09)
})
