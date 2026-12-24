const gate=document.getElementById('gate'),note=document.getElementById('note')
const startWide=navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches
const begin=document.getElementById('begin')
const panels=document.querySelectorAll('header,footer')
panels.forEach(panel=>panel.inert=true)
let invited=false,explicitFullscreen=false
const screenButton=document.getElementById('screenMode'),screenNotice=document.getElementById('screenNotice')
let wideOrientation=startWide,screenCheck,noticeTimeout
function isFullscreen(){
 return !!(document.fullscreenElement||document.webkitFullscreenElement||document.webkitIsFullScreen)
}
function updateScreen(){
 clearTimeout(screenCheck)
 const on=isFullscreen()
 screenButton.textContent=on?'退出全屏':'进入全屏'
 screenButton.setAttribute('aria-pressed',String(on))
 if(on){
  screenNotice.hidden=true
  if(wideOrientation){
   try{screen.orientation?.lock?.('landscape')?.catch(()=>{})}catch{}
  }
 }else{
  try{screen.orientation?.unlock?.()}catch{}
 }
}
function screenHelp(){
 clearTimeout(screenCheck)
 if(isFullscreen()||!explicitFullscreen)return
 screenNotice.textContent=/MicroMessenger/i.test(navigator.userAgent)
  ?'微信未进入全屏。点右上角「···」→「在浏览器中打开」，再点「进入全屏」'
  :'未能进入全屏，请重试或用手机浏览器打开完整链接'
 screenNotice.hidden=false
 clearTimeout(noticeTimeout)
 noticeTimeout=setTimeout(()=>screenNotice.hidden=true,7200)
}
function requestWide(explicit=true){
 if(isFullscreen())return
 explicitFullscreen=explicit
 screenNotice.hidden=true
 const el=document.documentElement
 clearTimeout(screenCheck)
 screenCheck=setTimeout(()=>isFullscreen()?updateScreen():screenHelp(),1800)
 try{
  const legacy=el.webkitRequestFullscreen||el.webkitRequestFullScreen
  if(!el.requestFullscreen&&!legacy)return screenHelp()
  const result=el.requestFullscreen?el.requestFullscreen({navigationUI:'hide'}):legacy.call(el)
  result?.catch(screenHelp)
 }catch{screenHelp()}
}
function leaveFullscreen(){
 if(!isFullscreen())return
 try{
  const exit=document.exitFullscreen||document.webkitExitFullscreen||document.webkitCancelFullScreen
  exit.call(document)?.catch(()=>{})
 }catch{}
}
for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,updateScreen)
for(const event of ['fullscreenerror','webkitfullscreenerror'])document.addEventListener(event,screenHelp)
screenButton.onclick=()=>isFullscreen()?leaveFullscreen():requestWide()
function acceptInvitation(){
 if(invited||begin.hidden)return
 invited=true
 begin.disabled=true
 window.winterSound.activate()
 requestWide(false)
 gate.classList.remove('waiting')
 gate.classList.add('leaving')
 playOpening()
 setTimeout(()=>{
  gate.remove()
  panels.forEach(panel=>panel.inert=false)
 },950)
}

// Attach the same decoded image objects to the animated cards.
const albumImages=Array.from({length:24},()=>{
 const img=new Image()
 img.draggable=false
 img.decoding='async'
 return img
})
async function decodePhotos(){
 const bytes=Uint8Array.from(atob(inviteCode.replace(/-/g,'+').replace(/_/g,'/')+'='),x=>x.charCodeAt(0))
 const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
 const file=await earlyAssets.photos
 delete earlyAssets.photos
 if(!file)throw Error('network')
 const packed=new Uint8Array(file)
 const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:packed.subarray(0,12)},key,packed.subarray(12))
 const lengths=new DataView(raw)
 let off=0
 const urls=albumImages.map(()=>{
  const size=lengths.getUint32(off);off+=4
  if(!size||off+size>raw.byteLength)throw Error('album')
  const blob=new Blob([new Uint8Array(raw,off,size)],{type:'image/webp'})
  off+=size
  return URL.createObjectURL(blob)
 })
 if(off!==raw.byteLength)throw Error('album')
 await Promise.all(albumImages.map(async(img,i)=>{
  if(img.decode){
   img.src=urls[i]
   await img.decode()
  }else{
   await new Promise((ok,fail)=>{
    img.onload=ok;img.onerror=fail;img.src=urls[i]
   })
  }
  if(!img.naturalWidth)throw Error('album')
 }))
}

async function prepareScene(){
 // Ordered classic scripts download in parallel while the media decodes.
 const urls=['../three.js?v=starlight4','../scene.js?v=starlight4','../lake.js?v=starlight4','app.js?v=ready3']
 await Promise.all(urls.map(url=>new Promise((ok,fail)=>{
  const s=document.createElement('script')
  s.async=false
  s.src=url
  s.onload=ok
  s.onerror=()=>fail(Error('network'))
  document.body.append(s)
 })))
 if(!document.getElementById('warning').hidden||typeof playOpening!=='function'||
    typeof drawLake!=='function'||document.querySelectorAll('#photos .card img').length!==24)throw Error('graphics')
 camera.position.set(0,0,8.3)
 camera.lookAt(0,0,0)
 if(render.compileAsync)await render.compileAsync(scene,camera)
 render.render(scene,camera)
 if(render.getContext().isContextLost())throw Error('graphics')
}

