import {clamp} from './core.js'
import {projectAnatomy} from './anatomy3d.js'

// A short hold spans a missed detection. Discard the track after a longer gap.
export function headFilter(){
 let prev,seen=-Infinity
 return (next,now)=>{
  const dt=now-seen
  if(!next)return dt<115?prev:null
  if(!prev||dt>180){seen=now;return prev=next}
  const delta=Math.hypot(next.origin.x-prev.origin.x,next.origin.y-prev.origin.y)/prev.h
  if(delta>1.2||Math.abs(next.h/prev.h-1)>.55){
   if(dt<80)return prev
   seen=now;return prev=next
  }
  const a=clamp(1-Math.exp(-dt/65)+2.6*delta,.22,1)
  const mix=(x,y,t=a)=>x+(y-x)*t
  const smoothed={...next}
  for(const key of ['w','h','pitch','eyeY','jaw','yaw']){
   smoothed[key]=mix(prev[key],next[key],key==='yaw'?Math.min(1,a+Math.abs(next.yaw-prev.yaw)*.8):a)
  }
  smoothed.origin={x:mix(prev.origin.x,next.origin.x),y:mix(prev.origin.y,next.origin.y)}
  const angle=Math.atan2(mix(prev.u.y,next.u.y),mix(prev.u.x,next.u.x))
  smoothed.u={x:Math.cos(angle),y:Math.sin(angle)}
  smoothed.v={x:-smoothed.u.y,y:smoothed.u.x}
  smoothed.roll=angle*180/Math.PI
  seen=now;return prev=smoothed
 }
}

// Two closed hemispheres with a deep midline and a longer posterior vault.
// Texture coordinates stay attached to the geometry as the head rotates.
const vertices=[],triangles=[]
for(const side of [-1,1]){
 const start=vertices.length,cols=20,rows=10
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
  const lat=Math.PI*(i/rows-.5),lon=2*Math.PI*j/cols
  const y=Math.sin(lat),x=Math.cos(lat)*Math.sin(lon),z=Math.cos(lat)*Math.cos(lon)
  const fold=1+.025*Math.sin(11*lon+4*y)*Math.cos(14*lat+3*x)
  const p=[side*(.213+.21*x*fold),.098+.253*y*fold-.035*z,-.17+.50*z*fold]
  const u=505+side*(85+72*Math.sin(lon+.08)*Math.cos(lat))
  const v=145+106*y
  vertices.push({p,u,v})
  if(i&&j){
   const k=start+i*(cols+1)+j
   triangles.push([k-cols-2,k-cols-1,k],[k-cols-2,k,k-1])
  }
 }
}
export function renderBrain(c,f,img){
 const points=vertices.map(({p})=>projectAnatomy(p,f))
 const faces=[]
 for(const ids of triangles){
  const [a,b,d]=ids.map(k=>points[k])
  const area=(b.x-a.x)*(d.y-a.y)-(d.x-a.x)*(b.y-a.y)
  const side=vertices[ids[0]].p[0]<0?-1:1
  if(area*side<.04)continue
  faces.push({ids,z:a.z+b.z+d.z})
 }
 faces.sort((a,b)=>a.z-b.z)
 for(const {ids} of faces){
  const [a,b,d]=ids.map(k=>points[k]),[t,s,r]=ids.map(k=>vertices[k])
  const du=s.u-t.u,dv=s.v-t.v,eu=r.u-t.u,ev=r.v-t.v,det=du*ev-eu*dv
  if(Math.abs(det)<.01)continue
  const A=((b.x-a.x)*ev-(d.x-a.x)*dv)/det,B=((b.y-a.y)*ev-(d.y-a.y)*dv)/det
  const C=((d.x-a.x)*du-(b.x-a.x)*eu)/det,D=((d.y-a.y)*du-(b.y-a.y)*eu)/det
  const x=(a.x+b.x+d.x)/3,y=(a.y+b.y+d.y)/3
  c.save();c.beginPath()
  for(const q of [a,b,d]){
   const k=1+.85/Math.max(1,Math.hypot(q.x-x,q.y-y))
   c.lineTo(x+(q.x-x)*k,y+(q.y-y)*k)
  }
  c.closePath();c.clip()
  c.transform(A,B,C,D,a.x-A*t.u-C*t.v,a.y-B*t.u-D*t.v)
  c.drawImage(img,300,0,410,350,300,0,410,350)
  c.restore()
 }
}
