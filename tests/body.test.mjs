import test from 'node:test'
import assert from 'node:assert/strict'
import {sample,spread} from '../body.js'
import {renderXray} from '../xray.js'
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
 let ellipses=0
 const c=new Proxy({},{get:(o,k)=>o[k]??(()=>{if(k==='ellipse')ellipses++;return {addColorStop(){}}})})
 renderXray(c,{pose,organs,mirror,rect:{x:0,y:0,width:450,height:800},now:325})
 return ellipses
 }
 const p=sample(450/800)
 assert.ok(gradients(true,true,p)>gradients(false,true,p))
 assert.equal(gradients(true,true,p),gradients(true,false,p))
 p[23].visibility=.1
 assert.equal(gradients(true,false,p),0)
})
