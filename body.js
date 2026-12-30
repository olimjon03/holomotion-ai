import {overlayPoint,clamp} from './core.js'
import {renderBoneVolumes} from './anatomy3d.js'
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
export function body(c,pose,r,m,wire,handRoots){
 const p=pose.map(v=>v&&!(v.visibility<.45)?overlayPoint(v,r,m):null)
 if(![11,12,23,24].every(i=>p[i]))return
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
 const a=mid(p[11],p[12]),b=mid(p[23],p[24])
 const L=Math.hypot(a.x-b.x,a.y-b.y)
 if(L<10)return
 const bones=[]
 function bone(a,b,r){if(a&&b)bones.push({a,b,r:r*L})}
 c.save()
 c.translate(a.x,a.y);c.rotate(Math.atan2(a.x-b.x,b.y-a.y));c.scale(L,L)
 c.globalCompositeOperation='lighter'
 function line(points,width){
 const path=new Path2D(points)
 for(const [k,color] of [[2,'#4ecfff22'],[1,'#b5eaffaa'],[.48,'#438bcc55']]){
 c.strokeStyle=color;c.lineWidth=width*k;c.stroke(path)}
 }
 for(let j=0;j<24;j++){
 const y=j*.048-.15,w=.028+j*.0009
 line('M-'+w+' '+y+' q'+w+' .012 '+2*w+' 0',.033)
 }
 for(const s of [-1,1]){
 c.save();c.scale(s,1)
 line('M0 .07 Q.16 -.025 .36 .005',.035)
 for(let j=0;j<12;j++){
 const y=.015+j*.046,w=.19+.14*Math.sin(j*.205),end=.032+Math.max(0,j-6)*.032
 line('M.02 '+y+' C'+w+' '+(y-.09)+' '+(w*1.42)+' '+(y+.105)+' '+end+' '+(y+.126),.017)
 }
 line('M.035 .89 C.38 .64 .34 .87 .235 1.005 Q.13 1.19 .015 1.08 Z',.055)
 line('M.04 .93 Q.14 .99 .22 .99',.06)
 c.restore()
 }
 line('M0 .045 V.39',.045)
 c.restore()
 for(const i of [0,1]){
 const at=j=>p[j+i]
 bone(at(11),at(13),.051);bone(at(23),at(25),.067)
 for(const [j,k] of [[13,15],[25,27]]){
 const u=at(j),v=at(k);if(!u||!v)continue
 const angle=Math.atan2(v.y-u.y,v.x-u.x)
 for(const s of [-1,1]){
 const shift=q=>({x:q.x-Math.sin(angle)*L*.022*s,y:q.y+Math.cos(angle)*L*.022*s})
 bone(shift(u),shift(v),j===25&&s===1?.046:.026)
 }}
 bone(at(27),at(29),.042);bone(at(29),at(31),.039)
 const wrist=at(15),elbow=at(13)
 if(wrist&&elbow&&!handRoots.some(q=>q&&Math.hypot(q.x-wrist.x,q.y-wrist.y)<L*.2)){
 for(let j=-2;j<=2;j++){
 const t=Math.atan2(wrist.y-elbow.y,wrist.x-elbow.x)+j*.18
 let prev=wrist
 for(const d of [.126,.19,.24-Math.abs(j)*.018]){
 const next={x:wrist.x+L*d*Math.cos(t),y:wrist.y+L*d*Math.sin(t)}
 bone(prev,next,.012);prev=next
 }}}
 }
 renderBoneVolumes(c,bones,wire)
}
