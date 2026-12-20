import {play} from './sound.js'
const $=id=>document.getElementById(id)
const zones=[...document.querySelectorAll('#zones input')]
const palette=['#228CFF','#9B51FF','#FF54B6','#FF3025','#FF8524','#FFE02A','#89E637','#19D8C6','#151515']
const names=['Синий','Фиолетовый','Розовый','Красный','Оранжевый','Жёлтый','Зелёный','Бирюзовый','Чёрный']
const canvas=$('photo'),ctx=canvas.getContext('2d'),status=$('status')
let overlay,source,mask,color=palette[0],original=false,models,frame,job=0
function surface(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})
}
const controls=[...document.querySelectorAll('.sliders input')]
function preview(){
 original=false;$('compare').setAttribute('aria-pressed','false')
 for(const el of [...controls,$('value')]){
  el.style.setProperty('--fill',100*(el.value-el.min)/(el.max-el.min)+'%')
  if(el.id!=='value')$(el.id+'Out').textContent=el.value+(['size','offset'].includes(el.id)?' px':'%')
 }
 cancelAnimationFrame(frame);frame=requestAnimationFrame(render)
}
function render(){
 if(!source)return
 const {width:w,height:h}=source
 ctx.putImageData(source,0,0)
 if(original||!mask||!+$('alpha').value)return
 const out=ctx.createImageData(w,h),p=out.data,d=source.data
 const rgb=color.slice(1).match(/../g).map(x=>parseInt(x,16))
 const a=$('alpha').value/100,s=+$('size').value
 const grain=$('grain').value/100,density=$('density').value/100
 const offset=Number($('offset').value)
 const active=zones.reduce((v,z,i)=>v|(z.checked?1<<i:0),0)
 // Classify each square once against the union of the selected regions.
 const mx=Int32Array.from({length:w},(_,x)=>Math.floor(x*mask.w/w))
 const my=Int32Array.from({length:h},(_,y)=>Math.floor(y*mask.h/h)*mask.w)
 function tiles(step,bits){
  if(!bits)return
  const dx=bits===2?Math.round(offset*.25):offset
  for(let y0=0;y0<h;y0+=step)for(let x0=0;x0<w;x0+=step){
   const endX=Math.min(w,x0+step),endY=Math.min(h,y0+step)
   const area=(endX-x0)*(endY-y0)
   let count=0,sum=0,blocked=false
   check:for(let y=y0;y<endY;y++){
    const row=my[y]
    for(let x=x0;x<endX;x++){
     const zone=mask.data[row+mx[x]]
     // A foreground tile may overhang the backdrop, never the face or skin.
     if(!(zone&bits)&&!(zone===8&&(bits&5))){
      blocked=true;break check
     }
     if(zone&bits)count++
     const t=(w*y+x)*4
     sum+=d[t]*.299+d[t+1]*.587+d[t+2]*.114
    }
   }
   if(blocked||!count)continue
   const seed=Math.sin(x0*12.9898+y0*78.233)*43758.5453
   const noise=seed-Math.floor(seed)
   if((noise*713.71)%1>=density||count<area*(.16+.52*noise))continue
   // The original light beneath a tile controls its negative, including interior highlights.
   const mean=sum/(area*255)
   const highlight=Math.max(0,Math.min(1,(mean-.52)/.31))
   const shade=highlight*highlight*(3-2*highlight)
   for(let y=y0;y<endY;y++){
    const row=my[y]
    for(let x=x0;x<endX;x++){
     const target=x+dx
     if(target<0||target>=w)continue
     const src=mask.data[row+mx[x]],dst=mask.data[row+mx[target]]
     if(!(src&bits)&&!(src===8&&(bits&5)))continue
     if(!(dst&bits)&&!(dst===8&&(bits&5)))continue
     const t=(w*y+x)*4,u=(w*y+target)*4
     const l=(d[t]*.299+d[t+1]*.587+d[t+2]*.114)/255
     const light=(1.44-1.1*Math.sqrt(l)+.045*noise)*(1-.82*shade)
     const glow=(14+Math.max(0,.33-l)*100)*(1-shade)
     let hash=Math.imul(u+17,0x45d9f3b)
     hash=Math.imul(hash^(hash>>>16),0x45d9f3b)
     const speckle=grain*(hash/2147483648)*110
     for(let b=0;b<3;b++)p[u+b]=rgb[b]*light+glow+speckle
     p[u+3]=255*a
    }
   }
  }
 }
 tiles(s,(active&13)|((active&5)===5?16:0))
 // Smaller squares keep narrow eye regions visible at large slider values.
 if(active&2)tiles(Math.min(s,Math.max(1,Math.round(Math.min(w,h)/90))),2)
 const layer=overlay;layer.putImageData(out,0,0);ctx.drawImage(layer.canvas,0,0)
}
function demo(){
 const m=surface(1000,1000),data=new Uint8Array(1000000)
 function fill(n,points){
  m.clearRect(0,0,1000,1000);m.beginPath()
  for(let i=0;i<points.length;i+=2)m.lineTo(points[i],points[i+1])
  m.closePath();m.fill()
  // Keep labels discrete. Blending numeric labels created false gaps along seams.
  const alpha=m.getImageData(0,0,1000,1000).data
  for(let i=0;i<data.length;i++)if(alpha[4*i+3]>=(n===0?1:128))data[i]=n
 }
 // Unpainted pixels stay protected. Only the two outside regions are background.
 fill(8,[0,0,356,0,279,66,200,209,119,330,0,540])
 fill(8,[790,0,1000,0,1000,696,899,352,862,120])
 fill(4,[0,755,342,666,500,745,720,665,1000,760,1000,1000,0,1000])
 fill(0,[390,481,741,478,685,797,562,1000,546,1000,410,732])
 fill(1,[0,540,119,330,200,209,279,66,356,0,790,0,862,120,899,352,1000,696,1000,1000,951,1000,840,773,737,717,679,800,724,543,803,482,831,361,774,290,748,153,682,61,608,31,502,45,406,112,357,201,356,307,314,437,342,560,413,539,450,747,381,695,289,702,224,778,0,814])
 fill(1,[391,0,709,0,770,165,674,63,666,164,607,38,626,181,553,58,509,183,515,47,434,177,451,72,360,207])
 fill(0,[346,230,369,141,437,68,561,39,689,68,774,162,799,322,777,419,690,540,626,579,489,575,408,512,357,412])
 fill(2,[391,222,462,198,533,205,526,243,430,258,397,249])
 fill(2,[620,205,669,186,732,193,749,224,678,239,623,232])
 return {w:1000,h:1000,data}
}
async function init(){
 const {FilesetResolver,ImageSegmenter,FaceLandmarker}=await import('./vision_bundle.mjs')
 const files=await FilesetResolver.forVisionTasks('./wasm')
 const seg=await ImageSegmenter.createFromOptions(files,{baseOptions:{modelAssetPath:'segment.tflite'},outputCategoryMask:true,outputConfidenceMasks:false})
 const face=await FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'face.task'},numFaces:5})
 return {seg,face}
}
async function detect(img){
 const {seg,face}=await (models??=init().catch(e=>{models=null;throw e}))
 const result=seg.segment(img),cat=result.categoryMask,w=cat.width,h=cat.height
 const classes=cat.getAsUint8Array()
 const labels=[8,1,0,0,4,0]
 const data=Uint8Array.from(classes,n=>labels[n]||0)
 // Bridge small accessory/unknown gaps between hair and fabric only when both are on.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=y*w+x
  if(classes[i]!==5)continue
  let near=0
  for(let yy=Math.max(0,y-3);yy<=Math.min(h-1,y+3);yy++)
   for(let xx=Math.max(0,x-3);xx<=Math.min(w-1,x+3);xx++)near|=labels[classes[yy*w+xx]]
  if((near&5)===5)data[i]=16
 }
 result.close()
 // Exclude the full face oval even where segmentation mislabels skin.
 const guard=surface(w,h)
 const oval=[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109]
 const eyes=surface(w,h)
 const faces=face.detect(img).faceLandmarks
 for(const f of faces){
  guard.beginPath()
  for(const id of oval)guard.lineTo(f[id].x*w,f[id].y*h)
  guard.closePath()
  guard.lineWidth=Math.max(2,Math.hypot((f[454].x-f[234].x)*w,(f[454].y-f[234].y)*h)*.06)
  guard.lineJoin='round';guard.fill();guard.stroke()
 }
 for(const f of faces)for(const [a,b] of [[33,133],[362,263]]){
  const dx=(f[b].x-f[a].x)*w,dy=(f[b].y-f[a].y)*h,r=Math.hypot(dx,dy)
  eyes.beginPath();eyes.ellipse((f[a].x+f[b].x)*w/2,(f[a].y+f[b].y)*h/2,r*.64,r*.26,Math.atan2(dy,dx),0,Math.PI*2);eyes.fill()
 }
 const p=eyes.getImageData(0,0,w,h).data
 const protectedFace=guard.getImageData(0,0,w,h).data
 for(let i=0;i<data.length;i++){
  if(protectedFace[i*4+3])data[i]=0
  if(p[i*4+3])data[i]=2
 }
 return {w,h,data,noEyes:!faces.length}
}
const presets={
 eyes:{bits:2,hex:'#0013FF',alpha:64,size:14},
 hair:{bits:1,hex:'#FF0200',alpha:38,size:23},
 wear:{bits:4,hex:'#98FF3D',alpha:97,size:15},
 city:{bits:10,hex:'#FF2BB3',alpha:97,size:15}
}
const prints=[...document.querySelectorAll('[data-photo]')]
for(const button of prints)button.onclick=()=>{
 play('frame')
 const key=button.dataset.photo
 $('editor').focus({preventScroll:true})
 $('editor').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
 load('experiments/'+key+'.webp',false,key)
}
async function load(url,isDemo=false,key=null){
 const id=++job
 status.textContent=isDemo?'Подготовка фото…':'Определяю зоны…'
 $('save').disabled=true
 try{
  const image=new Image();image.src=url;await image.decode()
  if(id!==job)return
  const scale=Math.min(1,2560/Math.max(image.width,image.height))
  const w=Math.max(1,Math.round(image.width*scale)),h=Math.max(1,Math.round(image.height*scale))
  const c=surface(w,h);c.drawImage(image,0,0,w,h)
  const small=surface(Math.max(1,Math.round(w*768/Math.max(w,h))),Math.max(1,Math.round(h*768/Math.max(w,h))))
  small.drawImage(c.canvas,0,0,small.canvas.width,small.canvas.height)
  const next=isDemo?demo():await detect(small.canvas)
  if(id!==job)return
  canvas.style.objectFit=isDemo?'cover':'contain';overlay=surface(w,h);mask=next;canvas.width=w;canvas.height=h;source=c.getImageData(0,0,w,h)
  $('credit').hidden=!(isDemo||key)
  for(const button of prints)button.setAttribute('aria-current',String(button.dataset.photo===key))
  if(key){
   const preset=presets[key]
   zones.forEach((zone,i)=>zone.checked=!!(preset.bits&(1<<i)))
   $('alpha').value=preset.alpha
   $('size').value=preset.size
   $('picker').hidden=true
   select(preset.hex)
  }else preview()
  status.textContent=next.noEyes?'Глаза не найдены':''
  if(next.noEyes)setTimeout(()=>{if(id===job)status.textContent=''},4000)
 }catch(e){if(id===job)status.textContent='Не удалось обработать фото. Попробуйте другой снимок в JPG или PNG.';console.error(e)}
 finally{if(url.startsWith('blob:'))URL.revokeObjectURL(url);if(id===job)$('save').disabled=!source}
}
$('upload').onclick=()=>{play('arm');$('file').click()}
$('file').onchange=e=>{const f=e.target.files[0];if(f){play('shutter');load(URL.createObjectURL(f))};e.target.value=''}
$('stage').ondragover=e=>e.preventDefault()
$('stage').ondrop=e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f){play('shutter');load(URL.createObjectURL(f))}}
$('compare').onclick=()=>{play('compare');original=!original;$('compare').setAttribute('aria-pressed',original);render()}
$('save').onclick=()=>{
 play('arm');const prev=original;original=false;render()
 canvas.toBlob(blob=>{
  if(!blob)return
  const link=document.createElement('a');link.download='pixel-scan.png';link.href=URL.createObjectURL(blob);link.click();play("save");setTimeout(()=>URL.revokeObjectURL(link.href),60000)
 })
 original=prev;if(prev)render()
}
for(const el of [...zones,...controls])el.oninput=()=>{if(el.type==='range')play('tick',(el.value-el.min)/(el.max-el.min));else play('zone',el.checked);preview()}
const wheel=$('wheel'),wc=wheel.getContext('2d')
let hue=0,sat=1
function hsv(h,s,v){
 return [5,3,1].map(n=>{const k=(n+h/60)%6;return Math.round(v*255*(1-s*Math.max(0,Math.min(k,4-k,1))))})
}
function drawWheel(){
 const p=wc.createImageData(260,260)
 for(let y=-130;y<130;y++)for(let x=-130;x<130;x++){
  const r=Math.hypot(x,y)/125
  if(r<=1)p.data.set([...hsv(180+Math.atan2(y,x)*180/Math.PI,r,$('value').value/100),255],4*((y+130)*260+x+130))
 }
 wc.putImageData(p,0,0)
 const rad=hue*Math.PI/180
 wc.beginPath();wc.arc(130-124*sat*Math.cos(rad),130-124*sat*Math.sin(rad),8,0,Math.PI*2)
 wc.lineWidth=5;wc.stroke();wc.lineWidth=3;wc.strokeStyle='white';wc.stroke();wc.strokeStyle='black'
}
function select(hex,sync=true){
 color=hex.toUpperCase();$('hex').textContent=$('code').value=color
 const index=palette.indexOf(color)
 ;[...$('colors').children].forEach((b,i)=>{const on=i===(index<0?palette.length:index);b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)})
 if(sync){
  const [r,g,b]=color.slice(1).match(/../g).map(x=>parseInt(x,16)),v=Math.max(r,g,b),delta=v-Math.min(r,g,b)
  sat=v?delta/v:0;hue=delta?(360+60*(v===r?(g-b)/delta:v===g?2+(b-r)/delta:4+(r-g)/delta))%360:0
  $('value').value=Math.round(v/2.55)
 }
 if(!$('picker').hidden)drawWheel()
 preview()
}
palette.forEach((c,i)=>{
 const b=document.createElement('button');b.style.background=c;b.setAttribute('aria-label',names[i]);b.onclick=()=>{play("color",i);select(c)};$('custom').before(b)
})
$('custom').onclick=$('hex').onclick=()=>{play('color',9);$('picker').hidden=!$('picker').hidden;drawWheel()}
function change(){play('tick',hue/360);select('#'+hsv(hue,sat,$('value').value/100).map(v=>v.toString(16).padStart(2,'0')).join(''),false)}
$('value').oninput=change
wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);wheel.onpointermove(e)}
wheel.onpointermove=e=>{
 if(!wheel.hasPointerCapture(e.pointerId))return
 const r=wheel.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2
 hue=180+Math.atan2(y,x)*180/Math.PI;sat=Math.min(1,Math.hypot(x,y)*260/r.width/125);change()
}
$('code').oninput=e=>{if(/^#?[a-f0-9]{6}$/i.test(e.target.value)){play('color',9);select('#'+e.target.value.slice(-6))}}
$('code').onblur=()=>$('code').value=color
$('reset').onclick=()=>{play('reset');for(const el of controls)el.value=el.defaultValue;zones.forEach((z,i)=>z.checked=i<2);$('alpha').value=78;$('size').value=24;$('picker').hidden=true;select(palette[0])}
select(color);load('portrait.jpg',true)
