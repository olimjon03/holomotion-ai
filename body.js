import {overlayPoint,clamp} from './core.js'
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
function skull(c,l,r,L){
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
 c.restore()
}
function thorax(c,organs,time,side,partial){
 if(partial){c.beginPath();c.rect(-160,-60,320,265);c.clip()}
 ink(c,'M-34 -50 Q-31 -15 -107 -9 Q-139 -4 -115 87 C-90 190 -78 173 -101 263 Q-106 333 0 340 Q106 333 101 263 C78 173 90 190 115 87 Q139 -4 107 -9 Q31 -15 34 -50Z',2,'#428eb733','#93d8ff4a')
 if(organs){
 const breath=Math.sin(time*.0015)
 c.save();c.scale(1,1+.018*breath)
 sides(c,()=>{
 ink(c,'M18 8 C58 -21 114 71 94 176 Q62 148 23 163 C4 138 14 92 17 73Z',2,'#001326da','#68c1e78a')
 for(let j=0;j<8;j++){
 const y=29+j*16,x=46+37*Math.sin(j*.32)
 ink(c,`M0 55 Q32 76 ${x} ${y} M32 75 Q49 93 ${x-8} ${y+10}`,2,null,'#96d1ea54')
 }
 ink(c,'M20 166 Q62 148 94 177',4,null,'#c3e8ff75')
 })
 c.restore()
 for(let i=0;i<14;i++)ring(c,0,-31+i*6,8,2,'#00324955','#9fdfff55')
 c.save();c.scale(side,1)
 ink(c,'M-5 104 C-29 38 32 39 26 82 L26 167',13,null,'#b8e4ff54')
 c.translate(13,124)
 const beat=1+.04*Math.pow(Math.max(0,Math.sin(time*.0075)),6)
 c.scale(beat,beat)
 ink(c,'M-30 0 C-34 -36 -4 -40 18 -26 C40 -12 48 21 34 35 Q-35 35 -30 0Z',2,'#b2dcf28a')
 ink(c,'M-9 -24 Q15 -6 16 24 M-3 -13 L24 0',2,null,'#def6ff76')
 c.restore()
 }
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
}
export function body(c,pose,r,m,wire,handRoots,organs=true,time=0,head=true,hands=true){
 const p=pose.map(v=>v&&!(v.visibility<.45)?overlayPoint(v,r,m):null)
 if(!p[11]||!p[12])return false
 const a=mid(p[11],p[12])
 const partial=!p[23]||!p[24]
 const dx=p[12].x-p[11].x,dy=p[12].y-p[11].y
 const scale=Math.sign(dx||1)*300/220
 const b=partial?{x:a.x-dy*scale,y:a.y+dx*scale}:mid(p[23],p[24])
 const L=dist(a,b)
 if(!Number.isFinite(L)||L<10)return false
 if(partial)for(const i of [23,24,25,26,27,28,29,30,31,32])p[i]=null
 const k=L/300
 c.save();c.lineJoin=c.lineCap='round'
 c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(a.x-b.x,b.y-a.y))
 c.scale(k*clamp(dist(p[11],p[12])/(220*k),.35,1.45),k)
 thorax(c,organs,time,p[11].x>p[12].x?1:-1,partial)
 c.restore()
 function bone(u,v,w,offset=0){
 if(!u||!v||dist(u,v)<.5)return
 c.save();c.translate(u.x,u.y);c.rotate(Math.atan2(v.y-u.y,v.x-u.x)-Math.PI/2)
 c.scale(k,k);c.translate(offset,0)
 const h=dist(u,v)/k
 if(w>=7){c.strokeStyle='#5598bd33';c.lineWidth=w*3.5;c.beginPath();c.moveTo(0,0);c.lineTo(0,h);c.stroke()}
 const g=c.createLinearGradient(-1,0,1,0)
 for(const [t,col] of [[0,'#87caff66'],[.24,'#e3ffffcc'],[.38,'#8cceee88'],[.5,'#5685a688'],[.76,'#caf6ffcc'],[1,'#91ccff63']])g.addColorStop(t,col)
 c.scale(w,h)
 const d='M0 .018 C-1.9 .003 -.45 .13 -.5 .45 S-1.9 .99 0 .982 C1.9 .99 .55 .76 .48 .45 S1.9 .003 0 .018Z'
 ink(c,d,0,g)
 c.scale(1/w,1/h)
 for(const y of [.073*h,.927*h])ring(c,0,y,w*.83,Math.min(w,h*.055),'#ccedff55')
 if(wire)for(let j=2;j<9;j++)ring(c,0,h*j/10,w*.6,1,'transparent','#c5f3ff55')
 c.restore()
 }
 const hasHead=head&&p[7]&&p[8]
 if(hasHead){bone(mid(p[7],p[8]),a,10);skull(c,p[7],p[8],L)}
 for(let i=0;i<2;i++){
 const at=n=>p[n+i],w=at(15),e=at(13),ank=at(27),toe=at(31)
 bone(at(11),e,14);bone(e,w,7,-7);bone(e,w,6,7)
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
 if(hands&&w&&e&&!handRoots.some(q=>q&&dist(q,w)<L*.2)){
 const guide=at(19)||w,base=at(19)?w:e
 digits(w,Math.atan2(guide.y-base.y,guide.x-base.x),L*.31,false)
 }
 }
 c.restore();return !!hasHead
}
