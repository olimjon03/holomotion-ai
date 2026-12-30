import {body,faceBrain,anatomyInset} from './body.js'
import {overlayPoint,clamp,distance} from './core.js';
import {renderSkullVolume,renderBoneVolumes} from './anatomy3d.js';

const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const add=(p,u,n)=>({x:p.x+u.x*n,y:p.y+u.y*n});
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
const valid=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
export const fingerChains=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20]];

// All geometry is computed from image-space landmarks, not an anatomical scan.
export function skullFrame(face,rect,mirror=false){
 const get=i=>overlayPoint(face?.[i],rect,mirror);
 const [a,b,c,d,top,bottom,l,r,nose]=[33,133,362,263,10,152,234,454,1].map(get);
 if(![a,b,c,d,top,bottom,l,r,nose].every(valid))return null;
 let left=mid(a,b),right=mid(c,d);if(mirror)[left,right]=[right,left];
 const eyeDist=distance(left,right);if(eyeDist<3)return null;
 const u={x:(right.x-left.x)/eyeDist,y:(right.y-left.y)/eyeDist};
 let v={x:-u.y,y:u.x};if(dot(sub(bottom,top),v)<0)v={x:-v.x,y:-v.y};
 const h=dot(sub(bottom,top),v),w=Math.abs(dot(sub(r,l),u));
 if(h<8||w<8)return null;
 const eyeMid=mid(left,right);
 // Center horizontally around the eyes; nose offset gives a restrained perspective cue.
 const origin=add(eyeMid,v,dot(sub(top,eyeMid),v));
 const noseShift=clamp(dot(sub(nose,eyeMid),u)/w,-.26,.26);
 const eyeY=dot(sub(eyeMid,origin),v)/h;
 const mouthA=get(13),mouthB=get(14);
 const jaw=valid(mouthA)&&valid(mouthB)?clamp(distance(mouthA,mouthB)/h*4,0,.22):0;
 const z=i=>Number.isFinite(face?.[i]?.z)?face[i].z:null;
 const lz=z(234),rz=z(454),tz=z(10),bz=z(152);
 const yaw=clamp(noseShift*3.4+(lz!==null&&rz!==null?(mirror?-1:1)*(lz-rz)*rect.width/w*.55:0),-.93,.93);
 const pitch=clamp(tz!==null&&bz!==null?(tz-bz)*rect.width/h*.56:0,-.58,.58);
 return {origin,u,v,w,h,eyeY,eyeSpan:eyeDist/w,noseShift,jaw,yaw,pitch,roll:Math.atan2(u.y,u.x)*180/Math.PI};
}
export function skullPoint(f,x,y){return add(add(f.origin,f.u,x*f.w),f.v,y*f.h)}
export function handBones(hand,rect,mirror=false){
 if(!Array.isArray(hand)||hand.length!==21)return [];
 if(hand.some(x=>!valid(x)))return [];const p=hand.map(x=>({...overlayPoint(x,rect,mirror),z:Number.isFinite(x.z)?-x.z*rect.width:0}));if(!p.every(valid))return [];
 const palm=distance(p[0],p[9]);if(palm<4)return [];
 return fingerChains.flatMap((chain,f)=>chain.slice(1).flatMap((end,i)=>{
  const a=p[chain[i]],b=p[end],length=distance(a,b);if(length<1)return [];
  const factor=f===0?.074:f===4?.055:.067;
  return [{a,b,r:Math.min(palm*factor*(1-i*.13),length*.24),finger:f,segment:i}];
 }));
}
export function trackingBounds(points,pad=10){
 const p=points.filter(valid);if(!p.length)return null;
 const xs=p.map(q=>q.x),ys=p.map(q=>q.y),x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;
 return {x,y,w:Math.max(...xs)-x+pad,h:Math.max(...ys)-y+pad};
}
function frame(ctx,b,caption){
 if(!b)return;ctx.save();ctx.strokeStyle='#d2c2ff90';ctx.lineWidth=1;ctx.setLineDash([2,5]);ctx.strokeRect(b.x,b.y,b.w,b.h);ctx.setLineDash([]);
 const k=Math.min(15,b.w*.16,b.h*.16);ctx.strokeStyle='#e4d7ff';ctx.lineWidth=2;
 for(const [x,y,sx,sy] of [[b.x,b.y,1,1],[b.x+b.w,b.y,-1,1],[b.x,b.y+b.h,1,-1],[b.x+b.w,b.y+b.h,-1,-1]]){
  ctx.beginPath();ctx.moveTo(x,y+sy*k);ctx.lineTo(x,y);ctx.lineTo(x+sx*k,y);ctx.stroke();
 }
 ctx.font='10px ui-monospace, monospace';ctx.textAlign='left';const tx=b.x+5,ty=b.y+15;ctx.fillStyle='#100b24c9';ctx.fillRect(tx-3,ty-11,ctx.measureText(caption).width+7,15);ctx.fillStyle='#f0e7ff';ctx.fillText(caption,tx,ty);
 ctx.restore();
}
export function scanBounds(rect,scan={x:.5,y:.5,size:.64}){
 if(!rect||![rect.x,rect.y,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return null;
 const size=clamp(Number.isFinite(scan.size)?scan.size:.64,.20,1),w=Math.min(rect.width,rect.height*1.02)*size,h=rect.height*size;
 const x=rect.x+clamp(Number.isFinite(scan.x)?scan.x:.5,0,1)*rect.width-w/2,y=rect.y+clamp(Number.isFinite(scan.y)?scan.y:.5,0,1)*rect.height-h/2;
 return {x:clamp(x,rect.x,rect.x+rect.width-w),y:clamp(y,rect.y,rect.y+rect.height-h),w,h};
}
export function scanPosition(p,rect,w,h){
 if(!p||!rect||rect.width<=0||rect.height<=0)return null;
 return {x:clamp((p.x*w-rect.x)/rect.width),y:clamp((p.y*h-rect.y)/rect.height)};
}
function markers(ctx,face,rect,mirror){
 ctx.lineWidth=.7;ctx.strokeStyle='#dfd9f28c';
 for(const i of [10,33,133,263,362,1,61,291,152]){
  const p=overlayPoint(face[i],rect,mirror);if(!p)continue;ctx.strokeRect(p.x-2,p.y-2,4,4);
 }
}
function aperture(ctx,b,caption,now){
 frame(ctx,b,caption);
 ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();
 ctx.strokeStyle='#d9d2ff52';ctx.lineWidth=.6;
 for(let x=b.x+12;x<b.x+b.w;x+=12){ctx.beginPath();ctx.moveTo(x,b.y);ctx.lineTo(x,b.y+4);ctx.moveTo(x,b.y+b.h);ctx.lineTo(x,b.y+b.h-4);ctx.stroke()}
 for(let y=b.y+12;y<b.y+b.h;y+=12){ctx.beginPath();ctx.moveTo(b.x,y);ctx.lineTo(b.x+4,y);ctx.moveTo(b.x+b.w,y);ctx.lineTo(b.x+b.w-4,y);ctx.stroke()}
 const sy=b.y+(now%2400)/2400*b.h;
 const g=ctx.createLinearGradient(0,sy-12,0,sy+12);g.addColorStop(0,'#a8b2ff00');g.addColorStop(.5,'#b8b7ff18');g.addColorStop(1,'#a8b2ff00');ctx.fillStyle=g;ctx.fillRect(b.x,sy-12,b.w,24);
 ctx.strokeStyle='#e8e0ff80';ctx.beginPath();ctx.moveTo(b.x,sy);ctx.lineTo(b.x+b.w,sy);ctx.stroke();ctx.restore();
}
export function renderXray(ctx,{organs=true,insetTitle='SIMULATION',pose=[],faces=[],hands=[],rect,mirror=false,opacity=.85,showFrame=true,showFace=true,showHands=true,demo=false,scan=null,selected=0,wire=true,now=0}={}){
 if(!rect)return {faces:0,hands:0};let count={faces:0,hands:0},first=null;
 const boxes=(Array.isArray(scan)?scan:scan?[scan]:[]).map(v=>scanBounds(rect,v)).filter(Boolean)
 const b=boxes[selected]||boxes[0];
 ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.width,rect.height);ctx.clip();
 if(showFace&&showFrame&&b)for(const f of faces)markers(ctx,f,rect,mirror);
 ctx.save();if(b){ctx.beginPath();for(const box of boxes)ctx.rect(box.x,box.y,box.w,box.h);ctx.clip()}
 ctx.globalAlpha=clamp(opacity,.15,1);
 if([11,12].every(i=>pose[i]&&!(pose[i].visibility<.45))){
 ctx.save();ctx.fillStyle='#00102177';ctx.fillRect(rect.x,rect.y,rect.width,rect.height);ctx.restore()
 if(body(ctx,pose,rect,mirror,wire,hands.map(h=>overlayPoint(h[0],rect,mirror)),organs,now,showFace&&!faces.length,showHands))count.faces++
 }
 if(showFace)for(const f of faces){const base=skullFrame(f,rect,mirror);if(!base)continue;first??=base;renderSkullVolume(ctx,base,{wire});if(organs)faceBrain(ctx,base);count.faces++;if(showFrame&&!b){const corners=[[-.65,-.24],[.65,-.24],[-.65,1.12+base.jaw],[.65,1.12+base.jaw]].map(([x,y])=>skullPoint(base,x,y));frame(ctx,trackingBounds(corners,6),demo?'DEMO · SKULL':'SKULL · TILT '+Math.round(base.roll)+'°')}}
 if(showHands)for(const h of hands){const bones=handBones(h,rect,mirror);if(!bones.length)continue;renderBoneVolumes(ctx,bones,wire)
 if(organs){
 ctx.save();ctx.lineCap='round'
 for(const chain of fingerChains){
 const points=chain.map(i=>overlayPoint(h[i],rect,mirror))
 if(!points.every(valid))continue
 const width=Math.max(.85,distance(points[0],points[1])*.016)
 for(const sign of [-1,1]){
 ctx.beginPath();ctx.strokeStyle=sign<0?'#68caff':'#ff656c';ctx.lineWidth=width
 points.forEach((p,i)=>i?ctx.lineTo(p.x+sign*width,p.y):ctx.moveTo(p.x+sign*width,p.y))
 ctx.stroke()
 }
 }
 ctx.restore()
 }
 count.hands++;if(showFrame&&!b)frame(ctx,trackingBounds(h.map(p=>overlayPoint(p,rect,mirror)),10),demo?'DEMO · HAND':'HAND · 21 POINTS')}
 ctx.restore();
 if(showFrame)boxes.forEach((box,i)=>{
 if(box===b)aperture(ctx,box,'◆ '+(i+1)+(box.w>120?' · SIMULATION':''),now)
 else frame(ctx,box,String(i+1))
 })
 const visible=i=>pose[i]&&!(pose[i].visibility<.45)&&pose[i].y<1&&pose[i].y>=0
 if(!demo&&organs&&(first||(visible(11)&&visible(12)))&&(![11,12,23,24].every(visible)||first?.h>rect.height*.32)){
 anatomyInset(ctx,rect,now,insetTitle)
 }
 ctx.restore();return count;
}
// Explicitly synthetic, sparse landmarks for a no-camera demonstration.
export function demoXray(pointer={x:.65,y:.5},aspect=1.6,turn=0){
 const a=clamp(aspect,.55,3),face=[],headX=.40,headY=.49,sx=.30/a,sy=.32;
 const set=(i,x,y)=>face[i]={x:headX+(x*Math.cos(turn)+(i===1?.32:0)*Math.sin(turn))*sx,y:headY+y*sy,z:-x*Math.sin(turn)*sx};
 [[33,-.38,-.19],[133,-.12,-.19],[362,.12,-.19],[263,.38,-.19],[10,0,-.53],[152,0,.53],[234,-.5,.02],[454,.5,.02],[1,0,.06],[13,0,.27],[14,0,.29]].forEach(p=>set(...p));
 const px=clamp(pointer.x,.63,.83),py=clamp(pointer.y,.30,.65),hand=[],hw=.35/a,hh=.37;
 const coords=[[0,.47],[-.19,.23],[-.36,.10],[-.48,-.01],[-.55,-.12],[-.31,.01],[-.34,-.24],[-.35,-.42],[-.36,-.55],[-.10,-.03],[-.12,-.33],[-.12,-.51],[-.12,-.65],[.13,-.01],[.15,-.27],[.15,-.44],[.15,-.56],[.32,.06],[.38,-.13],[.40,-.28],[.41,-.39]];
 coords.forEach(([x,y],i)=>{hand[i]={x:px+x*hw,y:py+y*hh}});return {faces:[face],hands:[hand]};
}

