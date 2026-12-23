const INTRO=11.8
let pendingEnd=false
const landing=4.35, launch=1.55
const video=$('input'),point=new T.Vector3()
let mode='intro',auto=true,index=0,handSession=null
let t=0,since=0,prevTime=performance.now(),idle=prevTime,turn=0,spread=0,focus=0,drag=null,twist=0,vel=0,tilt=0,aim=0,birth=0
let cards=Array.from({length:24},(_,i)=>{
 let el=document.createElement('div');el.className='card'
 el.innerHTML='<img draggable="false" src="'+window.photoURLs[i]+'"><div>Our Christmas<small>✧　'+String(i+1).padStart(2,'0')+' / 24</small></div>'
 $('photos').append(el);return {el,i,f:0,a:i*2.39996,h:.14+i*.035}
})
function tip(){
 $('tip').textContent=handSession?'':({tree:'点击展开  ·  拖动旋转',cloud:'拖动旋转  ·  点击照片放大',photo:'左右切换  ·  点击照片放回'})[mode]||''
 if(handSession?.ready)handHint()
}
function ui(){
 document.body.className=mode
 $('auto').textContent=auto?'Ⅱ　暂停轮播':'▷　自动播放'
 $('main').textContent=({intro:'跳过开场',tree:'✧　展开星河',cloud:'聚成圣诞树',photo:'放回星河',end:'再看一次',bloom:'再看一次'})[mode]
 $('lake').hidden=!['end','bloom'].includes(mode)
 tip()
}
function burst(){
 $('flash').animate([{opacity:0},{opacity:.58,offset:.26},{opacity:0}],850)
}
function show(state){
 if(state==='gallery')state='cloud'
 pendingEnd=false
 // First bring a selected photograph back to its branch.
 if(state==='end'){
  if(handSession)stopHands()
  if(mode==='end'||mode==='bloom')return
  if(mode==='intro'){pendingEnd=true;return}
  if(spread>.001||focus>.001||mode==='photo'||mode==='cloud'){
   pendingEnd=true;state='tree'
  }
 }
 if(state!=='intro')birth=INTRO
 if(state==='intro'){
 birth=turn=twist=tilt=aim=vel=0;finished=false
 spread=focus=0;index=0;cards.forEach(c=>{c.f=0;c.visibility=1})
 }
 if(state==='cloud'&&mode==='tree')burst()
 if(state==='end')$('lake').style.opacity=0
 if(state==='tree'&&mode!=='tree'&&mode!=='intro')uniforms.direction.value=-1
 if(state==='cloud')uniforms.direction.value=1
 mode=state;since=t;hover=null;ui()
}
function manual(){auto=false;pendingEnd=false;idle=performance.now();ui()}
function move(n){index=(index+n+24)%24;show('photo')}
function back(){show(mode==='photo'?'cloud':'tree')}
function main(){if(mode==='intro')show('tree');else if(mode==='tree')show('cloud');else if(['end','bloom'].includes(mode)){auto=true;show('intro')}else back()}
$('main').onclick=()=>{if(mode!=='intro')manual();main()}
$('prev').onclick=()=>{manual();move(-1)};$('next').onclick=()=>{manual();move(mode==='cloud'?0:1)}
$('replay').onclick=()=>{if(handSession)stopHands();auto=true;show('intro')}
$('end').onclick=()=>{manual();show('end')}
function landscape(active){
 stage.landscape=active
 idle=performance.now()
 drag=null
 const button=$('full')
 button.textContent=button.title=active?'退出横屏':'横屏观看'
 button.setAttribute('aria-pressed',String(active))
 resize()
}
function releaseOrientation(){
 try{screen.orientation?.unlock?.()}catch{}
}
$('full').onclick=async()=>{
 if(stage.landscape){
  landscape(false)
  releaseOrientation()
  if(document.fullscreenElement)try{await document.exitFullscreen()}catch{}
  return
 }
 landscape(true)
 try{await document.documentElement.requestFullscreen?.()}catch{}
 if(!stage.landscape)return
 try{await screen.orientation?.lock?.('landscape')}catch{}
 if(!stage.landscape)releaseOrientation()
 resize()
}
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&stage.landscape){
  landscape(false)
  releaseOrientation()
 }
})
addEventListener('resize',()=>{drag=null})
$('auto').onclick=()=>{if(handSession)stopHands();auto=!auto;if(mode!=='end'&&mode!=='bloom')since=t;if(auto&&mode==='bloom')show('intro');else ui()}


