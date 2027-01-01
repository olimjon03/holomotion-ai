import {torsoFit} from './tracking.js'
import {model} from './cortex.js'
import {renderBrain} from './head.js'
import {overlayPoint,clamp} from './core.js'
const torsoPlate=typeof Image==='undefined'?null:new Image()
if(torsoPlate)torsoPlate.src=new URL('./torso.webp',import.meta.url).href

export function spread(points,w,h,start,size){
 const [a,b]=points
 if(!a)return null
 if(!b)return {x:a.x,y:a.y,size}
 const d=Math.hypot((a.x-b.x)*w,(a.y-b.y)*h)
 const anchor=start||{d,size}
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,size:clamp(anchor.size+(d-anchor.d)/Math.min(w,h),.2,1),anchor}
}
export function sample(aspect){
 const p=[]
 for(const i of [0,1]){
 const s=i?1:-1
 ;[[7,.046,.102],[11,.114,.205],[13,.15,.354],[15,.19,.492],[23,.071,.505],[25,.08,.724],[27,.09,.925],[29,.084,.95],[31,.14,.966]].forEach(([j,x,y])=>p[j+i]={x:.5+s*x/aspect,y})
 }
 return p
}
// Local thorax coordinates: 300 units from shoulder midpoint to hips.
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const paths=new Map()
function ink(c,d,w=1,fill=null,stroke='#d2f6ffaa'){
 let path=paths.get(d)
 if(!path){path=new Path2D(d);if(paths.size<500)paths.set(d,path)}
 if(fill){c.fillStyle=fill;c.fill(path,'evenodd')}
 if(w){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)}
}
function ring(c,x,y,a,b,color='#a3dcff44',edge='#c3f2ff99'){
 c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2)
 c.fillStyle=color;c.fill();c.lineWidth=1;c.strokeStyle=edge;c.stroke()
}
function sides(c,fn){
 for(const s of [-1,1]){c.save();c.scale(s,1);fn(s);c.restore()}
}
function skull(c,l,r,L,organs){
 const o=mid(l,r)
 c.save();c.translate(o.x,o.y);c.rotate(Math.atan2(l.y-r.y,l.x-r.x)+(l.x<r.x?Math.PI:0))
 const k=clamp(dist(l,r)/90,L/380,L/255)
 c.scale(k,k)
 ink(c,'M-42 5 C-70 -101 70 -101 42 5 L34 22 29 48 Q0 64 -29 48 L-34 22Z',3,'#629cc263')
 ink(c,'M-40 -12 C-46 -82 46 -82 40 -12 Q0 -31 -40 -12Z',2,'#9ddfff32')
 ink(c,'M0 -63 l-2 7 4 5 -3 6 2 7 -2 8',1)
 sides(c,()=>{
 ink(c,'M3 -8 C10 -22 39 -20 34 -3 S8 14 3 -8Z',2.7,'#021225e6')
 ink(c,'M36 -4 Q49 10 22 17 L19 30 4 28 9 12Z',2,'#b2e4ff55')
 ink(c,'M34 14 L26 45 Q17 52 0 52',4)
 ink(c,'M1 1 L8 16 Q7 20 0 17Z',1,'#021427')
 for(let j=0;j<5;j++)for(let y of [29,36]) ring(c,2+j*4,y-j*.28,1.65,3,'#edffffad')
 })
 if(organs){c.translate(0,-65);brain(c)}
 c.restore()
}
function thorax(c,organs,time,side,partial){
 if(partial){c.beginPath();c.rect(-160,-60,320,265);c.clip()}
 ink(c,'M-34 -50 Q-31 -15 -107 -9 Q-139 -4 -115 87 C-90 190 -78 173 -101 263 Q-106 333 0 340 Q106 333 101 263 C78 173 90 190 115 87 Q139 -4 107 -9 Q31 -15 34 -50Z',2,'#428eb733','#93d8ff4a')
 if(organs)c.globalAlpha*=.58
 for(let i=0;i<24;i++){
 const y=i<7?-50+i*8:i<19?6+(i-7)*14:177+(i-19)*17
 c.save();c.translate(0,y);c.scale(.65+i*.029,.57+i*.03)
 ink(c,'M-10 -4 Q0 -2 10 -4 L11 5 Q0 7 -11 5Z',1.5,'#bcdeff59')
 ink(c,'M-17 -2 L-7 0 0 7 7 0 17 -2',2.8)
 ring(c,0,1,3,3)
 c.restore()
 }
 ink(c,'M-28 253 L28 253 11 309 0 327 -11 309Z',2,'#a7dbff44')
 sides(c,()=>{
 ink(c,'M37 22 Q46 -6 101 7 L68 101Z',2,'#abdfff20','#b1dfff66')
 for(let i=0;i<12;i++){
 const y=4+i*14,w=46+53*Math.sin(i*.211),e=i<7?10:13+(i-6)*10
 const d=`M10 ${y} C${w*.79} ${y-21} ${w*1.54} ${y+20} ${e} ${y+39}`
 ink(c,d,9,null,'#8ad8ff32');ink(c,d,5,null,'#c6eeff72');ink(c,d,2.5,null,'#224d7666')
 }
 ink(c,'M8 18 C45 17 58 -10 104 -3',10,null,'#9ecdec99')
 ink(c,'M8 15 C45 14 58 -13 104 -6',2)
 ink(c,'M10 260 C45 226 85 220 93 249 L81 283 Q58 288 55 307 L44 331 Q34 346 3 332 L6 319 28 305 15 287Z M16 322 Q44 295 44 318 Q39 340 16 322Z',3,'#abdfff54')
 ink(c,'M20 265 Q58 270 78 293 M6 318 Q38 312 57 293',5)
 for(let i=0;i<4;i++)ring(c,14-i*2,267+i*10,3,3,'#052440')
 })
 ink(c,'M-10 13 H10 L6 114 0 128 -6 114Z',2,'#ccedff45')
 if(organs){c.globalAlpha=Math.min(1,c.globalAlpha/.58);organsLayer(c,time,side)}
}
// Assign each detected hand once, even when a sleeve hides the pose wrist.
export function armTargets(points,roots,length){
 const result=[0,1].map(i=>({wrist:points[15+i],elbow:points[13+i]}))
 const candidates=[]
 for(const [i,arm] of result.entries()){
  const shoulder=points[11+i]
  for(const root of roots){
   if(!root||!shoulder)continue
   const reach=dist(root,shoulder)/length
   const forearm=arm.elbow?dist(root,arm.elbow)/length:null
   if(reach>1.42||forearm>.98)continue
   const wristError=arm.wrist?dist(root,arm.wrist)/length:Infinity
   const raised=root.y<shoulder.y&&reach<.62
   const score=Math.min(wristError,!arm.wrist||raised?.34+reach*.24:Infinity)
   if(score<.69)candidates.push({arm,root,score})
  }
 }
 const used=new Set()
 for(const {arm,root} of candidates.sort((a,b)=>a.score-b.score)){
  if(arm.matched||used.has(root))continue
  used.add(root)
  arm.matched=true
  arm.wrist=root
 }
 for(const [i,arm] of result.entries()){
  if(arm.elbow)continue
  const shoulder=points[11+i],w=arm.wrist
  const side=shoulder.x<points[12-i].x?-1:1
  if(!w){
   // Continue the upper arm beyond the crop instead of dropping it at the socket.
   arm.elbow={x:shoulder.x+side*.125*length,y:shoulder.y+.56*length}
   arm.estimated=true
   continue
  }
  if(w.y>shoulder.y+.45*length){
   arm.elbow={x:(shoulder.x+w.x)*.5+side*.055*length,y:(shoulder.y+w.y)*.5}
   continue
  }
  // For a raised hand, keep the inferred elbow below and outside the shoulder.
  const drop=Math.min(.56*length,Math.max(.14*length,w.y-shoulder.y+.56*length))
  arm.elbow={x:shoulder.x*.65+w.x*.35+side*.13*length,y:shoulder.y+drop}
 }
 return result
}
export function body(c,pose,r,m,wire,handRoots,organs=true,time=0,head=true,hands=true,fitScale=1){
 const p=pose.map(v=>v&&!(v.visibility<.45)?overlayPoint(v,r,m):null)
 if(!p[11]||!p[12])return false
 const fit=torsoFit(p,pose.hipWeight)
 if(!fit)return false
 if(pose.fit){
 fit.x=r.x+(m?r.width:0)+(m?-1:1)*pose.fit.x*r.height/1000
 fit.y=r.y+pose.fit.y*r.height/1000
 fit.width=pose.fit.width*r.height/1000
 fit.length=pose.fit.length*r.height/1000
 fit.angle=pose.fit.angle*(m?-1:1)
 }
 // An offscreen pelvis is not a reliable height reference in close-ups.
 if(!organs&&!wire&&(fit.partial||fit.y+fit.length>r.y+r.height)){
  fit.length=Math.max(fit.length,fit.width*1.23)
 }
 const {partial,length:L}=fit,a={x:fit.x,y:fit.y}
 if(partial)for(const i of [23,24,25,26,27,28,29,30,31,32])p[i]=null
 const k=L/300
 c.save();c.lineJoin=c.lineCap='round'
 c.save();c.translate(a.x,a.y);c.rotate(fit.angle)
 c.scale(fit.width/220*fitScale,k*fitScale)
 // The measured shoulder span already includes foreshortening.
 // Keep the same artwork through turns, including while the image loads.
 if(organs||wire)thorax(c,organs,time,pose[0]&&m?-1:1,partial)
 else if(torsoPlate?.complete&&torsoPlate.naturalWidth){
  c.imageSmoothingQuality='high'
  c.drawImage(torsoPlate,-150*220/232,-64*300/334,300*220/232,450*300/334)
 }
 c.restore()
 function bone(u,v,w,offset=0){
 if(!u||!v||dist(u,v)<.5)return
 c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(v.y-u.y,v.x-u.x)-Math.PI/2)
 c.scale(k,k);c.translate(offset,0)
 const h=dist(u,v)/k
 if((wire||organs)&&w>=7){c.strokeStyle='#5598bd33';c.lineWidth=w*3.5;c.beginPath();c.moveTo(0,0);c.lineTo(0,h);c.stroke()}
 const ivory=!wire&&!organs
 const g=c.createLinearGradient(-1,0,1,0)
 if(ivory){
  for(const [t,col] of [[0,'#796451'],[.22,'#c9b28f'],[.38,'#fff4dc'],[.58,'#e6d6b9'],[.83,'#ac977a'],[1,'#645644']])g.addColorStop(t,col)
 }else
 for(const [t,col] of [[0,'#87caff66'],[.24,'#e3ffffcc'],[.38,'#8cceee88'],[.5,'#5685a688'],[.76,'#caf6ffcc'],[1,'#91ccff63']])g.addColorStop(t,col)
 c.scale(w,h)
 const d='M0 .018 C-1.9 .003 -.45 .13 -.5 .45 S-1.9 .99 0 .982 C1.9 .99 .55 .76 .48 .45 S1.9 .003 0 .018Z'
 ink(c,d,0,g)
 c.scale(1/w,1/h)
 if(ivory){
 for(const y of [.066*h,.934*h]){
 const radius=Math.min(w,h*.067)
 const shade=c.createRadialGradient(-radius*.32,y-radius*.35,0,0,y,w)
 shade.addColorStop(0,'#fff5db');shade.addColorStop(.64,'#dac9ab');shade.addColorStop(1,'#907958')
 ring(c,0,y,w*.96,radius,shade,'#66544388')
 }
 }else for(const y of [.073*h,.927*h])ring(c,0,y,w*.83,Math.min(w,h*.055),'#ccedff55')
 if(organs&&w>=6){

 for(const s of [-1,1])vessel(c,`M${s*w*.37} 0 Q${s*w*.55} ${h*.55} ${s*w*.3} ${h}`,Math.max(1,w*.15),s<0)
 }
 if(wire)for(let j=2;j<9;j++)ring(c,0,h*j/10,w*.6,1,'transparent','#c5f3ff55')
 c.restore()
 }
 const arms=!wire&&!organs&&model('arms',0,0)
 function arm(start,end,lower,side){
  if(!start||!end)return
  if(!arms){
   if(lower){bone(start,end,7,-7);bone(start,end,6,7)}
   else bone(start,end,14)
   return
  }
  const size=arms.width,length=dist(start,end),width=k*(lower?67:73)
  c.save()
  c.translate(start.x,start.y)
  c.rotate(Math.atan2(end.y-start.y,end.x-start.x)-Math.PI/2)
  c.scale(side,1)
  c.drawImage(arms,size*(lower?.50:.045),0,size*.455,size,-width/2,-length*.1178,width,length/.7644)
  c.restore()
 }
 const hasHead=head&&p[7]&&p[8]
 if(hasHead)bone(mid(p[7],p[8]),a,10);if(hasHead){skull(c,p[7],p[8],L,organs)}
 const targets=armTargets(p,hands?handRoots:[],L)
 for(let i=0;i<2;i++){
 const at=n=>p[n+i],{wrist:w,elbow:e,matched}=targets[i],ank=at(27),toe=at(31)
 const side=at(11)&&at(11).x<a.x?1:-1
 // Bind the humeral head to the same transform as the clavicle.
 const radius=-side*fit.width*.475*fitScale
 const shoulder={x:a.x+radius*Math.cos(fit.angle),y:a.y+radius*Math.sin(fit.angle)}
 arm(organs||wire?at(11):shoulder,e,false,side)
 arm(e,w,true,side)
 bone(at(23),at(25),19);bone(at(25),ank,12,i?6:-6);bone(at(25),ank,5,i?-12:12)
 if(at(25))ring(c,at(25).x,at(25).y,12*k,14*k)
 bone(ank,at(29),10)
 function digits(root,t,length,foot){
 for(let j=-2;j<=2;j++){
 const angle=t+j*(foot?.18:.16),len=length*(1-.09*Math.abs(j))
 let prev=root
 for(const f of foot?[.27,.69,.86,1]:[.14,.52,.76,.90,1]){
 const next={x:root.x+len*f*Math.cos(angle),y:root.y+len*f*Math.sin(angle)}
 bone(prev,next,f<.3?6:foot?3.7:3);prev=next
 }
 }}
 if(ank&&toe)digits(ank,Math.atan2(toe.y-ank.y,toe.x-ank.x),dist(ank,toe),true)
 if(hands&&w&&e&&!matched&&!handRoots.some(q=>q&&dist(q,w)<L*.2)){
 const guide=at(19)||w,base=at(19)?w:e
 digits(w,Math.atan2(guide.y-base.y,guide.x-base.x),L*.31,false)
 }
 }
 c.restore();return !!hasHead
}

