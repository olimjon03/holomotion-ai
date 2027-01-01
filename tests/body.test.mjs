import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,spread} from '../body.js'
import {renderXray,demoXray} from '../xray.js'
test('pinch drag, expand, shrink, release',()=>{
 const a={x:.3,y:.5},b={x:.6,y:.5}
 const move=(p,k)=>spread(p,600,600,k,.5)
 assert.equal(move([a]).x,.3)
 const {anchor}=move([a,b])
 assert.equal(move([a,{x:1,y:.5}],anchor).size,.9)
 assert.equal(move([a,a],anchor).size,.2)
 assert.equal(move([]),null)
})
globalThis.Path2D=class{constructor(s){assert.doesNotMatch(s,/NaN|Infinity/)}}
for(const width of [360,960])test('simulate body and scan '+width,()=>{
 let strokes=0
 const ctx=new Proxy({},{get:(o,k)=>o[k]??((...args)=>{if(k==='stroke')strokes++;for(const x of args)if(typeof x==='number')assert.ok(Number.isFinite(x));return {width:60,addColorStop(){}}})})
 for(const scan of [null,{x:.4,y:.6,size:.5}]){
 const result=renderXray(ctx,{pose:sample(width/600),rect:{x:0,y:0,width,height:600},demo:true,scan})
 assert.equal(result.faces,1)
 }
 assert.ok(strokes>140)
})
test('chest layer toggles independently, including mirrored poses',()=>{
 function gradients(organs,mirror,pose){
 let gradientCount=0
 const c=new Proxy({},{get:(o,k)=>o[k]??(()=>{if(k==='createLinearGradient')gradientCount++;return {addColorStop(){}}})})
 renderXray(c,{pose,organs,mirror,rect:{x:0,y:0,width:450,height:800},now:325})
 return gradientCount
 }
 const p=sample(450/800)
 assert.ok(gradients(true,true,p)>gradients(false,true,p))
 assert.equal(gradients(true,true,p),gradients(true,false,p))
 p[23].visibility=.1
 assert.ok(gradients(true,false,p)>0)
 p[24]=undefined
 assert.ok(gradients(true,true,p)>0)
 p[11].visibility=.1
 assert.equal(gradients(true,false,p),0)
})
test('live close-up renders chest with both hips out of frame and no face or hands',()=>{
 const pose=[]
 pose[11]={x:.82,y:.41,visibility:.98}
 pose[12]={x:.18,y:.44,visibility:.99}
 let strokes=0
 const c=new Proxy({},{get:(o,k)=>o[k]??((...args)=>{
 if(k==='stroke')strokes++
 for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))
 return {addColorStop(){}}
 })})
 renderXray(c,{pose,rect:{x:12,y:0,width:320,height:560},mirror:true,demo:false})
 assert.ok(strokes>100)
})
test('face and hand alone do not draw a secondary torso panel',()=>{
 for(const [organs,section] of [[true,false],[true,true],[false,false]]){
 let panel=0, gradients=0
 const c=new Proxy({},{get:(o,k)=>o[k]??((...args)=>{
 if(k==='fillText'&&args[0]==='SIMULATION')panel++
 if(k==='createLinearGradient')gradients++
 for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))
 return {width:42,addColorStop(){}}
 })})
 const result=renderXray(c,{...demoXray(),organs,section,rect:{x:0,y:0,width:640,height:480},mirror:true,scan:{x:.5,y:.5,size:.5}})
 assert.equal(result.faces,1)
 assert.equal(panel,0)
 assert.equal(gradients>5,section)
 }
})
test('two overlapping scan windows share one clip and highlight the selected frame',()=>{
 const labels=[],rectangles=[]
 const c=new Proxy({},{get:(o,k)=>o[k]??((...args)=>{
 if(k==='fillText')labels.push(args[0])
 if(k==='rect')rectangles.push(args)
 return {width:40,addColorStop(){}}
 })})
 renderXray(c,{rect:{x:0,y:0,width:600,height:600},demo:true,selected:1,scan:[{x:.4,y:.5,size:.5},{x:.6,y:.5,size:.5}]})
 assert.deepEqual(rectangles.slice(1,3),[[90,150,300,300],[210,150,300,300]])
 assert.ok(labels.includes('1')&&labels.some(t=>t.startsWith('◆ 2')))
})
import {headFilter,renderBrain} from '../head.js'
import {skullFrame} from '../xray.js'
const rect={x:0,y:0,width:800,height:800}
const profile=(angle,mirror=false)=>skullFrame(demoXray(undefined,1,angle).faces[0],rect,mirror)
test('both profiles retain cranial width and mirror correctly',()=>{
 for(const angle of [-1.55,-1,0,1,1.55]){
 const f=profile(angle)
 assert.ok(Math.abs(f.w-profile(0).w)<.1)
 assert.ok(Math.abs(profile(angle,true).yaw+f.yaw)<.01)
 assert.ok(Math.abs(f.yaw-angle)<.01)
 let draws=0
 const ctx=new Proxy({},{get:(_,key)=>(...values)=>{
 if(key==='drawImage')draws++
 if(key==='transform')assert.ok(values.every(Number.isFinite))
 }})
 renderBrain(ctx,f,{})
 assert.ok(draws>100)
 }
})
test('short dropout, jitter, recovery and track expiration',()=>{
 const track=headFilter(),a=profile(0)
 track(a,0)
 assert.equal(track(null,50),a)
 const next=track(profile(.05),66)
 assert.ok(next.yaw>0&&next.yaw<.05)
 assert.equal(track(null,220),null)
 assert.equal(track(a,300),a)
})
import {poseHead} from '../xray.js'
test('a profile with overlapping ears uses depth when the face is lost',()=>{
 const p=[]
 p[7]={x:.5,y:.4,z:-.1};p[8]={x:.5,y:.4,z:.1};p[0]={x:.62,y:.43}
 assert.equal(poseHead(p,rect,false).w,160)
 assert.ok(poseHead(p,rect,true).yaw< -1.4)
})
import {corticalMesh,torsoMesh} from '../cortex.js'
import {facialDetails} from '../anatomy3d.js'
for(const make of [corticalMesh,torsoMesh])test(make.name+' valid at all rotation angles',()=>{
 const {verts,indices}=make()
 assert.ok(verts.every(Number.isFinite))
 assert.ok(indices.every(k=>k<verts.length/4))
 for(let i=0;i<=360;i+=15){
 const a=i*Math.PI/180
 let lo=1,hi=-1
 for(let j=0;j<verts.length;j+=4){
 const x=verts[j]*Math.cos(a)+verts[j+2]*Math.sin(a)
 lo=Math.min(lo,x);hi=Math.max(hi,x)
 }
 assert.ok(hi-lo>.45&&hi<1.1&&lo> -1.1)
 }
})
test('eye section and dental arches render in profile',()=>{
 let ellipses=0
 const ctx=new Proxy({},{get:(_,key)=>(...args)=>{
 if(key==='ellipse')ellipses++
 for(const x of args)if(typeof x==='number')assert.ok(Number.isFinite(x))
 return {addColorStop(){}}
 }})
 for(const section of [false,true])for(const a of [-1.45,0,1.45])facialDetails(ctx,profile(a),section)
 assert.ok(ellipses>30)
})
import {skullSurface} from '../anatomy3d.js'
test('skull has teeth and sockets with optional eyes, valid indices and full rotation clearance',()=>{
 for(const eyes of [true,false]){
 const {verts,indices}=skullSurface(eyes)
 const ids=new Set()
 assert.ok(verts.length/4<65536&&indices.every(i=>i<verts.length/4))
 for(let i=0;i<verts.length;i+=4){
 ids.add(verts[i+3])
 assert.ok(Math.hypot(verts[i],verts[i+1],verts[i+2])<1.099)
 }
 assert.equal(ids.has(17),eyes)
 assert.ok(ids.has(14)&&ids.has(15)&&ids.has(16))
 }
})
import {poseFilter,torsoFit} from '../tracking.js'
import {eyeContours} from '../xray.js'
test('stationary jitter is suppressed while a purposeful move follows promptly',()=>{
 const filter=poseFilter(),seq=[]
 for(let i=0;i<60;i++){
 const p=sample(1)
 p[11].x+=i%2?.003:-.003
 const result=filter(p,50*i,1)
 seq.push(result[11].x)
 }
 const tail=seq.slice(10)
 const jitter=Math.max(...tail)-Math.min(...tail)
 console.log('Filtered shoulder jitter',jitter,'raw 0.006')
 assert.ok(jitter<.003)
 const p=sample(1)
 p[11].x+=.12;p[12].x+=.12
 assert.ok(Math.abs(filter(p,3000)[11].x-p[11].x)<.01)
})
test('brief detection gaps hold the torso, sustained loss clears it',()=>{
 const f=poseFilter(),p=sample(1)
 const a=f(p,0)
 assert.equal(f([],80),a)
 assert.equal(f([],240).length,0)
})
test('torso width follows shoulders and scale matches camera distance',()=>{
 const p=sample(1)
 const q=k=>torsoFit(p.map(v=>({x:v.x*k,y:v.y*k})))
 assert.ok(Math.abs(q(1000).width-228)<.01)
 assert.equal(q(1000).length,2*q(500).length)
})
test('eyelid masks mirror with the camera and tolerate missing points',()=>{
 const p=Array.from({length:478},()=>({x:.2,y:.4}))
 assert.equal(eyeContours(p,rect,false).length,2)
 assert.equal(eyeContours(p,rect,true)[0][0].x,640)
 assert.equal(eyeContours([],rect,false).length,0)
})

