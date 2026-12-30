export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
export function handInput(landmarks,mirrored=true){
 if(!Array.isArray(landmarks)||landmarks.length!==21||landmarks.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 const a=landmarks[4],b=landmarks[8],scale=Math.max(.025,distance(landmarks[0],landmarks[9]));
 return {x:clamp(mirrored?1-b.x:b.x),y:clamp(b.y),pinch:distance(a,b)/scale<.30};
}
export function stringHits(previous,current,count=6){
 if(!previous||!current||!current.pinch)return [];
 const hits=[];for(let i=0;i<count;i++){const y=.25+i*.5/(count-1);if((previous.y<y&&current.y>=y)||(previous.y>y&&current.y<=y))hits.push(i)}
 return hits;
}
export const modes=['trace','xray','forge','particles','draw','strings','circuits','portal'];
export const notes=[130.81,164.81,196,261.63,329.63,392];
export function circuitConnected(pos){return Array.isArray(pos)&&pos.length===3&&pos.every((p,i)=>Math.hypot(p.x-[.27,.5,.73][i],p.y-.53)<.075)}
export function nearestComponent(pos,x,y){let idx=-1,best=.11;pos.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<best){best=d;idx=i}});return idx}

// Normalized camera coordinates and canvas share the same aspect-preserving transform.
export function cameraFit(w,h,vw,vh){
 if(![w,h,vw,vh].every(n=>Number.isFinite(n)&&n>0))return null;
 const s=Math.min(w/vw,h/vh),width=vw*s,height=vh*s;
 return {x:(w-width)/2,y:(h-height)/2,width,height};
}
export function overlayPoint(p,rect,mirror=false){
 if(!rect||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
 return {x:rect.x+(mirror?1-p.x:p.x)*rect.width,y:rect.y+p.y*rect.height};
}
export function viewportHandInput(landmarks,rect,w,h,mirror){
 const p=handInput(landmarks,mirror);
 if(!p||!rect||!(w>0&&h>0))return null;
 return {x:clamp((rect.x+p.x*rect.width)/w),y:clamp((rect.y+p.y*rect.height)/h),pinch:p.pinch};
}
export const handEdges=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
export const facePaths=[[10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109,10],[33,160,158,133,153,144,33],[362,385,387,263,373,380,362],[61,40,37,0,267,270,291,321,314,17,84,91,61],[168,6,197,195,5,4,1,2],[70,63,105,66,107],[336,296,334,293,300]];
