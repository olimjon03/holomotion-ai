import test from 'node:test';
import assert from 'node:assert/strict';
import {skullFrame,skullPoint,handBones,trackingBounds,demoXray,renderXray} from '../xray.js';
const rect={x:40,y:20,width:640,height:400};
const d=demoXray();
test('skull geometry follows face translation and mirroring',()=>{
 const a=skullFrame(d.faces[0],rect,false),b=skullFrame(d.faces[0],rect,true);
 assert.ok(a&&b);assert.ok(Math.abs(a.w-b.w)<1e-6);assert.ok(Math.abs(a.h-b.h)<1e-6);
 assert.ok(Math.abs(a.origin.x+b.origin.x-(2*rect.x+rect.width))<1e-6);
 assert.ok(skullPoint(a,0,1).y>a.origin.y);assert.equal(skullFrame([],rect),null);
 const shifted=d.faces[0].map(p=>p?{...p,x:p.x+.1,y:p.y+.1}:p);
 const c=skullFrame(shifted,rect);
 assert.ok(Math.abs(c.origin.x-a.origin.x-64)<1e-6);assert.ok(Math.abs(c.origin.y-a.origin.y-40)<1e-6);
});
test('articulated hand bones follow each of 20 joints',()=>{
 const bones=handBones(d.hands[0],rect),mirrored=handBones(d.hands[0],rect,true);
 assert.equal(bones.length,20);assert.equal(mirrored.length,20);assert.ok(bones.every(b=>b.r>0));
 assert.ok(Math.abs(bones[5].b.x+mirrored[5].b.x-(2*rect.x+rect.width))<1e-6);
 assert.deepEqual(handBones([],rect),[]);assert.deepEqual(handBones(Array(21).fill({x:0,y:0}),rect),[]);
});
test('tracking bounds pad actual points and ignore invalid coordinates',()=>{
 assert.deepEqual(trackingBounds([{x:10,y:20},{x:30,y:40},{x:NaN,y:1}],5),{x:5,y:15,w:30,h:30});
 assert.equal(trackingBounds([]),null);
});
test('synthetic rendering exercises both shapes without camera, honors toggles',()=>{
 const calls=[];const ctx=new Proxy({}, {get:(t,k)=>k==='createLinearGradient'?()=>({addColorStop(){}}):k==='measureText'?s=>({width:s.length*6}):(...args)=>{assert.ok(args.every(x=>typeof x!=='number'||Number.isFinite(x)),String(k));calls.push(k)}});
 assert.deepEqual(renderXray(ctx,{...d,rect,demo:true}),{faces:1,hands:1});
 assert.ok(calls.includes('bezierCurveTo'));assert.ok(calls.includes('strokeRect'));
 assert.deepEqual(renderXray(ctx,{...d,rect,showFace:false,showHands:false}),{faces:0,hands:0});
 assert.deepEqual(renderXray(ctx,{rect,faces:[[]],hands:[[]]}),{faces:0,hands:0});
});