async function enter(){
 if(!validInvite){
  note.textContent='请扫描专属二维码，或打开包含 # 后内容的完整链接。'
  return
 }
 if(!window.crypto?.subtle){note.textContent='请用系统浏览器打开完整链接。';return}
 gate.setAttribute('aria-busy','true')
 let timeout
 try{
  if(!window.winterSound)throw Error('network')
  const pending=Promise.all([
   prepareScene(), decodePhotos(), window.winterSound.preload(earlyAssets),
   document.fonts?.load('1em script','Merry Christmas')
  ])
  await Promise.race([pending,new Promise((_,fail)=>{
   timeout=setTimeout(()=>fail(Error('timeout')),95000)
  })])
  note.hidden=true
  begin.hidden=false
  gate.classList.add('waiting')
  gate.addEventListener('click',acceptInvitation,{once:true})
 }catch(e){
  note.textContent=e.name==='OperationError'?'链接不完整，请重新扫描二维码。':
   e.message==='graphics'?'当前浏览器没有开启 WebGL 2，请用系统浏览器打开。':
   e.message==='audio'?'音乐未能解码，请重新加载或换用系统浏览器。':
   '加载失败，请检查网络或在系统浏览器中重试。'
  document.getElementById('retry').hidden=false
 }finally{
  clearTimeout(timeout)
  gate.removeAttribute('aria-busy')
 }
}
window.onhashchange=()=>location.reload()
// A static sky with a separate, lightweight layer of twinkling stars.
function drawInvitation(){
 const night=document.getElementById('night')
 const ctx=night.getContext('2d')
 if(!ctx)return
 const w=night.width=1800,h=night.height=960
 const rnd=Math.random,noise=()=>rnd()+rnd()+rnd()-1.5
 const palette=['#ffe6b9','#ffd1c3','#c2dbff','#c3aaff','#fff6de']
 const dot=(x,y,r,c,a)=>{
  ctx.fillStyle=c;ctx.globalAlpha=a;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
 }
 function halo(x,y,r,c,a){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,c);g.addColorStop(1,c+'00')
  ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)
 }
 ctx.globalCompositeOperation='lighter'
 for(let j=0;j<2200;j++){
  const x=rnd()*w,y=rnd()*h,r=.35+2.3*rnd()**7
  const color=palette[j%5],a=(.13+rnd()*.74)*(1-.74*Math.exp(-(((x-900)/480)**2+((y-470)/230)**2)))
  dot(x,y,r,color,a)
  if(r>1.65)halo(x,y,r*6,color,a*.42)
 }
 // A curved band of stardust dips below the lettering.
 const ridge=x=>816-365*((x-830)/910)**2+52*Math.cos(x/220)
 for(let j=0;j<15500;j++){
  const x=rnd()*w,y=ridge(x)+noise()*(j%3?62:230)
  const c=palette[j%5]
  if(j<310)halo(x,y,24+rnd()*130,j%3?'#88578f':'#ffc28d',rnd()*.052)
  else dot(x,y,rnd()**4*1.75+.3,c,rnd()*.64)
 }
 for(let j=0;j<3;j++){
  ctx.beginPath()
  for(let x=0;x<=w;x+=3)ctx.lineTo(x,ridge(x)+j*16*Math.cos(x/137)-9)
  ctx.lineWidth=j?.75:1.4;ctx.globalAlpha=j?.2:.45;ctx.strokeStyle='#ffddae';ctx.stroke()
 }
 for(const [x,y,len] of [[270,288,248],[1438,302,184],[1554,207,90]]){
  const g=ctx.createLinearGradient(x,y,x+len,y-len*.46)
  g.addColorStop(0,'#ffedce');g.addColorStop(1,'#ebcdff00')
  ctx.globalAlpha=.83;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,y-1.8);ctx.lineTo(x+len,y-len*.46);ctx.lineTo(x,y+1.8);ctx.fill()
  halo(x,y,24,'#ffdfba',.66);dot(x,y,3.1,'#fff5d8',1)
 }
 for(const [x,y,r] of [[.09,.44,6],[.192,.69,4],[.26,.23,4],[.35,.84,6],[.56,.1,4],[.68,.79,4],[.82,.38,5],[.926,.57,7],[.74,.17,3],[.145,.16,3],[.54,.88,4],[.88,.81,3]]){
  const star=document.createElement('i')
  star.className='glint'
  star.setAttribute('aria-hidden','true')
  star.style.cssText='left:'+x*100+'%;top:'+y*100+'%;font-size:'+r+'vmin;animation-delay:-'+rnd()*5+'s'
  star.textContent='✦';gate.append(star)
 }
}
enter()
drawInvitation()

