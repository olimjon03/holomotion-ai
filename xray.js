import {overlayPoint,clamp,distance} from './core.js';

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
 return {origin,u,v,w,h,eyeY,eyeSpan:eyeDist/w,noseShift,jaw,roll:Math.atan2(u.y,u.x)*180/Math.PI};
}
export function skullPoint(f,x,y){return add(add(f.origin,f.u,x*f.w),f.v,y*f.h)}
export function handBones(hand,rect,mirror=false){
 if(!Array.isArray(hand)||hand.length!==21)return [];
 const p=hand.map(x=>overlayPoint(x,rect,mirror));if(!p.every(valid))return [];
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
function shape(ctx,points,fill,stroke,width=1){
 ctx.beginPath();
 for(const [op,...p] of points)ctx[op](...p);
 ctx.closePath();ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
const M='moveTo',L='lineTo',C='bezierCurveTo',Q='quadraticCurveTo';
function ellipse(ctx,x,y,rx,ry,fill,stroke,width=1){
 ctx.beginPath();ctx.ellipse(x,y,Math.max(.001,rx),Math.max(.001,ry),0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();
}
function skull(ctx,f){
 ctx.save();ctx.transform(f.u.x*f.w,f.u.y*f.w,f.v.x*f.h,f.v.y*f.h,f.origin.x,f.origin.y);
 const pale='#e9ddff',edge='#bca6ff',shade='#40305e99',light='#c4b0ff39',dark='#150d2cbd',lw=Math.max(.006,1.25/Math.max(f.w,f.h));
 const eyeY=clamp(f.eyeY,.24,.61),s=clamp(f.eyeSpan/2,.12,.36),n=f.noseShift,j=f.jaw;
 // Original layered skull illustration: cranium, zygomatic arches, orbital sockets, maxilla and mandible.
 const g=ctx.createLinearGradient(0,-.1,0,1);g.addColorStop(0,'#c2afff23');g.addColorStop(.45,'#d9c9ff4a');g.addColorStop(1,'#8d6de42b');
 shape(ctx,[[M,-.48,.45],[C,-.59,.13,-.42,-.18,0,-.19],[C,.42,-.18,.59,.13,.48,.45],[C,.51,.58,.43,.65,.31,.66],[Q,.27,.77,.21,.79],[L,-.21,.79],[Q,-.27,.77,-.31,.66],[C,-.43,.65,-.51,.58,-.48,.45]],g,pale,lw*1.5);
 // Cranial seams and soft concentric contour lines.
 ctx.strokeStyle='#d4c5ff68';ctx.lineWidth=lw*.65;
 for(const m of [0,.055,.11]){ctx.beginPath();ctx.moveTo(-.43+m,.37);ctx.bezierCurveTo(-.49+m,.04,-.29,-.12+m,0,-.12+m);ctx.bezierCurveTo(.29,-.12+m,.49-m,.04,.43-m,.37);ctx.stroke()}
 ctx.beginPath();ctx.moveTo(0,-.17);ctx.lineTo(.025,-.09);ctx.lineTo(-.018,-.04);ctx.lineTo(.022,.02);ctx.lineTo(0,.15);ctx.stroke();
 for(const side of [-1,1]){
  const x=side*s,rx=clamp(s*.72,.10,.19),ry=.107;
  shape(ctx,[[M,side*.45,eyeY+.095],[Q,side*.35,eyeY+.22,side*.17,eyeY+.17],[Q,side*.31,eyeY+.115,side*.33,eyeY+.015]],light,edge,lw);
  ellipse(ctx,x,eyeY,rx+.022,ry+.024,light,edge,lw);
  ellipse(ctx,x,eyeY,rx,ry,dark,pale,lw*1.35);
  ellipse(ctx,x,eyeY+.018,rx*.70,ry*.61,'#130b2266','#b9a2ef79',lw*.65);
  shape(ctx,[[M,side*.39,.61],[Q,side*.32,.74,side*.25,.79],[L,side*.14,.72],[Q,side*.19,.62,side*.31,.57]],shade,edge,lw*.7);
 }
 shape(ctx,[[M,n-.015,eyeY+.025],[Q,n-.095,eyeY+.13,n-.075,eyeY+.25],[L,n,eyeY+.20],[L,n+.075,eyeY+.25],[Q,n+.095,eyeY+.13,n+.015,eyeY+.025]],dark,pale,lw);
 shape(ctx,[[M,-.23,.75],[Q,0,.70,.23,.75],[L,.20,.85],[Q,0,.89,-.20,.85]],light,pale,lw);
 shape(ctx,[[M,-.32,.64],[Q,-.34,.82+j*.35,-.20,.96+j],[Q,0,1.09+j,.20,.96+j],[Q,.34,.82+j*.35,.32,.64],[L,.22,.73],[L,.19,.87+j],[Q,0,.92+j,-.19,.87+j],[L,-.22,.73]],light,pale,lw*1.25);
 for(let i=0;i<10;i++){
  const x=-.207+i*.046, curve=Math.abs(x)*.08;
  for(const row of [0,1]){
   const y=.765+curve+row*(.073+j*.65),ww=.037,hh=.062;
   shape(ctx,[[M,x,y],[Q,x+ww*.5,y-.012,x+ww,y],[L,x+ww,y+hh*.82],[Q,x+ww*.5,y+hh,x,y+hh*.82]],'#e6d8ff70',pale,lw*.55);
  }
 }
 ctx.restore();
}
function bone(ctx,{a,b,r,segment}){
 if(r<.2)return;
 const len=distance(a,b);ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));const t=Math.min(len*.13,r*.65);
 const grad=ctx.createLinearGradient(0,-r,0,r);grad.addColorStop(0,'#e9dfff80');grad.addColorStop(.5,'#997ce840');grad.addColorStop(1,'#e9dfff94');
 shape(ctx,[[M,t,-r*.75],[Q,t+r*.35,-r*1.28,t+r,-r*.8],[Q,len*.5,-r*.46,len-t-r,-r*.72],[Q,len-t,-r*1.2,len-t,-r*.65],[Q,len,-.15*r,len-t,r*.72],[Q,len-t-r,r,len*.55,r*.48],[Q,t+r,r*.82,t,r*.8],[Q,0,0,t,-r*.75]],grad,'#f0e5ff',Math.max(.6,r*.13));
 ctx.strokeStyle='#e6d7ff70';ctx.lineWidth=Math.max(.4,r*.10);ctx.beginPath();ctx.moveTo(t+r,0);ctx.lineTo(len-t-r,0);ctx.stroke();
 if(segment===0)ellipse(ctx,0,0,r*.66,r*.73,'#b89bff4a','#f1dcff',.7);
 ctx.restore();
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
export function renderXray(ctx,{faces=[],hands=[],rect,mirror=false,opacity=.85,showFrame=true,showFace=true,showHands=true,demo=false}={}){
 if(!rect)return {faces:0,hands:0};let count={faces:0,hands:0};
 ctx.save();ctx.beginPath();ctx.rect(rect.x,rect.y,rect.width,rect.height);ctx.clip();ctx.globalAlpha=clamp(opacity,.15,1);
 if(showFace)for(const f of faces){const base=skullFrame(f,rect,mirror);if(!base)continue;skull(ctx,base);count.faces++;if(showFrame){const corners=[[-.57,-.21],[.57,-.21],[-.57,1.1+base.jaw],[.57,1.1+base.jaw]].map(([x,y])=>skullPoint(base,x,y));frame(ctx,trackingBounds(corners,6),demo?'DEMO · SKULL':'SKULL · TILT '+Math.round(base.roll)+'°')}}
 if(showHands)for(const h of hands){const bones=handBones(h,rect,mirror);if(!bones.length)continue;for(const b of bones)bone(ctx,b);count.hands++;if(showFrame)frame(ctx,trackingBounds(h.map(p=>overlayPoint(p,rect,mirror)),10),demo?'DEMO · HAND':'HAND · 21 POINTS')}
 ctx.restore();return count;
}
// Explicitly synthetic, sparse landmarks for a no-camera demonstration.
export function demoXray(pointer={x:.65,y:.5},aspect=1.6){
 const a=clamp(aspect,.55,3),face=[],headX=.30,headY=.49,sx=.30/a,sy=.32;
 const set=(i,x,y)=>face[i]={x:headX+x*sx,y:headY+y*sy};
 [[33,-.38,-.19],[133,-.12,-.19],[362,.12,-.19],[263,.38,-.19],[10,0,-.53],[152,0,.53],[234,-.5,.02],[454,.5,.02],[1,0,.06],[13,0,.27],[14,0,.29]].forEach(p=>set(...p));
 const px=clamp(pointer.x,.56,.83),py=clamp(pointer.y,.30,.65),hand=[],hw=.35/a,hh=.37;
 const coords=[[0,.47],[-.19,.23],[-.36,.10],[-.48,-.01],[-.55,-.12],[-.31,.01],[-.34,-.24],[-.35,-.42],[-.36,-.55],[-.10,-.03],[-.12,-.33],[-.12,-.51],[-.12,-.65],[.13,-.01],[.15,-.27],[.15,-.44],[.15,-.56],[.32,.06],[.38,-.13],[.40,-.28],[.41,-.39]];
 coords.forEach(([x,y],i)=>{hand[i]={x:px+x*hw,y:py+y*hh}});return {faces:[face],hands:[hand]};
}