import {jawPosition} from '../cortex.js'
test('lip gap moves the lower teeth without stretching the vault',()=>{
 const face=demoXray(undefined,1,0).faces[0]
 face[14]={...face[13],x:face[13].x+.01}
 const closed=skullFrame(face,rect)
 assert.equal(closed.jaw,0)
 face[14].y+=.04
 face[152].y+=.032
 const open=skullFrame(face,rect,true)
 assert.ok(open.jaw>.18&&open.jaw<.32)
 assert.ok(Math.abs(open.h-closed.h)<3)
 assert.ok(Math.abs(jawPosition(-.46,.72,open.jaw)[0]+.46)<1e-6)
 const [y,z]=jawPosition(-.56,.72,open.jaw)
 assert.ok(y<-.67&&z<.72)
})

import {skeletonMesh} from '../skeleton.js'
import {handBones} from '../xray.js'
test('torso fits WebGL index and rotation bounds',()=>{
 const {verts,indices,normals}=skeletonMesh()
 assert.equal(normals.length,verts.length*.75)
 assert.ok(normals.every(Number.isFinite))
 assert.ok(skeletonMesh(true).normals.every(Number.isFinite))
 assert.ok(verts.length/4<65536&&indices.every(i=>i<verts.length/4))
 for(let i=0;i<verts.length;i+=4){
  assert.ok(Math.hypot(verts[i],verts[i+1],verts[i+2])<1.098)
  assert.equal(verts[i+3],18)
 }
})
test('each tracked hand has eight carpals, five metacarpals and fourteen phalanges',()=>{
 for(const mirror of [true,false]){
 const bones=handBones(demoXray().hands[0],rect,mirror)
 assert.equal(bones.length,27)
 assert.equal(bones.filter(b=>b.finger===0).length,3)
 assert.ok(bones.every(b=>b.r>0))
 }
})

