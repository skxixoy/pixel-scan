const button=document.getElementById('sound')
let ctx,bus,noise,lastTick=-Infinity,enabled=true
try{enabled=localStorage.getItem('pixel-sound')!=='off'}catch{}
function sync(){
 button.setAttribute('aria-pressed',String(enabled))
 button.title=enabled?'Выключить звук':'Включить звук'
 if(bus)bus.gain.setTargetAtTime(enabled?.23:0,ctx.currentTime,.004)
}
sync()
button.onclick=()=>{
 enabled=!enabled
 sync()
 try{localStorage.setItem('pixel-sound',enabled?'on':'off')}catch{}
 if(enabled)play('zone',true)
}
function init(){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio)return false
 if(!ctx){
  ctx=new Audio()
  bus=ctx.createGain()
  bus.gain.value=.23
  bus.connect(ctx.destination)
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate)
  const data=noise.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
 }
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 return true
}
export function play(name,v=0){
 if(!enabled)return
 try{
  if(!init()||name==='arm')return
  const now=ctx.currentTime
  function pulse(delay,len,start,end,level,type='sine'){
   const t=now+delay,env=ctx.createGain()
   let src
   if(type==='noise'){
    src=ctx.createBufferSource()
    src.buffer=noise
    const filter=ctx.createBiquadFilter()
    filter.type='bandpass'
    filter.frequency.setValueAtTime(start,t)
    filter.frequency.exponentialRampToValueAtTime(end,t+len)
    src.connect(filter).connect(env)
   }else{
    src=ctx.createOscillator()
    src.type=type
    src.frequency.setValueAtTime(start,t)
    src.frequency.exponentialRampToValueAtTime(end,t+len)
    src.connect(env)
   }
   env.gain.setValueAtTime(0,t)
   env.gain.linearRampToValueAtTime(level,t+.002)
   env.gain.exponentialRampToValueAtTime(.0001,t+len)
   env.connect(bus)
   src.start(t);src.stop(t+len+.002)
  }
  const click=(t,f)=>{pulse(t,.046,f,f*.35,.43,'triangle');pulse(t,.038,3200,850,.55,'noise')}
  switch(name){
   case 'zone': click(0,v?890:570);break
   case 'tick':
    if(now-lastTick<.065)return
    lastTick=now
    pulse(0,.022,680+v*750,380,.21,'triangle')
    pulse(0,.019,3100,1200,.26,'noise');break
   case 'color':{
    const f=392*2**([0,2,4,7,9,12,14,16,-5,19][v]/12)
    pulse(0,.115,f*1.04,f,.38)
    pulse(0,.052,f*2,f*2,.09);break
   }
   case 'shutter':
    click(0,510);pulse(.012,.14,4600,550,.85,'noise');click(.084,310);break
   case 'frame':click(0,420);click(.048,760);break
   case 'compare':
    for(let i=0;i<3;i++)pulse(i*.031,.042,1100+i*1200,470,.67,'noise')
    pulse(.015,.09,710,190,.18,'triangle');break
   case 'reset':pulse(0,.115,784,587,.34);pulse(.062,.13,392,294,.29);break
   case 'save':pulse(0,.14,440,880,.24);pulse(.09,.17,988,988,.34);break
  }
 }catch(error){console.warn('Звук недоступен',error)}
}
