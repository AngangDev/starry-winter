const INTRO=11.8
let pendingEnd=false
const landing=4.35, launch=1.55
const point=new T.Vector3()
let mode='intro',auto=true,index=0
let t=0,since=0,prevTime=performance.now(),idle=prevTime,turn=0,spread=0,focus=0,drag=null,twist=0,vel=0,tilt=0,aim=0,birth=0
let cards=Array.from({length:24},(_,i)=>{
 let el=document.createElement('div');el.className='card'
 el.innerHTML='<img draggable="false" src="'+window.photoURLs[i]+'"><div>Our Christmas<small>✧　'+String(i+1).padStart(2,'0')+' / 24</small></div>'
 $('photos').append(el);return {el,i,f:0,a:i*2.39996,h:.14+i*.035}
})
function tip(){
 $('tip').textContent=({tree:'点击展开  ·  拖动旋转',cloud:'拖动旋转  ·  点击照片放大',photo:'左右切换  ·  点击照片放回'})[mode]||''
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
 const leavingFinal=mode==='end'||mode==='bloom'
 mode=state;since=t;ui()
 if(state==='intro')window.winterSound?.start()
 else if(state==='end')window.winterSound?.finish()
 else if(leavingFinal)window.winterSound?.browse()
 if(state==='photo'&&!auto)window.winterSound?.glint()
}
function manual(){auto=false;pendingEnd=false;idle=performance.now();ui()}
function move(n){index=(index+n+24)%24;show('photo')}
function back(){show(mode==='photo'?'cloud':'tree')}
function main(){if(mode==='intro')show('tree');else if(mode==='tree')show('cloud');else if(['end','bloom'].includes(mode)){auto=true;show('intro')}else back()}
$('main').onclick=()=>{if(mode!=='intro')manual();main()}
$('prev').onclick=()=>{manual();move(-1)};$('next').onclick=()=>{manual();move(mode==='cloud'?0:1)}
$('replay').onclick=()=>{auto=true;show('intro')}
$('end').onclick=()=>{manual();show('end')}
function landscape(active){
 stage.landscape=wideOrientation=active
 idle=performance.now()
 drag=null
 const button=$('full')
 button.textContent=button.title=active?'退出横屏':'横屏观看'
 button.setAttribute('aria-pressed',String(active))
 resize()
}
landscape(startWide)
document.addEventListener('click',()=>{idle=performance.now();tip()},{capture:true})
$('full').onclick=()=>{
 landscape(!stage.landscape)
 if(stage.landscape&&isFullscreen())updateScreen()
 else try{screen.orientation?.unlock?.()}catch{}
}
addEventListener('resize',()=>{drag=null})
$('auto').onclick=()=>{auto=!auto;if(mode!=='end'&&mode!=='bloom')since=t;if(auto&&mode==='bloom')show('intro');else ui()}


onkeydown=e=>{
 if(gate.isConnected)return
 if(e.target.tagName==='BUTTON'&&e.key==='Enter')return
 idle=performance.now()
 if(e.key==='Escape'&&isFullscreen()){leaveFullscreen();return}
 if(e.key==='Escape'&&stage.landscape){$('full').click();return}
 if(['Escape','ArrowLeft','ArrowRight',' '].includes(e.key)){
 e.preventDefault();manual()
 if(e.key===' ')main();else if(e.key==='Escape')back();else move(e.key==='ArrowLeft'?-1:1)
 }
}
onpointerdown=e=>{
 if(gate.isConnected)return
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
 document.body.classList.toggle('quiet',now-idle>3200&&auto)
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
function playOpening(){
 show('intro')
 document.body.classList.add('quiet')
 prevTime=performance.now()
 idle=prevTime-3300
 requestAnimationFrame(animate)
}





