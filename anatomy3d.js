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
 ellipsoid(m,[0,.209,-.176],[.50,.425,.57],{cut:(t,a)=>t>.59&&Math.sin(a)>.32},26,60);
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
 ellipsoid(m,[0,.655,.203],[.235,.058,.13],{},8,22);
 // Two separate, curved dental arches.
 for(let row=0;row<2;row++)for(let i=0;i<12;i++){
  const a=(i/11-.5)*Math.PI*.98,x=Math.sin(a)*.225,z=.148+.175*Math.cos(a);
  ellipsoid(m,[x,.731+row*.084,z],[.032,.044,.039],{jaw:row===1,material:'tooth'},5,9);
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
  if(rim&&!wire){
   const value=Math.round(141+113*Math.min(1,n*1.84))
   ctx.fillStyle=ctx.strokeStyle='rgb('+value+','+(value-14)+','+(value-36)+')'
   ctx.lineWidth=.65;ctx.stroke()
  }
  ctx.fill();
  if(wire||tooth){ctx.strokeStyle=`rgba(238,229,255,${(tooth?.36:rim?.20:.035+.15*(1-n)+.055*Math.max(0,front)).toFixed(3)})`;ctx.lineWidth=tooth?.62:rim?.72:low?.45:.56;ctx.stroke()}
 }
}
export function renderSkullVolume(ctx,f,{wire=true}={}){
 const cache=new Map()
 const faces=skullMesh.filter(m=>m.material!=='tooth').map(m=>{const q=m.p.map(p=>{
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
 if(!wire){
  // Paint from far to near so bent fingers occlude the palm.
  const depthOf=b=>(b.a.z||0)+(b.b.z||0)
  for(const {a,b,r,finger} of [...bones].sort((u,v)=>depthOf(u)-depthOf(v))){
   const h=Math.hypot(b.x-a.x,b.y-a.y)
   if(h<.2||r<.1)continue
   ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2)
   const g=ctx.createLinearGradient(-r,0,r,0)
   for(const [t,color] of [[0,'#71563c'],[.22,'#c7a980'],[.42,'#f7e6c6'],[.66,'#ddc399'],[1,'#856844']])g.addColorStop(t,color)
   ctx.fillStyle=g;ctx.strokeStyle='#59412e99';ctx.lineWidth=Math.min(1,r*.085)
   ctx.beginPath()
   if(finger===undefined){
    ctx.ellipse(0,h*.5,r*.94,h*.47,.15,0,TAU)
   }else{
    ctx.moveTo(0,h*.025)
    ctx.bezierCurveTo(-1.55*r,0,-.62*r,h*.24,-.58*r,h*.48)
    ctx.bezierCurveTo(-.54*r,h*.78,-1.5*r,h*.98,0,h*.975)
    ctx.bezierCurveTo(1.5*r,h*.98,.54*r,h*.78,.58*r,h*.48)
    ctx.bezierCurveTo(.62*r,h*.24,1.55*r,0,0,h*.025)
   }
   ctx.closePath();ctx.fill();ctx.stroke()
   if(finger!==undefined)for(const y of [h*.13,h*.87]){
    const ry=Math.min(r*.74,h*.108)
    const light=ctx.createRadialGradient(-r*.28,y-ry*.3,0,0,y,r)
    light.addColorStop(0,'#fff0d2');light.addColorStop(.65,'#dec398');light.addColorStop(1,'#876442')
    ctx.fillStyle=light;ctx.beginPath();ctx.ellipse(0,y,r*.92,ry,0,0,TAU);ctx.fill()
   }
   ctx.restore()
  }
  return
 }
 const faces=bones.flatMap(({a,b,r})=>buildBoneMesh(a,b,r).map(m=>{const q=m.p.map(p=>({x:p[0],y:p[1],z:p[2]/100}));return {q,depth:depth(q),material:'rim'}}));
 drawFaces(ctx,faces,{wire,low:true});
}


export function facialDetails(c,f,section=false){
 const at=(x,y,z)=>projectAnatomy([x,y,z],f)
 const oval=(x,y,w,h,color)=>{
 c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fillStyle=color;c.fill()
 }
 const gradient=(x1,y1,x2,y2,colors)=>{
 const g=c.createLinearGradient(x1,y1,x2,y2)
 colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
 return g
 }
 const turn=Math.sin(f.yaw)
 for(const side of (turn>0?[1,-1]:[-1,1])){
 if(side*turn>.76)continue
 const o=at(side*.242,.366,.206),r=f.w*.105
 c.save();c.translate(o.x,o.y);c.rotate(Math.atan2(f.u.y,f.u.x));c.scale(r,r)
 oval(0,0,1.32,1.18,'#06142991')
 oval(0,0,1,1,gradient(-.3,-1,.25,1,['#8097a8','#fffdf4','#cedbdc','#5c6b83']))
 if(section){
 c.scale(side,1)
 oval(0,0,.9,.9,'#b45143');oval(0,0,.8,.8,'#e5a162')
 oval(0,0,.73,.73,gradient(-.5,-.8,.5,.8,['#133e59','#659aaa','#244669']))
 c.beginPath();c.moveTo(-.65,0);c.lineTo(-1.54,.45);c.strokeStyle='#f9d895';c.lineWidth=.19;c.stroke()
 oval(.69,0,.19,.48,'#c3f0f5');oval(.87,0,.09,.31,'#275a6b')
 for(const s of [-1,1])for(let i=0;i<4;i++){
 c.beginPath();c.moveTo(-.65,0);c.quadraticCurveTo(-.34,s*.38,i*.2-.3,s*(.64-i*.08))
 c.lineWidth=.024;c.strokeStyle='#f47d61';c.stroke()
 }
 }else{
 c.translate(turn*.56,Math.sin(f.pitch)*.39);c.scale(Math.max(.32,Math.cos(f.yaw)),1)
 const iris=c.createRadialGradient(0,0,.18,0,0,.59)
 for(const [pos,color] of [[0,'#d1a55b'],[.24,'#718d69'],[.54,'#2b8386'],[.88,'#174152'],[1,'#071929']])iris.addColorStop(pos,color)
 oval(0,0,.59,.59,iris)
 for(let j=0;j<96;j++){
 c.rotate(TAU/96);c.beginPath();c.moveTo(.218+.036*Math.sin(j*4),0)
 c.quadraticCurveTo(.37,.025*Math.cos(j),.504+.04*Math.sin(7*j),.009)
 c.strokeStyle=j%3?'#071e3455':'#c7ede98c';c.lineWidth=.011;c.stroke()
 }
 oval(0,0,.233,.233,'#04111b')
 oval(-.152,-.22,.093,.073,'#fffffff0')
 oval(-.036,-.308,.032,.028,'#ffffffdc')
 oval(.23,.295,.083,.036,'#b5eeff80')
 }
 c.restore()
 }
 for(const lower of [false,true]){
 const teeth=[]
 for(let j=0;j<16;j++){
 const a=(j-7.5)*.195
 const q=projectAnatomy([Math.sin(a)*.224,lower?.802:.725,.097+.194*Math.cos(a)],f,lower)
 teeth.push({q,a})
 }
 for(const {q,a} of teeth.sort((a,b)=>a.q.z-b.q.z)){
 if(Math.cos(a+f.yaw)<-.18)continue
 const w=f.w*(.022+.007*Math.abs(Math.cos(a))),h=f.h*(lower?.035:.043)
 c.save();c.translate(q.x,q.y);c.rotate(Math.atan2(f.u.y,f.u.x));c.scale(w,lower?-h:h)
 c.beginPath();c.moveTo(-.84,.74);c.bezierCurveTo(-1,-.2,-.65,-1.1,0,-1.35)
 c.bezierCurveTo(.65,-1.1,1,-.2,.84,.74);c.quadraticCurveTo(0,1.04,-.84,.74)
 c.fillStyle=gradient(-1,0,1,0,['#938684','#f5ebd4','#fffef5','#c8bba7'])
 c.fill();c.lineWidth=.055;c.strokeStyle='#584857';c.stroke();c.restore()
 }
 }
}

// Continuous contours from vertex to chin. Each ring defines height,
// half-width, anterior depth and posterior depth in eye-centred space.
const vault=[
 [.866,.003,.01,-.01],[.84,.205,.245,-.26],[.78,.345,.426,-.43],
 [.68,.492,.559,-.61],[.56,.589,.657,-.73],[.4,.655,.729,-.813],
 [.22,.681,.748,-.851],[.137,.671,.766,-.842],[.04,.633,.704,-.818],
 [-.06,.647,.69,-.766],[-.144,.641,.708,-.682],[-.228,.585,.659,-.554],
 [-.29,.521,.660,-.355],[-.34,.47,.683,-.122],[-.4,.456,.718,.012],
 [-.48,.452,.729,.04],[-.505,.448,.729,.052],[-.52,.445,.729,.061],[-.535,.442,.728,.07],[-.58,.432,.726,.097],[-.69,.408,.67,.142],
 [-.78,.326,.659,.262],[-.856,.219,.667,.438],[-.89,.116,.625,.52],
 [-.90,.001,.584,.581]
]
function ringAt(t){
 const u=t*(vault.length-1),k=Math.min(vault.length-2,Math.floor(u)),x=u-k
 return vault[k].map((b,j)=>{
 const a=vault[Math.max(0,k-1)][j],c=vault[k+1][j],d=vault[Math.min(k+2,vault.length-1)][j]
 return b+.5*x*(c-a+x*(2*a-5*b+4*c-d+x*(3*(b-c)+d-a)))
 })
}
export function skullSurface(eyes=true){
 const verts=[],indices=[]
 function grid(rows,cols,point){
 const start=verts.length/4
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
 verts.push(...point(i/rows,TAU*j/cols))
 if(i&&j){const k=start+i*(cols+1)+j;indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
 }
 }
 grid(132,176,(t,a)=>{
 const [y,w,front,back]=ringAt(t),x=w*Math.sin(a),c=Math.cos(a)
 const u=Math.abs(x)
 let z=(front+back)/2+c*(front-back)/2
 let id=14
 if(c>0){
 const socket=Math.hypot((u-.309)/.214,(y-.005)/.162)
 const nasal=Math.hypot(x/(.097-.13*(y+.24)),(y+.231)/.134)
 const cheek=Math.exp(-(((u-.45)/.145)**2+((y+.14)/.113)**2))
 const brow=Math.exp(-(((u-.293)/.26)**2+((y-.168)/.06)**2))
 z+=Math.min(1,c*4)*(.139*cheek+.047*brow+.075*Math.exp(-((x/.072)**2+(y/.19)**2))
 -.22*Math.exp(-(socket**4)*1.85)-.172*Math.exp(-(nasal**4)*1.4))
 if(socket<.77||nasal<.79)id=16
 if(y<-.405&&y>-.634&&u<.354){id=15;z-=.011*Math.cos(x*94)+.026*Math.exp(-(((y+.52)/.014)**2))}
 if(y<-.32&&y>-.68&&c<.63)z+=.081*Math.sin((y+.32)*Math.PI/.36)*Math.sin(c*Math.PI/.63)
 }
 return [x,y,z,id]
 })
 if(eyes)for(const s of [-1,1])grid(30,52,(t,a)=>{
 const y=Math.PI*(t-.5),h=Math.cos(y)
 return [s*.309+.154*h*Math.sin(a),.005+.109*Math.sin(y),.511+.139*h*Math.cos(a),17]
 })
 return {verts:new Float32Array(verts),indices:new Uint16Array(indices)}
}
