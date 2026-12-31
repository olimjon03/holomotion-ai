// Shoulder centres at ±.55, .65. Hip centres at ±.36, -.85.
export function skeletonMesh(arms=false){
 const verts=[],indices=[]
 const unit=v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x]
 function grid(rows,cols,point){
  const start=verts.length/4
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   verts.push(...point(i/rows,j*2*Math.PI/cols),18)
   if(i&&j){const k=start+i*(cols+1)+j;indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
  }
 }
 function oval(x,y,z,w,h,d){
  grid(10,18,(t,a)=>[x+w*Math.sin(Math.PI*t)*Math.cos(a),y+h*Math.cos(Math.PI*t),z+d*Math.sin(Math.PI*t)*Math.sin(a)])
 }
 function tube(path,width,height=width,axis=[0,1,0],steps=24){
  grid(steps,12,(t,a)=>{
   const p=path(t),b=path(t-.0001),v=unit(path(t+.0001).map((x,i)=>x-b[i]))
   const normal=unit(cross(v,axis)),up=cross(normal,v)
   const taper=Math.sqrt(Math.min(1,18*t,18*(1-t)))
   return p.map((x,i)=>x+taper*(width*Math.cos(a)*normal[i]+height*Math.sin(a)*up[i]))
  })
 }
 // Both arm segments share a single atlas, with shoulders and elbows at y=.84.
 if(arms){
  const shaft=(x,r,bend,flareTop,flareBase)=>{
   grid(56,28,(t,a)=>{
    const y=.84-1.68*t
    const radius=r*(1+flareTop*Math.exp(-90*(t-.056)**2)+flareBase*Math.exp(-97*(t-.953)**2))
    return [x+bend*Math.sin(Math.PI*t)+radius*Math.cos(a),y,radius*.87*Math.sin(a)+.026*Math.sin(6*t)]
   })
  }
  shaft(-.5,.061,.025,.64,.86)
  oval(-.54,.807,0,.124,.123,.118)
  oval(-.426,.778,.018,.061,.086,.064)
  oval(-.507,-.784,0,.144,.062,.074)
  oval(-.558,-.827,0,.061,.065,.079)
  oval(-.441,-.816,0,.055,.062,.067)
  shaft(.439,.04,-.043,.18,1.04)
  shaft(.556,.043,.025,.84,.27)
  oval(.437,.809,0,.065,.036,.066)
  oval(.562,.834,-.026,.082,.094,.085)
  oval(.422,-.814,0,.093,.057,.069)
  oval(.567,-.8,0,.054,.058,.052)
  return {verts:new Float32Array(verts),indices:new Uint16Array(indices)}
 }
 for(let i=0;i<24;i++){
  const y=i<7?.91-i*.04:i<19?.63-(i-7)*.062:-.123-(i-19)*.094
  const z=-.195+.05*Math.sin(5*y),w=.039+.0018*i
  oval(0,y,z,w,i<7?.019:i<19?.03:.045,w*.84)
  oval(0,y,z-.052,w*1.64,.014,.031)
  oval(0,y-.013,z-.086,.015,.025,.046)
 }
 oval(0,.575,.229,.065,.081,.026)
 oval(0,.373,.303,.038,.17,.021)
 oval(0,.19,.312,.018,.043,.012)
 oval(0,-.69,-.135,.12,.184,.063)
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){
   const w=.221+.21*Math.sin(i*.213),front=.205+.116*Math.sin(i*.21)
   const arc=i<7?1:i<10?.95-(i-7)*.047:i===10?.64:.49
   tube(t=>{
    const a=Math.PI*t*arc
    return [s*(.032+w*Math.sin(a)),.63-i*.062-.052*Math.sin(a)+(.015-.009*i)*t+.086*Math.max(0,i-6)*t**5,
      -.206+(front+.206)*(.5-.5*Math.cos(a))]
   },.012,.021-i*.00042,[0,1,0],44)
  }
  tube(t=>[s*(.018+.513*t),.633+.038*Math.sin(t*Math.PI)+.013*t,.225-.219*t+.044*Math.sin(t*6)],.023,.025)
  oval(s*.521,.635,0,.052,.041,.057)
  // Scapular blade narrows toward its inferior angle.
  grid(20,22,(t,a)=>[s*(.296+.025*t+.173*(1-t)*Math.sin(a)),.64-.371*t+.052*Math.sin(a)*(1-t),-.19+.034*Math.cos(a)+.054*Math.sin(a)])
  tube(t=>[s*(.16+.36*t),.526+.144*t,-.219+.224*t*t],.018,.026)
  oval(s*.231,-.645,-.082,.196,.155,.058)
  tube(t=>[s*(.093+.31*t),-.554+.048*Math.sin(t*Math.PI)-.05*t,-.133+.094*t],.031)
  tube(t=>[s*(.183+.152*Math.cos(2*Math.PI*t)),-.846+.103*Math.sin(2*Math.PI*t),.037-.11*Math.cos(2*Math.PI*t)],.04,.041,[0,0,1])
  oval(s*.334,-.799,-.048,.079,.089,.077)
 }
 return {verts:new Float32Array(verts),indices:new Uint16Array(indices)}
}
