const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)
const mix=(a,b,t)=>a+(b-a)*t
// Thresholds are fractions of shoulder span, not fixed screen pixels.
export function poseFilter(){
 let last=[],suspect=false,time=-Infinity,seen=-Infinity,hipWeight=0
 const good=[]
 return (raw,now,aspect=1)=>{
 const dt=Math.max(1,now-time)
 time=now
 const shoulders=[11,12].filter(i=>valid(raw[i])&&(raw[i].visibility??1)>.32)
 // Keep the chest attached to the visible shoulder during short occlusions.
 if(shoulders.length===1&&last.fit&&now-seen<350){
  const i=shoulders[0]
  const dx=raw[i].x-last[i].x,dy=raw[i].y-last[i].y
  if(Math.hypot(dx*aspect,dy)<last.fit.width*.00035){
   const held=last.map(p=>valid(p)?{...p,x:p.x+dx,y:p.y+dy}:p)
   held.fit={...last.fit,x:last.fit.x+dx*aspect*1000,y:last.fit.y+dy*1000}
   held.hipWeight=last.hipWeight
   return held
  }
 }
 const tracked=shoulders.length===2
 // A slow but valid camera frame is different from an absent detection.
 if(now-seen>(tracked?550:180)){last=[];good.length=0;hipWeight=0;suspect=false}
 if(!tracked)return last
 seen=now
 const span=Math.max(.06,Math.hypot((raw[11].x-raw[12].x)*aspect,raw[11].y-raw[12].y))
 if(last.fit){
  const shift=i=>Math.hypot((raw[i].x-last[i].x)*aspect,raw[i].y-last[i].y)*1000/last.fit.width
  const jump=Math.abs(shift(11)-shift(12))>.16||Math.abs(span*1000/last.fit.width-1)>.24
  if(jump&&!suspect){suspect=true;return last}
  suspect=false
 }
 const filtered=raw.map((v,i)=>{
 const old=last[i],core=[11,12,23,24].includes(i)
 const confident=valid(v)&&(v.visibility??1)>=(old&&old.visibility>=.45?.34:.5)
 if(!confident&&core&&old&&now-good[i]<145)return old
 if(!confident&&i>=13&&i<=16&&old?.visibility>=.45&&now-good[i]<220)return old
 if(!confident)return v&&{...v,visibility:0}
 good[i]=now
 const next={...v,visibility:Math.max(.5,v.visibility??1)}
 if(!old||old.visibility<.45)return next
 const delta=Math.hypot((v.x-old.x)*aspect,v.y-old.y)/span
 const tau=core?195:105
 const alpha=delta<(core?.012:.009)?0:1-Math.exp(-Math.min(95,dt)/tau-10*Math.max(0,delta-.025))
 next.x=mix(old.x,v.x,alpha);next.y=mix(old.y,v.y,alpha)
 return next
 })
 if(![11,12].every(i=>filtered[i]?.visibility>=.45))return last
 const hips=[23,24].every(i=>filtered[i]?.visibility>=.45&&filtered[i].y<1.04)
 hipWeight=mix(hipWeight,hips?1:0,1-Math.exp(-dt/220))
 filtered.hipWeight=hipWeight
 const points=filtered.map(p=>p&&p.visibility>=.45?{x:p.x*aspect*1000,y:p.y*1000}:null)
 if(!hips)points[23]=points[24]=null
 const measured=torsoFit(points,hipWeight)
 if(measured){
 // Estimate torso rotation independently from translation. Detector depth
 // is noisier than screen coordinates, especially on a frontal pose.
 const depth=(filtered[12].z||0)-(filtered[11].z||0)
 measured.yaw=Math.max(-.95,Math.min(.95,Math.atan2(depth*aspect*1000,measured.width)))
 const prev=last.fit
 if(prev){
 const motion=Math.hypot(measured.x-prev.x,measured.y-prev.y)/measured.width
 const ease=1-Math.exp(-Math.min(dt,100)/245-6*motion)
 // Cancel alternating depth errors before applying the angular dead band.
 const currentYaw=measured.yaw
 measured.yaw=(currentYaw+(prev.rawYaw??prev.yaw))*.5
 measured.rawYaw=currentYaw
 const dyaw=measured.yaw-prev.yaw
 const gain=1-Math.exp(-dt/225-2.5*Math.max(0,Math.abs(dyaw)-.14))
 measured.yaw=prev.yaw+Math.sign(dyaw)*Math.max(0,Math.abs(dyaw)-.038)*gain
 // When turning, screen-space shoulder width shrinks but spine length does not.
 // Calibrate height using visible hips and retain that ratio through occlusion.
 const follow=motion<.009?0:1-Math.exp(-Math.min(dt,100)/140-20*Math.max(0,motion-.018))
 measured.x=mix(prev.x,measured.x,follow)
 measured.y=mix(prev.y,measured.y,follow)
 const zoom=Math.min(1,ease+Math.abs(measured.width/prev.width-1)*2)
 if(Math.abs(measured.width-prev.width)<prev.width*.014)measured.width=prev.width
 measured.width=mix(prev.width,measured.width,zoom)
 const span3d=measured.width/Math.cos(measured.yaw)
 const ratio=prev.ratio??prev.length/prev.width
 const estimate=span3d*ratio
 if(hips){
  const pelvis=Math.hypot((points[23].x+points[24].x)/2-measured.x,(points[23].y+points[24].y)/2-measured.y)
  const bounded=Math.max(.9*span3d,Math.min(2*span3d,pelvis))
  measured.length=mix(estimate,bounded,hipWeight)
  measured.ratio=mix(ratio,bounded/span3d,hipWeight*(1-Math.exp(-dt/350)))
 }else{
  measured.ratio=ratio
  measured.length=estimate
 }
 if(Math.abs(measured.length-prev.length)<prev.length*.014)measured.length=prev.length
 measured.length=mix(prev.length,measured.length,zoom)
 const roll=Math.atan2(Math.sin(measured.angle-prev.angle),Math.cos(measured.angle-prev.angle))
 measured.angle=prev.angle+(Math.abs(roll)<.018?0:roll*ease)
 }
 if(!prev)measured.ratio=measured.length*Math.cos(measured.yaw)/measured.width
 filtered.fit=measured
 }
 last=filtered
 return last
 }
}
export function torsoFit(p,weight=1){
 const [l,r]=[p[11],p[12]]
 if(!l||!r)return null
 const dx=r.x-l.x,dy=r.y-l.y,width=Math.hypot(dx,dy)
 if(width<10)return null
 const x=(l.x+r.x)/2,y=(l.y+r.y)/2
 const sign=dx<0?-1:1
 const partial=!p[23]||!p[24]
 const estimate=width*1.25
 const tx=-dy*sign*1.25,ty=dx*sign*1.25
 const vx=partial?tx:mix(tx,(p[23].x+p[24].x)/2-x,weight)
 const vy=partial?ty:mix(ty,(p[23].y+p[24].y)/2-y,weight)
 const length=Math.max(.72*estimate,Math.min(estimate*1.65,Math.hypot(vx,vy)))
 return {x,y,width,length,angle:Math.atan2(-vx,vy),partial}
}