onkeydown=e=>{
 if(e.target.tagName==='BUTTON'&&e.key==='Enter')return
 idle=performance.now()
 if(e.key==='Escape'&&stage.landscape){$('full').click();return}
 if(['Escape','ArrowLeft','ArrowRight',' '].includes(e.key)){
 e.preventDefault();manual()
 if(e.key===' ')main();else if(e.key==='Escape')back();else move(e.key==='ArrowLeft'?-1:1)
 }
}
onpointerdown=e=>{
 idle=performance.now()
 if(document.body.classList.contains('quiet')){document.body.classList.remove('quiet');drag=null;return}if(e.target.closest('button'))return
 drag={x:e.clientX,y:e.clientY,total:0,el:e.target.closest('.card')}
}
onpointermove=e=>{
 idle=performance.now()
 if(!drag)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.total+=abs(dx)+abs(dy);drag.x=e.clientX;drag.y=e.clientY
 if(stage.rotated)[dx,dy]=[dy,-dx]
 if(drag.total>5&&['tree','cloud'].includes(mode)){
 if(auto)manual()
 vel=dx*.005;twist+=vel;aim=max(-.4,min(.4,aim+dy*.002))
 }
}
onpointercancel=()=>drag=null
onpointerup=e=>{
 if(!drag)return
 let {total,el}=drag;drag=null
 if(total>6)return
 if(mode==='intro'){show('tree');return}
 manual()
 if(mode==='photo')back()
 else if(el&&mode==='cloud'){index=cards.findIndex(c=>c.el===el);show('photo')}
 else main()
}
function drawCards(dt){
 let w=stage.width,h=stage.height,boxes=[]
 for(let card of cards){
 let {i,a,h:q,el}=card
 let chosen=mode==='photo'&&i===index
 card.f=clamp(card.f+dt*(chosen?1.24:-1.68))
 let f=smooth(card.f),s=smooth(spread*1.18-.18*(i%5)/4)
 let emerge=smooth((birth-8.42-(1-q)*1.52)/1.45)
 if(mode==='end')emerge*=1-smooth((t-since-.27-.65*q)/.85)
 let ang=a+turn+twist+.98*sin(s*PI)-1.3*(1-emerge)
 let rad=mix(q*2.17+.16,2.14+1.65*(.5+.5*cos(i*7.13)),s)
 let y=mix(2.53-4.78*q,1.99*sin(i*4.52)+.21*cos(t*.76+i),s)
 y-=.48*(1-emerge)
 point.set(rad*sin(ang)*mix(1,min(1,.7+camera.aspect*.3),s),y*mix(1,max(1,min(2,.94/camera.aspect)),s),rad*cos(ang)).project(camera)
 let z=rad*cos(ang),front=clamp((z+3.6)/7.2)
 let x=(.5+.5*point.x)*w,yy=(.5-.5*point.y)*h
 let size=mix(.055*h*(.64+q*.53),min(h,w*1.29)*(.064+.18*front**2),s)
 let opacity=mix(.02+.86*smooth((cos(ang)-.06)*1.6),.24+.76*front,s)
 if(s>.75&&f===0)boxes.push({x,y:yy,size,card,z})
 x=mix(x,w*.5+sin(t*.73)*w*.006,f);yy=mix(yy,h*.488+cos(t*.81)*h*.005,f)
 size=mix(size,min(w*.85,h*.99),f)*(1+.12*sin(f*PI))
 size*=.12+.88*emerge
 let rot=sin(i*37+t*.43)*12*(1-f)+sin(t*.66)*1.45*f
 let ry=18*sin(ang)*(1-f)+sin(f*PI)*35
 let style=el.style
 let base=f>0?640:160
 el.classList.toggle('large',base===640)
 style.transform='translate3d('+(x-base/2)+'px,'+(yy-base*.3484375)+'px,0) perspective(1000px) rotateZ('+rot+'deg) rotateY('+ry+'deg) scale('+size/base+')'
 style.opacity=emerge*mix(opacity*(1-.85*focus)*(card.visibility??1),1,f)
 card.visibility=mix(card.visibility??1,1,min(1,dt*6))
 style.zIndex=String(Math.round(front*90+f*300))
 style.pointerEvents=mode==='cloud'||chosen?'auto':'none'
 }
 boxes.sort((a,b)=>b.z-a.z)
 for(let i=0;i<boxes.length;i++){
 let b=boxes[i]
 if(boxes.slice(0,i).some(o=>abs(o.x-b.x)<.5*(o.size+b.size)&&abs(o.y-b.y)<.345*(o.size+b.size))){
 b.card.visibility*=exp(-dt*17);b.card.el.style.pointerEvents='none'
 }
 }
}
function animate(now){
 requestAnimationFrame(animate)
 let dt=min(.1,(now-prevTime)/1000);prevTime=now;t+=dt
 let age=t-since
 document.body.classList.toggle('quiet',now-idle>3200&&auto&&!handSession)
 $('letter').style.opacity=(pendingEnd||finished)?'0':''
 if(mode==='intro')birth=min(INTRO,birth+dt*(pendingEnd?2.3:1))
 if(mode==='intro'&&birth>=INTRO)show(pendingEnd?'end':'tree')
 else if(mode==='tree'&&pendingEnd&&spread===0&&focus===0&&age>2.08)show('end')
 else if(mode==='end'&&age>landing+4.85){mode='bloom';ui()}
 else if(auto&&mode==='tree'&&age>4.5)show('cloud')
 else if(auto&&mode==='cloud'&&age>2.5)show('photo')
 else if(auto&&mode==='photo'&&age>4.4){
 if(index===23){index=0;show('tree');finished=true}
 else {index++;show('cloud');since=t-1.12}
 }
 if(finished&&mode==='tree'&&t-since>2.5&&auto){finished=false;show('end')}
 if(mode!=='tree')finished=false
 
 
 let end=!$('lake').hidden
 let exitTime=end?t-since:0
 const framed=smooth(exitTime/launch)
 uniforms.depart.value=exitTime
 $('photos').style.visibility=exitTime>2?'hidden':'visible'
 $('space').style.visibility=exitTime>landing+.52?'hidden':'visible'
 if(end){
  $('lake').style.opacity=smooth(exitTime/2.45)
  drawLake(exitTime-landing+1.85)
  if(exitTime>landing+.52)return
 }
 let open=mode==='cloud'||mode==='photo'
 spread=clamp(spread+dt*(open?.69:-.6))
 focus=clamp(focus+dt*(mode==='photo'?1.6:-1.9))
 if(!drag){twist+=vel;vel*=exp(-dt*5);aim*=exp(-dt*.95)}
 tilt+=(aim-tilt)*min(1,dt*6)
 turn+=dt*mix(.224,.14,spread)*(1-.6*focus)
 scene.rotation.y=turn+twist
 let z=mix(8.34,8.6,smooth(spread))+.21*sin(.58*t)-.8*smooth(focus)-.96*sin(PI*spread)
 // Continuous camera track. All offsets and their velocities return to zero before interaction.
 const B=(start,duration)=>smooth((birth-start)/duration)
 const burstIn=B(1.25,.86),bank=B(2.75,2.4)-B(5.18,2.14)
 const rise=B(5.85,2.95),pull=B(8.75,3.05),over=B(3.08,2.08)-B(5.16,1.8)
 const lift=B(5.2,1.7)-B(6.9,1.6),chase=B(6.55,2.25)-pull
 const roll=-.91*bank+.14*lift
 let look=-.86*lift+2.06*chase
 let eye=mix(.18,-.25+.32*sin(.36*t)+tilt*z,pull)+3.26*over+1.22*lift+1.33*chase
 z=mix(8.3-1.65*burstIn+1.22*bank-3.8*rise,z,pull)
 camera.up.set(sin(roll),cos(roll),0)
 uniforms.birth.value=birth
 let sky=$('sky')
 sky.style.opacity=.06+.94*B(.48,2.54)
 sky.style.transform='scale('+(1+bank*.94+.16*chase+.07*(1-pull))+') rotate('+roll*.49+'rad)'
 z*=max(1,.87/camera.aspect)
 // Align the projected 4.92-unit tree with the lake's waterline and scale.
 if(end){
  let scale=min(.652,.73*camera.aspect)
  z=mix(z,4.92*camera.projectionMatrix.elements[5]/(2*scale),framed)
  let target=.258*4.92/scale-2.34
  eye=mix(eye,target,framed);look=mix(look,target,framed)
 }
 camera.position.set(0,eye,z);camera.lookAt(0,look,0);camera.updateMatrixWorld()
 uniforms.time.value=t;uniforms.spread.value=spread;uniforms.fade.value=smooth(focus);uniforms.pulse.value=sin(PI*spread)**4
 render.render(scene,camera)
 if(exitTime<=2)drawCards(dt)
}
let finished=false
drawLake(1.85-landing)
show('intro');requestAnimationFrame(animate)