// Stylized anatomy, independent of any biometric measurements.
function tissue(c,d,x,y,w,h,light,deep){
 const g=c.createLinearGradient(x,y,x+w,y+h)
 g.addColorStop(0,deep);g.addColorStop(.34,light);g.addColorStop(.7,deep);g.addColorStop(1,'#261735e0')
 ink(c,d,1,g,'#ffdfdb99')
}
function vessel(c,path,w,blue=false){
 ink(c,path,w+1,null,'#1a102b88')
 ink(c,path,w,null,blue?'#398ce7':'#df3849')
 ink(c,path,w*.32,null,blue?'#9cfcff':'#ffb399')
}
const atlas=typeof Image==='undefined'?null:new Image()
if(atlas)atlas.src=new URL('./anatomy.webp',import.meta.url).href
function atlasReady(){return atlas?.complete&&atlas.naturalWidth===1024}
export function brain(c){
 if(atlasReady()){
 c.drawImage(atlas,299,0,412,351,-43,-6,86,61)
 return
 }
 c.save();c.lineCap=c.lineJoin='round'
 sides(c,s=>{
 tissue(c,'M1 18 Q-2 3 8 1 Q19 -1 25 6 Q35 7 38 18 Q48 26 39 36 Q37 44 24 42 Q17 49 6 43 Q0 41 1 30Z',0,0,32,46,'#ffb8ae','#944464')
 for(const d of [
 'M4 13 Q5 5 12 7 T22 6 M14 8 Q19 17 27 12 Q34 11 35 20',
 'M3 22 Q4 15 10 16 C19 19 13 25 22 23 S26 15 31 19',
 'M6 38 Q2 27 10 26 T21 30 Q28 36 33 29 T41 28',
 'M12 33 Q16 42 24 37 T35 36 M7 11 L9 16 M27 23 L31 30']){
 ink(c,d,3.4,null,'#592441bb');ink(c,d,1.2,null,'#ffded4bc')
 }
 vessel(c,'M12 60 Q12 44 18 34 T31 24 M18 34 Q11 30 10 19 M24 29 Q29 20 24 14',1.35,s<0)
 vessel(c,'M12 33 L6 30 M26 26 L36 24 M11 25 L6 21 M26 18 L30 15',.65,s<0)
 })
 c.restore()
}
export function faceBrain(c,f){
 const surface=model('brain',f.yaw,f.pitch)
 if(!surface){if(atlasReady())renderBrain(c,f,atlas);return}
 c.save();c.translate(f.origin.x,f.origin.y);c.rotate(Math.atan2(f.u.y,f.u.x))
 c.translate(-.16*f.w*Math.sin(f.yaw),f.h*(f.eyeY-.288))
 c.drawImage(surface,-.57*f.w,-.342*f.h,1.14*f.w,.684*f.h)
 c.restore()
}
function organsLayer(c,time,side){
 if(atlasReady()){
 c.save();c.scale(side,1)
 const paint=()=>c.drawImage(atlas,175,360,672,1176,-85,-46,170,307)
 paint()
 const pulse=1+.028*Math.max(0,Math.sin(time*.0075))**6
 c.beginPath();c.ellipse(9,65,33,34,0,0,Math.PI*2);c.clip()
 c.translate(9,65);c.scale(pulse,pulse);c.translate(-9,-65);paint()
 c.restore()
 return
 }
 c.save();c.scale(side,1);c.lineCap=c.lineJoin='round'
 sides(c,s=>{
 c.save();c.scale(1,1+.025*Math.sin(time*.0015))
 tissue(c,'M20 27 C34 -16 78 27 89 86 Q99 126 94 166 Q65 146 38 158 C11 157 27 126 16 105 Q8 82 20 27Z',16,12,75,150,'#eba8adbc','#6e40599c')
 ink(c,'M0 41 Q1 65 32 78 L60 123 M32 78 L62 55 M39 90 L75 87',5,null,'#b5efffd9')
 for(let j=0;j<8;j++){
 const y=34+j*14,x=45+34*Math.sin(j*.34)
 ink(c,`M32 78 Q49 ${y} ${x} ${y} m-10 0 l8 -9`,1.4,null,'#ffece6ba')
 }
 c.restore()
 tissue(c,'M46 198 C79 178 80 242 59 237 Q43 236 48 220 Q35 210 46 198Z',42,191,30,43,'#f29778','#8d354a')
 vessel(c,'M7 201 L40 201 50 208 M12 262 L53 303',3.6,s<0)
 vessel(c,'M12 66 Q19 26 16 -45 M16 21 Q51 1 102 7',4,s<0)
 })
 vessel(c,'M-6 89 C-16 35 26 44 13 82 L7 254 12 264',9)
 vessel(c,'M-14 47 L-6 256 -12 265',6,true)
 tissue(c,'M-90 170 Q-49 139 23 167 C23 181 -42 217 -83 207Z',-82,154,98,56,'#c76b52','#692435')
 tissue(c,'M22 151 C17 184 55 145 65 174 S39 220 9 205 L-5 211 Q-12 198 12 193 Q25 187 16 155Z',12,152,41,58,'#ffb295','#9d4751')
 for(let j=0;j<5;j++){
 const y=219+j*10
 ink(c,`M-36 ${y} C-12 ${y-13} 7 ${y+12} 37 ${y}`,8,null,'#df987dce')
 }
 ink(c,'M-48 257 L-52 229 Q-54 208 -36 211 Q0 218 40 210 Q56 207 52 226 L49 263 Q46 278 20 271 L2 288',11,null,'#b76e62df')
 c.translate(12,122)
 const pulse=1+.065*Math.max(0,Math.sin(time*.0075))**6
 c.scale(pulse,pulse)
 vessel(c,'M-6 -20 Q-21 -49 5 -52 Q18 -55 13 -26',11)
 vessel(c,'M-3 -8 Q-3 -35 22 -36 L32 -38',9,true)
 tissue(c,'M-25 -12 Q-33 -37 -10 -28 Q4 -19 16 -24 C42 -21 40 13 30 37 Q-35 25 -25 -12Z',-30,-24,59,55,'#ff8074','#951735')
 vessel(c,'M-19 -15 Q10 -8 14 7 L26 32 M10 0 L25 -6 M17 14 L5 18 M-5 -10 L-12 8',2.3)
 vessel(c,'M22 26 Q8 5 7 -12 L15 -22 M10 4 L-4 8',1.8,true)
 c.restore()
}
