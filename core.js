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
export const modes=['forge','particles','draw','strings','circuits','portal'];
export const notes=[130.81,164.81,196,261.63,329.63,392];
export function circuitConnected(pos){return Array.isArray(pos)&&pos.length===3&&pos.every((p,i)=>Math.hypot(p.x-[.27,.5,.73][i],p.y-.53)<.075)}
export function nearestComponent(pos,x,y){let idx=-1,best=.11;pos.forEach((p,i)=>{const d=Math.hypot(p.x-x,p.y-y);if(d<best){best=d;idx=i}});return idx}
