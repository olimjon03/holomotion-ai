import {test} from 'node:test'
import assert from 'node:assert/strict'
import {maskAlpha,coverSize,backgroundPicker} from '../backgrounds.js'
test('camera matte keeps subject and softens edges',()=>{
 assert.deepEqual([0,.52,1].map(maskAlpha),[0,128,255])
})
test('portrait and landscape photos fill without stretching',()=>{
 assert.deepEqual(coverSize(100,200,400,200),[0,-300,400,800])
 assert.deepEqual(coverSize(200,100,200,400),[-300,0,800,400])
})
test('picker loads segmentation only on demand, composites the person and restores original',async()=>{
 const ids={},draws=[]
 function element(){
  const node={children:[],setAttribute(){},replaceChildren(){this.children=[]},append(...list){this.children.push(...list)}}
  node.getContext=()=>new Proxy({canvas:node,createImageData:()=>({data:new Uint8Array(4)}),drawImage:(...args)=>draws.push(args)}, {get:(obj,k)=>obj[k]??(()=>({addColorStop(){}}))})
  return node
 }
 globalThis.document={createElement:element,getElementById:id=>ids[id]??=element()}
 try{
  let loads=0
  const runtime=async()=>{loads++;return {mp:{ImageSegmenter:{createFromOptions:async()=>({segmentForVideo(input,time,cb){cb({confidenceMasks:[{width:1,height:1,getAsFloat32Array:()=>[1]}]})}})}}}}
  const picker=backgroundPicker(runtime,t=>t[0])
  picker.labels()
  const panel=ids['bg-panel'],v={width:640,height:480},r={x:0,y:0,width:640,height:480},ctx=element().getContext()
  assert.equal(panel.children.length,9)
  picker.update(v,100);assert.equal(loads,0)
  panel.children[2].onclick();picker.update(v,200)
  await new Promise(resolve=>setImmediate(resolve))
  picker.update(v,300);draws.length=0
  assert.equal(picker.draw(ctx,v,r,true),true)
  assert.equal(draws.length,4)
  panel.children[1].onclick();picker.update(v,400)
  assert.equal(picker.draw(ctx,v,r,false),true)
  panel.children[0].onclick()
  assert.equal(picker.draw(ctx,v,r,true),false)
  assert.equal(loads,1)
 }finally{delete globalThis.document}
})
