const $=id=>document.getElementById(id),T=THREE
const {PI,sin,cos,pow,sqrt,exp,abs,min,max,random:R}=Math,tau=2*PI
const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x)),mix=(a,b,t)=>a+(b-a)*t
function normal(){return R()+R()+R()+R()-2}
function glow(ctx,x,y,r,color,alpha=1){
 let a=ctx.createRadialGradient(x,y,0,x,y,r)
 a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00')
 ctx.globalAlpha=alpha;ctx.fillStyle=a;ctx.fillRect(x-r,y-r,r*2,r*2)
}
function stars(){
 let canvas=$('sky'),ctx=canvas.getContext('2d'),w=canvas.width=1920,h=canvas.height=1080
 ctx.fillStyle='#02020d';ctx.fillRect(0,0,w,h)
 ctx.globalCompositeOperation='lighter'
 glow(ctx,920,530,820,'#241437',.7)
 glow(ctx,960,880,530,'#542c50',.41)
 for(let i=0;i<18000;i++){
 let x=R()*w,d=normal(),y=540-260*sin(x/410+2.4)+d*102+normal()*28
 let k=['#6a96ff','#ac70c6','#ffe1a9','#54aeff'][i%4]
 if(i<470)glow(ctx,x,y,20+R()*80,k,.032)
 else{ctx.globalAlpha=R()*.45;ctx.fillStyle=k;ctx.fillRect(x,y,1.5,1.5)}
 }
 for(let i=0;i<2900;i++){
 let x=R()*w,y=R()*h,r=R()**10*1.6+.45
 ctx.globalAlpha=R()*.72;ctx.fillStyle='#f3edff';ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
 if(r>1.6)glow(ctx,x,y,7*r,i%2?'#fcd0bf':'#91a0ff',.26)
 }
}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,1,.1,80)
if(!$('space').getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:true}))$('warning').hidden=false
const render=new T.WebGLRenderer({canvas:$('space'),alpha:true,antialias:false,premultipliedAlpha:true})
const uniforms={depart:{value:0},birth:{value:0},time:{value:0},spread:{value:0},pixel:{value:1},pulse:{value:0},fade:{value:0},direction:{value:1}}
const vs=`
attribute vec4 info;
attribute vec3 target,tint;
uniform float depart,birth,spread,time,pixel,pulse,fade,direction;
varying vec3 glowColor;
varying float kind,seed,fuzz,axis;
void main(){
 kind=info.y;seed=info.z;
 float t=time, a=seed*942.27;
 float u=smoothstep(0.,1.,clamp(spread*1.22-.22*info.w,0.,1.));
 float arc=sin(u*3.14159);
 vec3 p=mix(position,target,u);
 if(kind<5.5){
 float turn=arc*(.6+seed*1.6)*direction;
 p.xz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*p.xz;
 p+=vec3(cos(a),sin(a),cos(a*2.))*arc*(1.+seed*2.4);
 p.y+=u*.21*sin(t*.89+a)+.027*sin(t*2.+a);
 p.x+=u*.24*cos(t*.66+a);
 }else if(kind<6.5){
 p.y=mod(p.y-t*(.1+seed*.19)+5.,10.)-5.;
 p.x+=.19*cos(a+t*.53);
 }
 // All orbits belong to the tree's own vertices. Split the disc into a
 // rotating funnel, then release each layer onto its final branch.
 float b=birth;
 float onset=smoothstep(.02,1.38,b);
 
 float impact=exp(-pow(abs(b-1.64)*3.9,2.));
 float orbit=smoothstep(2.32,4.16,b)-smoothstep(5.14,6.85,b);
 float sink=smoothstep(5.02,6.48,b);
 float climb=smoothstep(6.18,9.04,b);
 float stage=1.;
 float sizeFactor=1.;
 float h=clamp((position.y+2.35)/4.92,0.,1.);
 float attach=smoothstep(5.68+2.62*h,8.12+2.43*h,b);
 float crown=exp(-pow(abs(b-9.04)*2.45,2.));

 if(b<11.8){
  if(kind<4.){
   float r0=length(position.xz);
   float theta=atan(position.x,position.z);
   float arcId=floor(info.w*6.);
   float lane=fract(info.w*6.)-.5;
   float spiral=seed*3.9+arcId*1.0472;
   float ring=.79+.65*arcId+lane*.068;
   float rnd=fract(seed*187.32);
   float r=mix(.13+pow(seed,.74)*5.55,ring,kind==1.?.995:.28);
   float ang=mix(spiral,a,kind==1.?1.:0.)+b*(.47+1.12/(.44+r));
   float q=smoothstep(1.29+seed*.16,2.64+info.w*.4,b);
   r*=q+.12*impact;
   float py=(rnd-.5)*(.065+.21*seed)*q;
   py+=sin(ang+arcId)*r*orbit*(arcId-2.5)*.141;
   py+=sin(seed*35.+b*3.)*.033*q;
   float contraction=smoothstep(4.75,6.67,b);
   float baseRadius=mix(2.68,.19,pow(h,.52))+.35*lane;
   r=mix(r,baseRadius,contraction);
   float unwind=smoothstep(5.08,8.26+h*1.85,b);
   // Smoothly align to each branch without wrapping the angular seam.
   vec2 disk=vec2(sin(ang),cos(ang))*r;
   float twirl=(1.-unwind)*(5.3+h*6.28);
   vec2 branch=vec2(sin(theta+twirl),cos(theta+twirl))*mix(baseRadius,r0,attach);
   vec2 path=mix(disk,branch,smoothstep(5.16,6.97,b));
   float height=mix(py,-2.34+4.92*h*climb+(rnd-.5)*.078,sink);
   p=mix(vec3(path.x,height,path.y),p,attach);
   stage=smoothstep(1.42,2.18,b)*mix(.42,1.,attach);
   stage*=1.-.38*(smoothstep(6.41,8.4,b)-smoothstep(9.04,10.65,b));
   if(kind==1.)stage*=1.+.75*(1.-attach);
   if(kind==3.)stage=attach;
   if(kind==2.)stage*=.62+.38*attach;
   sizeFactor=mix(.78,1.,attach);
  }else if(kind==5.||kind==10.){
   vec3 core=vec3(0.,-2.34*sink+4.92*climb,0.);
   p=mix(core,p,smoothstep(9.04,10.84,b));
   stage=onset*(.66+.24*sin(1.5*b)+1.52*impact+.48*crown);
   sizeFactor=.1+.82*onset+impact*1.26+.1*crown;
   sizeFactor*=1.-.35*(smoothstep(6.34,8.25,b)-smoothstep(9.05,10.85,b));
   stage=mix(stage,1.,smoothstep(9.14,10.99,b));
   sizeFactor=mix(sizeFactor,1.,smoothstep(9.14,10.99,b));
   if(kind==10.)stage*=1.-smoothstep(9.14,10.99,b);
  }else if(kind==6.){
   stage=smoothstep(1.31,3.56,b);
  }else if(kind==11.){
   float fly=clamp((b-1.38-.65*seed)/1.9,0.,1.);
   float reach=fly*(.5+info.w*1.05);
   p=position*reach;
   stage=smoothstep(0.,.15,fly)*(1.-smoothstep(.48,1.,fly));

  }
 }else if(kind>=10.)stage=0.;
 // At the lake the two crown flares lead the original particles down
 // mirrored arcs. The destination lies on the camera's focal plane.
 if(depart>0.){
  if(kind==6.)stage*=1.-smoothstep(.2,3.8,depart);
  if(kind<=5.){
   bool leader=kind==5.;
   float side=leader?(seed>.2?1.:-1.):(info.w>.5?1.:-1.);
   float delay=leader?0.:.78*seed+.16*fract(a);
   float s=clamp((depart-1.55-delay)/2.8,0.,1.);
   float v=s*s*(2.-s);
   float joinAt=1.31+1.37*(1.-h)+.43*seed;
   float join=leader?smoothstep(1.28,1.55,depart):smoothstep(joinAt,joinAt+.96,depart);
   vec3 path=vec3(side*2.48*sin(3.141593*v),2.58-4.92*smoothstep(0.,1.,s),0.);
   if(leader){
    sizeFactor*=1.-.63*smoothstep(1.55,2.55,depart);
    stage*=1.-smoothstep(3.77,4.36,depart);
   }else{
    float w=(.032+.12*fract(seed*43.))*(1.-smoothstep(.8,1.,s));
    path+=vec3(sin(a),cos(a*1.85),sin(a*2.))*w;
    stage*=mix(1.,kind==3.?0.:.17,join)*(1.-smoothstep(3.78,4.78,depart));
    sizeFactor*=mix(1.,.68,join);
    if(kind==3.)sizeFactor*=1.-join;
   }
   // Counter-rotate the comet path so the trails stay registered with the lake.
   vec3 localPath=vec3(dot(path,modelMatrix[0].xyz),path.y,dot(path,modelMatrix[2].xyz));
   p=mix(p,localPath,join);
  }
 }
 vec4 v=modelViewMatrix*vec4(p,1.);
 float depth=-v.z;
 gl_Position=projectionMatrix*v;
 axis=atan(gl_Position.y*projectionMatrix[0][0],gl_Position.x*projectionMatrix[1][1]+.00001);
 float tw=.58+.42*sin(t*(1.25+3.*seed)+a);
 float base=info.x*pixel/max(.5,depth);
 float power=1.;
 if(kind<2.5||kind==6.)power=.35+.8*tw;
 if(kind==2.)power=.16+pow(tw,5.)*1.17;
 if(kind==1.)power*=.68+(1.-smoothstep(-2.,2.,position.y))*.5;
 if(kind==3.)power=.83+.17*tw;
 if(kind==5.)power=1.-u;
 if(kind==7.)power=.42+.32*tw;
 if(kind==8.)power=u; if(kind==1.)power*=.55+.27*sin(3.*t+position.y*5.);
 if(kind==9.)power=pulse;
 power*=stage;
 base*=sizeFactor;
 if(power<.001){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
 fuzz=fade*.58+(1.-smoothstep(1.,4.,depth))*.75;
 if(kind==6.)fuzz+=seed*.25;
 if(kind==2.)base*=.64+.48*tw;
 gl_PointSize=clamp(base*(1.+fuzz*1.55),1.,400.);
 glowColor=tint*power*smoothstep(.3,2.,depth)*(1.-.68*fade)*(1.-.32*u)*min(1.,base);
}`
const fs=`
varying vec3 glowColor;
varying float kind,seed,fuzz,axis;
void main(){
 float sprite=floor(kind+.5);
 vec2 p=2.*gl_PointCoord-1.;
 float r=length(p);
 if(r>1.)discard;
 vec3 col=glowColor;
 float light;
 if(sprite==10.){
  float streakLight=exp(-abs(p.y)*174.)*pow(1.-abs(p.x),1.42);
  light=streakLight+.28*exp(-r*4.)+.048*exp(-abs(r-.84)*68.);
  gl_FragColor=vec4(col*light,clamp(light,0.,1.));return;
 }
 if(sprite==11.){
  vec2 d=vec2(dot(p,vec2(cos(axis),-sin(axis))),dot(p,vec2(sin(axis),cos(axis))));
  light=exp(-abs(d.y)*28.)*(1.-abs(d.x));
  gl_FragColor=vec4(col*light,light);return;
 }
 if(sprite==3.){
 float z=sqrt(1.-r*r);
 vec3 n=vec3(p,z);
 light=.25+.5*max(0.,dot(n,normalize(vec3(-.5,-.7,.65))))+pow(r,9.)*.6;
 col=col*light+vec3(1.,.94,.81)*pow(max(0.,dot(n,normalize(vec3(-.35,-.47,.86)))),80.)*1.4;
 col+=vec3(.23,.15,.1)*pow(max(0.,dot(n,normalize(vec3(.7,.5,.3)))),30.);
 gl_FragColor=vec4(col,1.);
 return;
 }
 if(sprite==2.||sprite==5.||sprite==8.){
 float a=atan(p.y,p.x)+seed*2.;
 float rays=pow(abs(cos(a*2.)),52.)+.5*pow(abs(sin(a*2.)),100.);
 light=exp(-r*8.)*1.5+rays*pow(1.-r,2.3)*1.4+exp(-r*33.)*2.;
 }else if(kind>=7.)light=pow(1.-r,3.);
 else light=exp(-r*r*9.)+.17*pow(1.-r,2.);
 light=mix(light,.12*(1.-smoothstep(.72,1.,r)),min(1.,fuzz));
 gl_FragColor=vec4(col*light,min(1.,light*max(col.r,max(col.g,col.b))));
}`
function particles(){
 const pos=[],to=[],colors=[],data=[]
 const palette=[[1,.68,.37],[.68,.76,1],[1,.55,.75],[.65,.43,1],[1,.92,.82],[.46,.8,1]]
 function add(x,y,z,size,kind,c,lum=1,seed=R(),dest){
 let a=R()*tau,l=R()**.6*5.9,b=normal()
 if(!dest)dest=[l*cos(a),b*3.65,l*sin(a)]
 pos.push(x,y,z);to.push(...dest);colors.push(...c.map(k=>k*lum));data.push(size,kind,seed,R())
 }
 for(let i=0;i<35500;i++){
 let h=R()**.67,a=R()*tau,edge=(.03+2.08*h)*(.93+.096*cos(h*32))
 let r=edge*(i%3?1-.17*R():sqrt(R()))+normal()*.05
 let y=2.5-4.78*h+normal()*.055-.095*h*cos(a*9+h*7)
 let k=i%6,x=sin(a)*r,z=cos(a)*r
 if(i<190)add(x,y,z,.16+R()*.4,2,palette[k],1.4)
 else if(i<365)add(x,y,z,.045+R()*.092,3,[[.93,.52,.18],[.8,.16,.34],[.48,.38,.82],[.25,.67,.72]][i%4])
 else add(x,y,z,.012+pow(R(),4)*.051,0,palette[k],.33+R()*.8)
 }
 for(let i=0;i<16200;i++){
 let h=R(),k=i%3,ang=h*32.7+normal()*.04+k*.08,r=.04+h*2.19+normal()*.052
 let x=sin(ang)*r,y=2.53-4.72*h+normal()*(i%4?.054:.16),z=cos(ang)*r
 add(x,y,z,i%101?.017+R()*.042:.39,i%101?1:2,palette[[1,4,2][k]],.87)
 }
 for(let i=0;i<5200;i++){
 let a=R()*tau,r=(i%2?2.42:2.95)+normal()*(i%5?.025:.49)
 let p=[sin(a)*r,-2.34+normal()*.029,cos(a)*r]
 add(...p,.009+R()*.032,1,palette[i%6],.77)
 }
 for(let i=0;i<2050;i++){
 let p=[normal()*11,R()*10-5,normal()*7]
 add(...p,i%21?.014+R()*.046:.2,6,palette[i%6],.75,R(),p)
 }
 for(let i=0;i<5200;i++){
 let a=R()*tau,b=R()*PI,l=R()**2*4.4
 add(0,0,0,.028+R()*.057,8,palette[i%6],.95,R(),[l*cos(a)*sin(b),l*sin(a)*sin(b),l*cos(b)])
 }
 for(let i=0;i<5800;i++){
 let b=i%17,t=R()**.65*4.1,a=b*2.4+t*.34
 let tail=[cos(a)*t+normal()*.083,sin(a)*t*.79+normal()*.084,sin(b*372)*t]
 add(0,0,0,.013+R()*.045,8,palette[i%6],.67,R(),tail)
 }
 add(0,2.58,0,1.85,5,[1,.81,.55],1.1,0)
 add(0,2.58,0,1.48,5,[.61,.74,1],1.17,.42)
 add(0,0,0,4,8,[1,.75,.69],1.42,0,[0,0,0])
 add(0,0,0,7,9,[1,.78,.63],1,0,[0,0,0])
 add(0,2.58,0,5.8,10,[1,.78,.61],1.32,0)
 for(let i=0;i<2400;i++){
  let a=R()*tau,b=R()*PI,d=7+R()*4
  add(d*cos(a)*sin(b),d*sin(a)*sin(b),d*cos(b),.05+R()*.23,11,palette[i%6],.78)
 }
 let geo=new T.BufferGeometry()
 for(let [name,arr,n] of [['position',pos,3],['target',to,3],['tint',colors,3],['info',data,4]])geo.setAttribute(name,new T.BufferAttribute(new Float32Array(arr),n))
 let mat=new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:fs,transparent:true,premultipliedAlpha:true,depthWrite:false,blending:T.AdditiveBlending})
 let cloud=new T.Points(geo,mat);cloud.frustumCulled=false;scene.add(cloud)
}
// Use the landscape viewport even in browsers that keep the phone in portrait.
const stage={landscape:startWide,rotated:false,width:0,height:0}
document.documentElement.classList.remove('boot-wide')
function resize(){
 stage.rotated=stage.landscape&&innerHeight>innerWidth
 const w=stage.rotated?innerHeight:innerWidth,h=stage.rotated?innerWidth:innerHeight
 const root=document.documentElement
 root.classList.toggle('sideways',stage.rotated)
 root.style.setProperty('--stage-w',w+'px')
 root.style.setProperty('--stage-h',h+'px')
 if(stage.width===w&&stage.height===h)return
 stage.width=w;stage.height=h
 const d=min(devicePixelRatio,1.65,2100/w)
 render.setPixelRatio(d);render.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 uniforms.pixel.value=h*d*1.238
}
stars();particles();resize();addEventListener('resize',resize)