// Camera input stays on the device. Each session owns its tracks and detector.
let hintTimer
function handMessage(text){
 clearTimeout(hintTimer)
 $('handStatus').hidden=!text
 if($('handStatus').textContent!==text)$('handStatus').textContent=text
}
function handHint(){
 if(!handSession?.ready)return
 handMessage(!handSession.tracked?'请把手掌放在前置摄像头前':({
  tree:'张开手掌，展开星河',cloud:'挥手旋转 · 捏合看照片 · 握拳收起',
  photo:'张掌放回 · 握拳收起',intro:'张开手掌，展开星河'
 })[mode]||'')
}
function clearHand(s){
 s.pick?.classList.remove('pick')
 s.pick=null
 s.pose=s.last=''
 s.palm=s.x=s.y=null
 s.tracked=false
 $('cursor').hidden=true
 handHint()
}
function stopHands(message=''){
 const s=handSession
 handSession=null
 if(s){
  cancelAnimationFrame(s.raf)
  clearTimeout(s.timeout)
  s.worker?.terminate()
  s.stream?.getTracks().forEach(track=>track.stop())
  video.srcObject=null
  try{s.model?.close()}catch{}
  clearHand(s)
 }
 $('cam').textContent='开启手势'
 $('cam').setAttribute('aria-pressed','false')
 idle=performance.now()
 tip()
 handMessage(message)
 if(message)hintTimer=setTimeout(()=>handMessage(''),6200)
}
function readHand(s,h,now){
 const w=stage.width,ht=stage.height
 if(!h){
  if(s.tracked&&now-s.seen>260)clearHand(s)
  return
 }
 s.seen=now
 if(!s.tracked){s.tracked=true;handHint()}
 const dist=(i,j)=>Math.hypot((h[i].x-h[j].x)*s.aspect,h[i].y-h[j].y)
 const unit=dist(0,9)
 if(unit<.03)return
 const fingers=[8,12,16,20].filter(i=>dist(i,0)>dist(i-2,0)*1.16).length
 const pinch=dist(4,8)<unit*(s.pose==='pinch'?.44:.32)
 const pose=!fingers?'fist':pinch?'pinch':fingers===4?'open':'point'
 const x=clamp((.85-h[8].x)/.70)*w,y=clamp((h[8].y-.1)/.72)*ht
 s.x=s.x==null?x:mix(s.x,x,.58)
 s.y=s.y==null?y:mix(s.y,y,.58)
 const cursor=$('cursor')
 cursor.hidden=false
 cursor.style.left=s.x+'px'
 cursor.style.top=s.y+'px'
 cursor.classList.toggle('closed',pose==='pinch'||pose==='fist')
 // Keep the selected card steady while the fingers move together.
 if(mode==='cloud'&&pose!=='fist'&&(pose!=='pinch'||!s.pick)){
  const cx=stage.rotated?ht-s.y:s.x,cy=stage.rotated?s.x:s.y
  let best=Infinity,choice=null
  for(const {el,i} of cards){
   if(el.style.pointerEvents==='none'||+el.style.opacity<.15)continue
   const b=el.getBoundingClientRect()
   const d=Math.hypot(b.x+b.width/2-cx,b.y+b.height/2-cy)
   if(d<best){best=d;choice={el,i}}
  }
  if(s.pick!==choice?.el){
   s.pick?.classList.remove('pick')
   s.pick=choice?.el
   s.pick?.classList.add('pick')
   s.card=choice?.i
  }
 }else if(mode!=='cloud'||pose==='fist'){
  s.pick?.classList.remove('pick');s.pick=null
 }
 const palm=1-h[9].x
 if(pose==='open'&&s.palm!=null&&mode==='cloud'&&!drag){
  const delta=palm-s.palm
  if(abs(delta)>.012&&abs(delta)<.30){
   twist+=delta*4.2
   vel=delta*.25
  }
 }
 s.palm=pose==='open'?palm:null
 if(s.pose!==pose){s.pose=pose;s.started=now;return}
 if(now-s.started<135||s.last===pose||drag||pendingEnd)return
 if(pose==='pinch'&&mode==='cloud'&&!s.pick)return
 s.last=pose
 if(pose==='open'&&['tree','intro','photo'].includes(mode))show('cloud')
 else if(pose==='fist'&&['intro','cloud','photo'].includes(mode))show('tree')
 else if(pose==='pinch'&&mode==='cloud'&&s.pick){
  index=s.card
  s.pick.classList.remove('pick');s.pick=null
  show('photo')
 }
}
function handFailure(s){
 if(handSession===s)stopHands('手势加载失败，请检查网络后重试。仍可触屏操作')
}
async function loadOnPage(s){
 if(handSession!==s||s.fallback)return
 s.fallback=true
 s.worker?.terminate()
 s.worker=null
 s.busy=false
 try{
  const engine=await import('./hand-engine.js?v=hands1')
  if(handSession!==s)return
  const model=await engine.createDetector()
  if(handSession!==s){model.close();return}
  s.model=model
  handsReady(s)
 }catch{handFailure(s)}
}
function handsReady(s){
 clearTimeout(s.timeout)
 $('cam').textContent='关闭手势'
 if(!s.ready){
  s.ready=true
  if(mode==='end'||mode==='bloom')show('tree')
  manual()
  s.raf=requestAnimationFrame(now=>scanHand(s,now))
 }
 handHint()
}
function layoutKey(){return [stage.rotated,stage.width,stage.height,video.videoWidth,video.videoHeight].join('/')}
function scanHand(s,now){
 if(handSession!==s)return
 s.raf=requestAnimationFrame(next=>scanHand(s,next))
 if(s.busy||(!s.worker&&!s.model)||video.readyState<2||now-s.time<(s.worker?76:116)||video.currentTime===s.videoTime)return
 s.time=now;s.videoTime=video.currentTime
 const layout=layoutKey()
 try{
  if(layout!==s.layout){
   clearHand(s)
   s.layout=layout
   const rotate=stage.rotated&&video.videoHeight>=video.videoWidth
   const w=video.videoWidth,h=video.videoHeight,scale=min(1,480/max(w,h))
   s.canvas.width=Math.round((rotate?h:w)*scale)
   s.canvas.height=Math.round((rotate?w:h)*scale)
   s.aspect=s.canvas.width/s.canvas.height
   if(rotate){s.ctx.translate(0,s.canvas.height);s.ctx.rotate(-PI/2)}
   s.ctx.scale(scale,scale)
  }
  s.ctx.drawImage(video,0,0)
  if(s.worker){
   s.busy=true
   createImageBitmap(s.canvas).then(frame=>{
    if(handSession!==s||!s.worker){frame.close();return}
    s.worker.postMessage({frame,time:now,layout},[frame])
   }).catch(()=>loadOnPage(s))
  }else readHand(s,s.model.detectForVideo(s.canvas,now).landmarks[0],now)
 }catch{handFailure(s)}
}
$('cam').onclick=async()=>{
 if(handSession){stopHands();return}
 if(!navigator.mediaDevices?.getUserMedia){
  stopHands('当前浏览器无法使用摄像头，请用系统浏览器打开完整链接')
  return
 }
 const s=handSession={time:0,canvas:document.createElement('canvas')}
 if(mode==='end'||mode==='bloom'||pendingEnd){manual();show('tree')}
 s.ctx=s.canvas.getContext('2d',{alpha:false})
 $('cam').textContent='取消'
 $('cam').setAttribute('aria-pressed','true')
 handMessage('请允许使用前置摄像头 · 画面仅在本机处理')
 tip()
 try{
  const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'user'},width:{ideal:640},height:{ideal:480},frameRate:{ideal:24}},audio:false})
  if(handSession!==s){stream.getTracks().forEach(track=>track.stop());return}
  s.stream=stream
  stream.getVideoTracks()[0].onended=()=>{if(handSession===s)stopHands('摄像头已关闭')}
  video.srcObject=stream
  handMessage('正在加载手势识别 · 首次约 17 MB')
  s.timeout=setTimeout(()=>handFailure(s),90000)
  await video.play()
  if(handSession!==s)return
  if(!window.Worker||!window.OffscreenCanvas||!window.createImageBitmap)return loadOnPage(s)
  try{
   const worker=s.worker=new Worker('./hand-worker.js?v=hands1')
   worker.onerror=()=>loadOnPage(s)
   worker.onmessage=({data})=>{
    if(handSession!==s||s.worker!==worker)return
    if(data.failed)return loadOnPage(s)
    if(data.ready)return handsReady(s)
    s.busy=false
    if(data.layout===layoutKey())readHand(s,data.points,performance.now())
   }
   worker.postMessage({init:true})
  }catch{loadOnPage(s)}
 }catch(e){
  if(handSession!==s)return
  stopHands(e.name==='NotAllowedError'?'未获摄像头权限，可继续触屏或在系统浏览器中重试':'摄像头不可用，请检查占用或改用系统浏览器')
 }
}
addEventListener('pagehide',()=>stopHands())
document.addEventListener('visibilitychange',()=>{if(document.hidden&&handSession)stopHands()})






