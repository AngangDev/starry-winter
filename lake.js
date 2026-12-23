// Two comets touch the lake, orbit in opposite phases and draw half a heart each.
const drawLake=(()=>{
 const screen=$('lake'),out=screen.getContext('2d',{alpha:false})
 // Sample one stable source for all water strips. Reading the destination
 // canvas from itself forces expensive copies between every pair of draws.
 const source=document.createElement('canvas'),c=source.getContext('2d',{alpha:false}),land=document.createElement('canvas'),g=land.getContext('2d')
 let W,H,L,X,Y,line,cacheW,cacheH
 const sparks=Array.from({length:4900},()=>[R(),normal(),normal(),R(),R()])
 const lights=['#f092ff','#ffce89','#ff97b2','#b6abff','#fffbdf'].map(color=>{
 let s=document.createElement('canvas');s.width=s.height=64;let a=s.getContext('2d')
 glow(a,32,32,32,color,.18);glow(a,32,32,15,color,.68);glow(a,32,32,7,'#fff2d6',1);return s
 })
 function dot(x,y,r,k=1){c.drawImage(lights[k],x-r,y-r,r*2,r*2)}
 function star(x,y,r,k=1){
 dot(x,y,r*3.5,k);c.save();c.translate(x,y);c.beginPath()
 for(let i=0;i<10;i++){
 let a=i*PI/5-PI/2,d=r*(i%2?.44:1)
 c.lineTo(d*cos(a),d*sin(a))
 }
 c.fillStyle=['#ffadf4','#ffda9b','#ffa6bd'][k];c.closePath();c.fill()
 c.scale(.58,.58);c.beginPath()
 for(let i=0;i<10;i++){let a=i*PI/5-PI/2,d=r*(i%2?.44:1);c.lineTo(d*cos(a),d*sin(a))}
 c.fillStyle='#fff7ec';c.fill();c.restore()
 }
 function setup(){
 cacheW=stage.width;cacheH=stage.height;let d=min(devicePixelRatio,1.6,1800/stage.width)
 W=source.width=land.width=screen.width=Math.round(stage.width*d);H=source.height=land.height=screen.height=Math.round(stage.height*d)
 X=W*.5;Y=H*.758;L=min(H*.652,W*.73);line=H*.624
 let gradient=g.createLinearGradient(0,0,0,line)
 ;['#010315','#050925','#0c1240','#523e72'].forEach((v,i)=>gradient.addColorStop([0,.55,.87,1][i],v))
 g.fillStyle=gradient;g.fillRect(0,0,W,H)
 for(let [a,b,u,v,z] of sparks.slice(0,1500)){
 g.fillStyle='#f9eaff';g.globalAlpha=v*.76;g.fillRect(a*W,z*line,v*1.86,v*1.86)
 }
 g.globalAlpha=1
 for(let j=0;j<3;j++){
 let phase=j*1.8
 for(let x=0;x<W;x++){
 let u=x/W,edge=.4+1.3*abs(u-.5)
 let ridge=.5+.16*cos(u*24+phase)+.09*sin(u*53+phase)+.064*sin(u*106+phase)+.06*cos(u*143)+.03*sin(u*330+phase)+.02*R()
 let y=line-(ridge-.114*j)*edge*H*.14
 g.fillStyle=['#36315c','#151b43','#090e2b'][j];g.fillRect(x,y,1,line-y+1)
 g.fillStyle=['#bea3df','#807cb8','#3c4678'][j]
 g.globalAlpha=.55+.3*sin(31*u);g.fillRect(x,y,1,1+abs(sin(u*121+phase))**5*(.8+.4*sin(u*300))*H*.017*R())
 g.globalAlpha=1
 }
 }
 let water=g.createLinearGradient(0,line,0,H)
 water.addColorStop(0,'#141a43');water.addColorStop(1,'#020318')
 g.fillStyle=water;g.fillRect(0,line,W,H-line)
 for(let i=0;i<2800;i++){
 let a=R(),y=line+a*(H-line),x=R()*W
 g.fillStyle=i%2?'#070925':'#6775bf';g.globalAlpha=R()*.15
 g.fillRect(x,y,R()*W*.09,1+R()*a*2)
 }
 }
 function pos(s,k){
 let a=s*25.8+PI*k,r=(.42*(1-s)+.006)*smooth((1-s)/.056)
 return [X+sin(a)*r*L,Y-L*(s*.94+.052*r*cos(a)*smooth(s/.065))]
 }
 function heart(v,k){
 let a=PI*(1-v),d=k?1:-1
 return [X+d*L*.0039*16*sin(a)**3,Y-L*(1.008+.00395*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)))]
 }
 setup()
 return function lake(age){
 if(cacheW!==stage.width||cacheH!==stage.height)setup()
 c.globalCompositeOperation='source-over';c.globalAlpha=1;c.drawImage(land,0,0)
 c.globalCompositeOperation='lighter'
 let hit=age-1.85,flight=hit+landing-launch
 // Start the upward spiral at the incoming comets' horizontal speed.
 let rise=clamp((hit-.39*hit*exp(-max(0,hit)*5))/3.65)
 let love=clamp((age-5.5)/1.03),splash=smooth((hit+.45)/.52)
 for(let i=0;i<125;i++){
 let [a,b,u,v,z]=sparks[i];c.globalAlpha=.5+.45*sin(age*1.8+i);dot(a*W,z*line,2+v*6,3)
 }
 for(let k=0;k<2;k++){
 if(flight>0&&hit<.62){
 for(let i=100;i>=0;i--){
 let dt=flight-i*.006
 if(dt<=0||dt>landing-launch)continue
 let s=clamp(dt/(landing-launch)),p=s*s*(2-s)
 let x=X+(k?1:-1)*L*(2.48/4.92)*sin(PI*p),y=Y-L*(1-smooth(s))
 c.globalAlpha=(1-i/100)*.88*smooth(dt/.49)
 if(i===0&&hit<0)star(x,y,.032*L,k+1);else dot(x,y,L*.015,k+1)
 }
 }
 }
 for(let i=0;i<7;i++){
 let s=(hit+.05)*.23-i*.061
 if(s<0)continue
 s%=1;c.globalAlpha=.6*(1-s)
 c.beginPath();c.strokeStyle=i%2?'#ffabcf':'#ffda9f';c.ellipse(X,Y,L*s*.82,L*s*.083,0,0,tau);c.stroke()
 }
 c.globalAlpha=splash;dot(X,Y,L*(.5-.2*rise),2)
 if(rise>0)for(let i=0;i<sparks.length;i++){
 let [q,b,u,v,z]=sparks[i];if(q>rise)continue
 let k=i%2,[x,y]=pos(q,k),w=.012+.022*(1-q)
 let drift=sin(age*.94+z*22)
 c.globalAlpha=(.32+.28*drift+.34*v)*(.55+.45*(1-q))
 dot(x+L*w*(b+.24*drift),y+L*w*(u+.1*drift),L*(.005+.019*v**3),i%5===0?1:k*2)
 }
 for(let k=0;k<2;k++){
 if(age<1.85)continue
 for(let i=0;i<1100*rise;i++){
 let [x,y]=pos(i/1100,k)
 c.globalAlpha=(.149+.094*cos(i*.025-age*2+k*PI))*(k?.74:1)
 dot(x,y,L*.016,k?2:1)
 }
 for(let i=0;i<=160*love;i++){
 let [x,y]=heart(i/160,k);c.globalAlpha=.33;dot(x,y,L*.015,2)
 }
 if(age<6.53){
 let [x,y]=love?heart(love,k):pos(rise,k)
 c.globalAlpha=1-smooth((love-.73)/.27);star(x,y,.032*L,k+1)
 }
 }
 for(let j=0;j<18;j++){
 let q=(j+.5)/19
 if(q>rise)continue
 let [x,y]=pos(q,j%2)
 c.globalAlpha=.8+.2*cos(age*2.4+j)
 star(x,y,L*(.012+.009*(1-q)),1)
 }
 if(love>0){c.globalAlpha=love*(.75+.2*cos(age*3));dot(X,Y-L*1.02,L*.19,2)}
 
 // The first glints on the water follow the old tree until the new reflection takes over.
 if(flight<2.75){
  for(let i=0;i<660;i++){
   const [a,b,u,v,z]=sparks[i]
   c.globalAlpha=.32*(1-smooth((flight-.28)/2.47))*(1-z)*v
   c.drawImage(lights[i%5],X+(a-.5)*L*.84+sin(age*2+i*3)*6,Y+z*(H-Y),L*(.028+.11*v),1+v*4)
  }
 }
 out.globalCompositeOperation='source-over'
 out.globalAlpha=1
 out.drawImage(source,0,0)
 out.globalCompositeOperation='lighter'
 for(let j=0;j<Y-line;j+=2){
  out.globalAlpha=.2*(1-j/(Y-line))
  out.drawImage(source,0,line-j-3,W,2,sin(j*29+age)*6,line+j,W,2)
 }
 for(let y=0;y<H-Y;y+=2){
 out.globalAlpha=.56*(1-y/(H-Y))+.04
 let shift=(sin(y*5.61+age*2)+sin(y*.49-age*1.7))*(2+y*.13)
 out.drawImage(source,0,Y-4-y*3.73,W,3,shift,Y+y,W,2)
 }
 c.globalAlpha=1;c.globalCompositeOperation='source-over'
 }
})()







