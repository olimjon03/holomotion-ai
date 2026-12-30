// Original procedural anatomical-inspired geometry. It is a visual effect, not a scan.
import {clamp} from './core.js';
const TAU=Math.PI*2;
const mix=(a,b,t)=>a+(b-a)*t;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const unit=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
function surface(mesh,rows,cols,point,{jaw=false,cut=()=>false,material='bone'}={}){
 const grid=Array.from({length:rows+1},(_,i)=>Array.from({length:cols},(_,j)=>point(i/rows,j/cols*TAU)));
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  if(cut((i+.5)/rows,(j+.5)/cols*TAU))continue;
  const k=(j+1)%cols;mesh.push({p:[grid[i][j],grid[i+1][j],grid[i+1][k],grid[i][k]],jaw,material});
 }
}
function ellipsoid(mesh,c,r,options={},rows=7,cols=16){
 surface(mesh,rows,cols,(t,a)=>{const q=Math.PI*t;return [c[0]+r[0]*Math.sin(q)*Math.cos(a),c[1]-r[1]*Math.cos(q),c[2]+r[2]*Math.sin(q)*Math.sin(a)]},options);
}
function tube(mesh,points,radii,options={},cols=10){
 const grid=points.map((p,i)=>{
  const d=unit(minus(points[Math.min(i+1,points.length-1)],points[Math.max(i-1,0)]));
  const u=unit(cross(d,Math.abs(d[2])<.88?[0,0,1]:[0,1,0])),v=unit(cross(d,u));
  return Array.from({length:cols},(_,j)=>{const a=j/cols*TAU;return p.map((x,k)=>x+radii[i]*(Math.cos(a)*u[k]+Math.sin(a)*v[k]))});
 });
 for(let i=0;i+1<grid.length;i++)for(let j=0;j<cols;j++)mesh.push({p:[grid[i][j],grid[i+1][j],grid[i+1][(j+1)%cols],grid[i][(j+1)%cols]],jaw:!!options.jaw,material:options.material||'bone'});
}
function socket(mesh,side){
 const cx=side*.245,cy=.365;
 // Irregular bevel around a deep open orbit; no filled front across the eye opening.
 surface(mesh,5,24,(t,a)=>{
  const rr=mix(1,.58,t),x=cx+Math.cos(a)*.19*rr*(1+.09*Math.sin(a*3)),y=cy+Math.sin(a)*.126*rr;
  return [x,y,mix(.26,.085,t)+.022*Math.cos(a*2)];
 },{material:'rim'});
}
export function buildSkullMesh(){
 const m=[];
 // Cranial vault and temporal walls; open the lower forward area for orbital geometry.
 ellipsoid(m,[0,.209,-.176],[.50,.425,.57],{cut:(t,a)=>t>.59&&Math.sin(a)>.32},14,32);
 for(const s of [-1,1]){
  socket(m,s);
  // Zygomatic arch, temporal process and cheek ridge.
  tube(m,[[s*.47,.36,-.04],[s*.49,.43,.035],[s*.445,.49,.16],[s*.34,.52,.25],[s*.24,.53,.28]],[.040,.051,.065,.07,.043],{material:'rim'},12);
  ellipsoid(m,[s*.31,.535,.14],[.12,.10,.11],{},7,14);
  tube(m,[[s*.11,.36,.23],[s*.105,.43,.295],[s*.14,.50,.265],[s*.16,.56,.23]],[.037,.045,.044,.054],{},10);
  ellipsoid(m,[s*.135,.60,.235],[.115,.11,.105],{},8,16);
  // Lateral jaw ramus merges into lower mandible.
  tube(m,[[s*.38,.50,-.065],[s*.38,.62,-.04],[s*.32,.78,.02],[s*.235,.89,.10],[s*.105,.925,.19],[0,.93,.225]],[.047,.062,.065,.076,.075,.064],{jaw:true},14);
 }
 // Nasal bridge and the two sides of the nasal aperture.
 tube(m,[[0,.29,.24],[0,.35,.30],[0,.44,.37],[0,.47,.38]],[.047,.052,.049,.025],{material:'rim'},12);
 for(const s of [-1,1])tube(m,[[s*.018,.43,.34],[s*.055,.48,.33],[s*.077,.55,.285],[s*.025,.585,.29]],[.023,.021,.026,.023],{material:'rim'},10);
 ellipsoid(m,[0,.685,.225],[.235,.075,.14],{},8,22);
 // Two separate, curved dental arches.
 for(let row=0;row<2;row++)for(let i=0;i<12;i++){
  const a=(i/11-.5)*Math.PI*.98,x=Math.sin(a)*.225,z=.13+.16*Math.cos(a);
  ellipsoid(m,[x,.731+row*.084,z],[.025,.045,.04],{jaw:row===1,material:'tooth'},5,9);
 }
 return m;
}
export const skullMesh=buildSkullMesh();
export function rotatePoint(v,yaw,pitch){
 const [x,y,z]=v,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),a=x*cy+z*sy,b=-x*sy+z*cy;
 return [a,y*cp-b*sp,y*sp+b*cp];
}
export function projectAnatomy(p,f,jaw=false){
 const v=[p[0],(p[1]-.38)*1.14,p[2]];
 if(jaw){const a=(f.jaw||0)*.88,y=v[1]-.22,z=v[2]+.05;v[1]=.22+y*Math.cos(a)+z*Math.sin(a);v[2]=-.05-y*Math.sin(a)+z*Math.cos(a)}
 const q=rotatePoint(v,f.yaw||0,f.pitch||0),perspective=3.6/(3.6-q[2]);
 const w=f.w,x=q[0]*perspective*w;
 const y=(q[1]*perspective/1.14+f.eyeY+.005)*f.h;
 return {x:f.origin.x+f.u.x*x+f.v.x*y,y:f.origin.y+f.u.y*x+f.v.y*y,z:q[2]};
}
function depth(q){return q.reduce((a,b)=>a+b.z,0)/q.length}
function tone(q){
 const u=minus([q[1].x,q[1].y,q[1].z*100],[q[0].x,q[0].y,q[0].z*100]),v=minus([q[2].x,q[2].y,q[2].z*100],[q[0].x,q[0].y,q[0].z*100]);
 const n=unit(cross(u,v));return clamp(Math.abs(n[2])*.45+Math.abs(n[0])*.3+Math.abs(n[1])*.25);
}
function drawFaces(ctx,faces,{wire=true,low=false}={}){
 faces.sort((a,b)=>a.depth-b.depth);
 for(const f of faces){const q=f.q;if(q.some(p=>!Number.isFinite(p.x+p.y+p.z)))continue;
  const n=tone(q),front=f.depth;
  const tooth=f.material==='tooth',rim=f.material==='rim';
  ctx.beginPath();ctx.moveTo(q[0].x,q[0].y);q.slice(1).forEach(p=>ctx.lineTo(p.x,p.y));ctx.closePath();
  ctx.fillStyle=tooth?'rgba(232,226,255,0.23)':rim?'rgba(205,193,255,0.12)':`rgba(161,146,230,${(.035+.085*n).toFixed(3)})`;
  ctx.fill();
  if(wire||tooth||rim){ctx.strokeStyle=`rgba(238,229,255,${(tooth?.36:rim?.20:.035+.15*(1-n)+.055*Math.max(0,front)).toFixed(3)})`;ctx.lineWidth=tooth?.62:rim?.72:low?.45:.56;ctx.stroke()}
 }
}
export function renderSkullVolume(ctx,f,{wire=true}={}){
 const cache=new Map()
 const faces=skullMesh.map(m=>{const q=m.p.map(p=>{
  if(!cache.has(p))cache.set(p,projectAnatomy(p,f,m.jaw))
  return cache.get(p)
 });return {q,depth:depth(q),material:m.material}});
 drawFaces(ctx,faces,{wire});
}
export function buildBoneMesh(a,b,r){
 const start=[a.x,a.y,a.z||0],end=[b.x,b.y,b.z||0],vec=minus(end,start),l=Math.hypot(...vec);if(l<1||r<.2)return [];
 const d=unit(vec),u=unit(cross(d,Math.abs(d[2])<.9?[0,0,1]:[0,1,0])),v=unit(cross(d,u));
 const points=[.025,.12,.25,.48,.75,.88,.975].map(t=>start.map((x,i)=>x+vec[i]*t)),radii=[.52,1.05,.71,.56,.72,1,.49].map(n=>r*n);
 const mesh=[];tube(mesh,points,radii,{},12);
 return mesh;
}
export function renderBoneVolumes(ctx,bones,wire=true){
 const faces=bones.flatMap(({a,b,r})=>buildBoneMesh(a,b,r).map(m=>{const q=m.p.map(p=>({x:p[0],y:p[1],z:p[2]/100}));return {q,depth:depth(q),material:'rim'}}));
 drawFaces(ctx,faces,{wire,low:true});
}

