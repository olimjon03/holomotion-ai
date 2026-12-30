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
test('face and hand alone show brain and a separate torso even with a scan window',()=>{
 for(const organs of [true,false]){
 let panel=0, gradients=0
 const c=new Proxy({},{get:(o,k)=>o[k]??((...args)=>{
 if(k==='fillText'&&args[0]==='SIMULATION')panel++
 if(k==='createLinearGradient')gradients++
 for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n))
 return {width:42,addColorStop(){}}
 })})
 const result=renderXray(c,{...demoXray(),organs,rect:{x:0,y:0,width:640,height:480},mirror:true,scan:{x:.5,y:.5,size:.5}})
 assert.equal(result.faces,1)
 assert.equal(panel,organs?1:0)
 assert.equal(gradients>5,organs)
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