test('chest stays steady through depth noise and follows a sustained turn',()=>{
 const filter=poseFilter(),angles=[],centres=[]
 for(let i=0;i<60;i++){
  const p=sample(1)
  p[12].z=i<50?(i%2?.024:-.024):.165
  for(const j of [11,12])p[j].x+=i%2?.002:-.002
  const fit=filter(p,i*55,1).fit
  if(i>=15&&i<50){angles.push(fit.yaw);centres.push(fit.x)}
  if(i===59)assert.ok(fit.yaw>.54)
 }
 const spread=a=>Math.max(...a)-Math.min(...a)
 console.log('Chest jitter in degrees',spread(angles)*180/Math.PI)
 assert.ok(spread(angles)<.025&&spread(centres)<1)
})

test('isolated shoulder glitch does not resize or move the rib cage',()=>{
 const f=poseFilter(),p=sample(1)
 const before=f(p,0)
 const glitch=sample(1)
 glitch[11].x-=.12
 assert.equal(f(glitch,60),before)
 assert.equal(f(p,120).fit.width,before.fit.width)
})
test('valid slow camera frames retain the last stable torso transform',()=>{
 const f=poseFilter()
 const first=f(sample(1),0).fit
 for(let i=1;i<30;i++){
  const p=sample(1)
  p[11].x+=(i%2?1:-1)*.002
  p[12].y+=(i%2?1:-1)*.002
  const next=f(p,i*200).fit
  for(const key of ['x','y','width','length','angle'])assert.ok(Math.abs(next[key]-first[key])<1e-8)
 }
})

test('camera torso keeps the same image through turns without flashing a mesh during load',async()=>{
 const original=globalThis.Image
 let plate
 try{
  globalThis.Image=class {set src(url){if(url.endsWith('/torso.webp'))plate=this}}
  const {body}=await import('../body.js?plate-test')
  const drawn=[]
  const ctx=new Proxy({drawImage:img=>drawn.push(img),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})}, {get:(o,k)=>o[k]??(()=>{})})
  const p=sample(1)
  for(const i of Object.keys(p))if(!['11','12'].includes(i))delete p[i]
  const draw=()=>body(ctx,p,rect,false,false,[],false,0,false,false)
  draw()
  assert.equal(drawn.length,0)
  Object.assign(plate,{complete:true,naturalWidth:1024})
  for(const z of [-.6,-.13,0,.13,.6]){
   p[12].z=z
   draw()
  }
  assert.equal(drawn.length,5)
  assert.ok(drawn.every(img=>img===plate))
 }finally{
  if(original===undefined)delete globalThis.Image
  else globalThis.Image=original
 }
})

test('torso retains calibrated height when hips leave view and shoulders turn',()=>{
 const filter=poseFilter()
 let front,side
 for(let i=0;i<90;i++){
  const p=sample(1)
  if(i<40){
   p[23].y=p[24].y=.575
  }else{
   delete p[23];delete p[24]
   const angle=.8*Math.min(1,(i-40)/20)
   for(const j of [11,12]){
    const offset=p[j].x-.5
    p[j].x=.5+offset*Math.cos(angle)
    p[j].z=offset*Math.sin(angle)
   }
  }
  const result=filter(p,50*i).fit
  if(i===39)front=result
  if(i>=40)assert.ok(Math.abs(result.length/front.length-1)<.09)
  side=result
 }
 assert.ok(side.width<front.width*.75)
})

import {armTargets} from '../body.js'
test('raised hand reconnects to an occluded wrist and elbow on the correct side',()=>{
 const p=[]
 p[11]={x:100,y:200};p[12]={x:400,y:200}
 const hand={x:370,y:95}
 const arms=armTargets(p,[hand],380)
 assert.equal(arms[1].wrist,hand)
 assert.ok(arms[1].elbow.y>200)
 assert.ok(!arms[0].matched)
})
test('wrist match preserves visible elbow and ignores unreachable hands',()=>{
 const p=sample(1)
 const root={x:.64,y:.43}
 const targets=armTargets(p,[root,{x:1.8,y:1.8}],.3)
 assert.equal(targets[1].wrist,root)
 assert.equal(targets[1].elbow,p[14])
 assert.equal(targets[0].wrist,p[15])
})

test('cropped elbows keep both upper arms connected in either camera orientation',()=>{
 for(const sign of [-1,1]){
  const p=[]
  p[11]={x:500+sign*240,y:520}
  p[12]={x:500-sign*240,y:520}
  const targets=armTargets(p,[],600)
  for(const [i,t] of targets.entries()){
   assert.ok(t.elbow.y>720)
   assert.ok((t.elbow.x-p[11+i].x)*(p[11+i].x-500)>0)
  }
 }
})
test('a briefly hidden shoulder follows its partner then expires',()=>{
 const filter=poseFilter(),p=sample(1)
 const start=filter(p,0)
 const q=sample(1)
 q[12].visibility=.1
 q[11].x+=.02
 const held=filter(q,240)
 assert.ok(Math.abs(held.fit.x-start.fit.x-20)<.01)
 assert.equal(held.fit.width,start.fit.width)
 assert.equal(filter(q,400).length,0)
})
