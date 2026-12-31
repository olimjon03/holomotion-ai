import {skeletonMesh} from './skeleton.js'
import {skullSurface} from './anatomy3d.js'
// Indexed surface of the hemispheres, cerebellum and brainstem in model space.
export function corticalMesh(){
 const verts=[],indices=[]
 function part(cx,cy,cz,rx,ry,rz,id){
 const rows=52,cols=96,start=verts.length/4
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
 const a=j*Math.PI*2/cols,b=(i/rows-.5)*Math.PI
 let x=Math.sin(a)*Math.cos(b),y=Math.sin(b),z=Math.cos(a)*Math.cos(b)
 if(id===0){
 const fold=1+.017*Math.sin(16*z+5*Math.cos(6*x)+4*y)*Math.sin(19*y+5*Math.sin(5*z))
 const sign=Math.sign(cx)
 x=sign*(Math.pow((1+sign*x)*.5,2.45)*2-1)
 y=y*fold+.06*z;z*=fold
 }
 if(id===1)y*=1+.025*Math.cos(50*y)
 verts.push(cx+x*rx,cy+y*ry,cz+z*rz,id)
 if(i&&j){const k=start+i*(cols+1)+j;indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
 }
 }
 for(const s of [-1,1]){
 part(s*.406,.1,0,.405,.568,1,0)
 part(s*.238,-.39,-.49,.30,.235,.365,1)
 }
 part(0,-.5,-.23,.096,.31,.14,2)
 return {verts:new Float32Array(verts),indices:new Uint16Array(indices)}
}
const vs=`
attribute vec4 point;
attribute vec3 pigment;
uniform vec2 angle;
uniform highp float jaw;
varying vec3 pigmentColor;
varying vec3 p;
varying vec3 q;
varying float id;
void main(){
 pigmentColor=pigment; p=point.xyz;id=point.w;
 vec2 c=cos(angle),s=sin(angle);
 if(id>17.5){
  float nz=pigment.z*c.x-pigment.x*s.x;
  pigmentColor=vec3(pigment.x*c.x+pigment.z*s.x,pigment.y*c.y+nz*s.y,nz*c.y-pigment.y*s.y);
 }
 vec3 pos=p;
 if(id>13.5 && jaw>0.){
  float t=jaw*(1.-smoothstep(-.535,-.505,p.y));
  vec2 hinge=vec2(-.16,-.05);
  pos.yz=hinge+mat2(cos(t),sin(t),-sin(t),cos(t))*(p.yz-hinge);
 }
 float z=pos.z*c.x-pos.x*s.x;
 q=vec3(pos.x*c.x+pos.z*s.x,pos.y*c.y+z*s.y,z*c.y-pos.y*s.y);
 gl_Position=vec4(q.xy*.91,-q.z*.55,1.);
}`
const fs=`
precision highp float;
uniform sampler2D atlas;
uniform float opacity;
uniform vec4 bounds[4];
uniform highp float jaw;
varying vec3 pigmentColor;
varying vec3 p;
varying vec3 q;
varying float id;
vec4 sampleView(vec4 box,vec2 uv){
 return texture2D(atlas,box.xy+box.zw*clamp(uv,.025,.975));
}
void main(){
 vec3 n=normalize(cross(dFdx(q),dFdy(q)));
 if(id>17.5 && length(pigmentColor)>.01)n=normalize(pigmentColor);
 if(n.z<0.)n=-n;
 vec3 axis=abs(normalize(cross(dFdx(p),dFdy(p))));
 vec3 w=pow(axis,vec3(3.));
 float v=.418-p.y*.525;
 vec4 front=sampleView(p.z>0.?bounds[0]:bounds[2],vec2(.5+p.x*.52,v));
 vec4 side=sampleView(bounds[1],vec2(.5-p.z*.425,v));
 vec4 top=sampleView(bounds[3],vec2(.5+p.x*.50,.5-p.z*.425));
 vec4 t=front*w.z+side*w.x+top*w.y;
 vec3 color=t.a>.03?t.rgb/t.a:vec3(.69,.39,.32);
 if(id>1.5)color=vec3(.85,.65,.53);
 if(id>2.5&&id<13.5){
 vec2 uv=vec2(.5+p.x*.65,.608-p.y*.53);
 vec4 tissue=texture2D(atlas,uv);
 color=vec3(.83,.49,.47);
 if(id>3.5)color=vec3(.57,.17,.13);
 if(id>4.5)color=vec3(.72,.19,.18);
 if(id>5.5)color=vec3(.55,.19,.14);
 if(id>6.5)color=vec3(.95,.6,.47);
 if(id>7.5)color=vec3(.89,.53,.42);
 if(id>8.5)color=vec3(.74,.39,.32);
 if(id>9.5)color=vec3(.89,.73,.60);
 if(id>10.5)color=vec3(.84,.16,.17);
 if(id>11.5)color=vec3(.13,.36,.60);
 if(id>12.5)color=vec3(.47,.15,.23);
 if(id<9.5&&abs(id-4.)>.1)color=mix(color,tissue.rgb,.65*tissue.a*smoothstep(-.04,.16,p.z));
 color*=.96+.04*sin(p.y*123.+sin(p.x*66.)*2.);
 }
 if(id>13.5){
  color=pigmentColor;
  if(id>15.5)color*=.55;
  if(id>16.5){
   vec2 eye=(vec2(abs(p.x),p.y)-vec2(.309,.005))/.158;
   float r=length(eye);
   color=vec3(.91,.895,.85)*(.93-.25*abs(eye.y));
   if(p.z>.54){
    float a=atan(eye.y,eye.x);
    float ray=.12*sin(63.*a+8.*r)+.09*sin(107.*a-5.*r);
    vec3 iris=mix(vec3(.52,.31,.12),vec3(.25,.155,.084),smoothstep(.19,.46,r))+ray;
    iris=mix(iris,vec3(.065,.045,.028),smoothstep(.42,.56,r));
    color=mix(iris,color,smoothstep(.55,.59,r));
    color=mix(vec3(.012,.024,.04),color,smoothstep(.206,.23,r));
    color+=vec3(.86)*(1.-smoothstep(.04,.096,length(eye-vec2(.14*sign(p.x),.19))));
   }
  }
 }
 if(id>17.5){
  vec2 uv=fract(vec2(p.x+p.z*.48,p.y+p.z*.27)*2.7);
  color=mix(vec3(.94,.88,.76),texture2D(atlas,uv).rgb,.45);
  color*=.79+.21*smoothstep(-.31,.23,p.z);
  float grain=texture2D(atlas,fract(uv*3.7)).r;
  color*=.93+.11*grain;
  color*=1.-.16*exp(-abs(p.x)*11.)*(1.-smoothstep(-.18,.16,p.z));
 }
 if(id>.5&&id<1.5)color*=.83+.12*sin(p.y*175.);
 float light=.61+.47*max(0.,dot(n,normalize(vec3(-.47,.65,.73))));
 if(id>13.5&&id<16.5)light=.63+.4*light;
 if(id>17.5)light=.43+.57*max(0.,dot(n,normalize(vec3(-.52,.61,.75))))+.16*n.z;
 float spec=pow(max(0.,dot(n,normalize(vec3(-.22,.32,.93)))),22.);
 float alpha=1.;
 if(id>13.5){
 float face=smoothstep(.23,.46,p.z)*(1.-smoothstep(.09,.23,p.y));
 alpha=mix(opacity,1.,max(face,1.-smoothstep(-.29,-.12,p.y)));
 if(id>14.5)alpha=1.;
 }
 if(id>13.5 && jaw>0.){
  float gap=(1.-smoothstep(.009,.016,abs(p.y+.52)))*smoothstep(.48,.6,p.z);
  color=mix(color,vec3(.059,.022,.026),gap*smoothstep(.0,.045,jaw));
 }
 gl_FragColor=vec4((color*light+vec3(.095*spec))*alpha,alpha);
}`
function skullColors(image,verts){
 const source=document.createElement('canvas')
 const w=source.width=image.naturalWidth,h=source.height=image.naturalHeight
 const c=source.getContext('2d');c.drawImage(image,0,0)
 const pixels=c.getImageData(0,0,w,h).data
 const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
 const out=new Float32Array(verts.length/4*3)
 for(let i=0;i<verts.length;i+=4){
 const [x,y,z]=verts.subarray(i,i+3)
 const v=Math.min(.459,.214-y*(y>0?.239:.288))
 const side=smooth(.27,.64,Math.abs(x))*(1-smooth(.25,.6,z))
 const front=verts[i+3]===17?1:smooth(-.32,.32,Math.cos(2*Math.PI*((i/4)%177)/176))
 const top=smooth(.54,.86,y)
 function sample(u,v,weight){
 const k=4*(Math.floor(v*h)*w+Math.floor(u*w))
 const a=pixels[k+3]/255
 for(let j=0;j<3;j++)out[i/4*3+j]+=weight*(a*pixels[k+j]/255+(1-a)*(.74-.085*j))
 }
 sample(.252+x*.235,v,(1-top)*(1-side)*front)
 sample(.248-x*.278,Math.min(.965,.758-y*.284),(1-top)*(1-side)*(1-front))
 sample(.766-z*.259,v,(1-top)*side)
 sample(.746+x*.267,.743-z*.284,top)
 }
 return out
}
function renderer(image,boxes,mesh){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=1024
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,preserveDrawingBuffer:true})
 if(!gl||!gl.getExtension('OES_standard_derivatives'))return null
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,'#extension GL_OES_standard_derivatives : enable\n'+fs]]){
 const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader)
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
 gl.attachShader(program,shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const {verts,indices}=mesh
 for(const [kind,data] of [[gl.ARRAY_BUFFER,verts],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
 gl.bindBuffer(kind,gl.createBuffer());gl.bufferData(kind,data,gl.STATIC_DRAW)
 }
 const loc=gl.getAttribLocation(program,'point')
 gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0)
 if(verts[3]>=14){
 const pigment=gl.getAttribLocation(program,'pigment')
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,mesh.normals||skullColors(image,verts),gl.STATIC_DRAW)
 gl.enableVertexAttribArray(pigment);gl.vertexAttribPointer(pigment,3,gl.FLOAT,false,0,0)
 }
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 for(const t of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,t,gl.CLAMP_TO_EDGE)
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
 gl.uniform4fv(gl.getUniformLocation(program,'bounds[0]'),boxes.flat())
 const jawLoc=gl.getUniformLocation(program,'jaw')
 const angle=gl.getUniformLocation(program,'angle'),opacityLoc=gl.getUniformLocation(program,'opacity')
 gl.enable(gl.DEPTH_TEST)
 let last=''
 return (yaw,pitch,opacity=1,jaw=0)=>{
 const key=yaw.toFixed(3)+','+pitch.toFixed(3)+','+opacity+','+jaw.toFixed(3)
 if(key!==last){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform2f(angle,yaw,pitch);gl.uniform1f(opacityLoc,opacity);gl.uniform1f(jawLoc,jaw)
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
 last=key
 }
 return canvas
 }
}

export function torsoMesh(){
 const verts=[],indices=[]
 function shape(id,c,r,tilt=0,deform=null,rows=22,cols=32){
 const start=verts.length/4
 for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
 const a=j*Math.PI*2/cols,b=(i/rows-.5)*Math.PI
 let x=Math.sin(a)*Math.cos(b),y=Math.sin(b),z=Math.cos(a)*Math.cos(b)
 if(deform)[x,y,z]=deform(x,y,z)
 const X=x*r[0],Y=y*r[1]
 verts.push(c[0]+X*Math.cos(tilt)-Y*Math.sin(tilt),c[1]+X*Math.sin(tilt)+Y*Math.cos(tilt),c[2]+z*r[2],id)
 if(i&&j){const k=start+i*(cols+1)+j;indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)}
 }
 }
 function tube(id,path,r){
 for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i]
 shape(id,a.map((v,j)=>(v+b[j])/2),[r,Math.hypot(a[0]-b[0],a[1]-b[1])*.5+r,r],Math.atan2(a[0]-b[0],b[1]-a[1]),null,14,20)
 }
 }
 for(const s of [-1,1]){
 shape(3,[s*.257,.493,-.035],[.226,.397,.255],s*.13,(x,y,z)=>[x*(1-.22*y),y-.12*z*z,z*(1-.18*y)])
 shape(4,[s*.198,-.245,-.215],[.102,.16,.083],-s*.23,(x,y,z)=>[x+s*.33*Math.exp(-12*y*y),y,z])
 tube(10,[[0,.785,0],[s*.18,.59,0]],.042)
 tube(11,[[0,-.18,-.12],[s*.19,-.24,-.16]],.017)
 }
 shape(10,[0,.87,0],[.06,.194,.06],0,(x,y,z)=>[x*(1+.06*Math.cos(y*37)),y,z])
 shape(11,[.022,.135,-.16],[.041,.63,.04])
 shape(12,[-.053,.11,-.16],[.037,.60,.037])
 shape(5,[.046,.39,.216],[.166,.216,.144],.55,(x,y,z)=>[x*(1+.21*y),y,z])
 tube(11,[[-.04,.48,.22],[-.075,.622,.18],[.01,.695,.16],[.083,.628,.08],[.08,.51,.04]],.036)
 tube(12,[[.048,.47,.26],[0,.574,.25],[.11,.609,.18]],.033)
 shape(6,[-.121,-.014,.093],[.344,.168,.212],.21,(x,y,z)=>[x,y*(1-.38*x),z])
 shape(7,[.234,-.094,.052],[.158,.205,.14],-.59,(x,y,z)=>[x+.39*y*y,y,z])
 shape(13,[.385,-.066,-.083],[.079,.138,.079],-.23)
 for(let i=0;i<6;i++){
 const path=[]
 for(let j=0;j<=10;j++)path.push([-.258+.052*j,-.333-i*.083+.036*Math.sin(j*.9+i*2),.035+.045*Math.cos(j*.87+i)])
 tube(8,path,.068)
 }
 tube(9,[[-.35,-.766,.06],[-.373,-.29,.06],[-.3,-.23,.12],[0,-.29,.14],[.32,-.22,.12],[.37,-.31,.06],[.34,-.75,.08],[.23,-.85,.09],[.05,-.835,.06],[0,-.99,.02]],.069)
 return {verts:new Float32Array(verts),indices:new Uint16Array(indices)}
}
const boxes=[[.045,.025,.405,.43],[.49,.037,.49,.42],[.033,.52,.43,.453],[.535,.49,.426,.49]]
const views={}
export function model(kind,yaw,pitch,opacity=1,jaw=0){
 if(typeof Image==='undefined')return null
 if(!views[kind]){
 const img=new Image()
 img.src=new URL((kind==='skeleton'||kind==='arms')?'./bone.webp':kind==='brain'?'./cortex.webp':kind==='torso'?'./anatomy.webp':'./skull.webp',import.meta.url).href
 views[kind]={img}
 }
 const v=views[kind]
 if(!v.img.naturalWidth)return null
 if(!v.draw){
 const mesh=(kind==='skeleton'||kind==='arms')?skeletonMesh(kind==='arms'):kind==='brain'?corticalMesh():kind==='torso'?torsoMesh():skullSurface(kind.startsWith('skull'))
 try{v.draw=renderer(v.img,boxes,mesh)}catch(e){console.warn(e)}
 if(!v.draw)v.draw=software(mesh,kind)
 }
 return v.draw(yaw,pitch,opacity,jaw)
}
export function jawPosition(y,z,jaw){
 const k=Math.max(0,Math.min(1,(-.505-y)/.03))
 const t=jaw*k*k*(3-2*k),c=Math.cos(t),s=Math.sin(t)
 return [-.16+c*(y+.16)-s*(z+.05),-.05+s*(y+.16)+c*(z+.05)]
}
// A depth buffer keeps the rear organs occluded on devices without WebGL.
function software({verts,indices},kind){
 const canvas=document.createElement('canvas')
 const n=512;canvas.width=canvas.height=n
 const ctx=canvas.getContext('2d'),pic=ctx.createImageData(n,n),depth=new Float32Array(n*n)
 const points=new Float32Array(verts.length)
 const colors=[0xd29582,0xb97766,0xe4ba9b,0xe38384,0x97372a,0xc52a33,0x87352a,0xf3aa83,0xe99879,0xc37061,0xe3b99c,0xde2937,0x306fa3,0x762643,0xe9dbbf,0xfff7de,0x201923,0xeaecee,0xe5d7bc]
 let last=''
 return (a,b,opacity=1,jaw=0)=>{
 const key=a.toFixed(2)+','+b.toFixed(2)+','+opacity+','+jaw.toFixed(3)
 if(last===key)return canvas
 last=key
 depth.fill(-10);pic.data.fill(0)
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b)
 for(let i=0;i<verts.length;i+=4){
 let y=verts[i+1],z=verts[i+2]
 if(jaw&&verts[i+3]>=14&&y<-.505)[y,z]=jawPosition(y,z,jaw)
 const x=verts[i],d=z*ca-x*sa
 points[i]=n*(.5+.455*(x*ca+z*sa));points[i+1]=n*(.5-.455*(y*cb+d*sb));points[i+2]=d*cb-y*sb
 }
 for(let i=0;i<indices.length;i+=3){
 const j=indices[i]*4,k=indices[i+1]*4,l=indices[i+2]*4
 const x=points[j],y=points[j+1],z=points[j+2],u=points[k]-x,v=points[k+1]-y,w=points[l]-x,h=points[l+1]-y,det=u*h-v*w
 if(Math.abs(det)<.001)continue
 const dz=points[k+2]-z,ez=points[l+2]-z
 const dx=(dz*h-ez*v)/det*n*.455,dy=(ez*u-dz*w)/det*n*.455
 const light=.55+.54*Math.max(0,(1+.35*dx+.56*dy)/Math.hypot(1,dx,dy))
 let rgb=colors[verts[j+3]]
 if(jaw>.02&&verts[j+2]>.54&&Math.abs(verts[j+1]+.52)<.013)rgb=0x17090a
 if(verts[j+3]===17&&verts[j+2]>.54){
 const iris=Math.hypot(Math.abs(verts[j])-.309,verts[j+1]-.005)
 if(iris<.098)rgb=iris<.038?0x091722:0x287d82
 }
 for(let Y=Math.ceil(y+Math.min(0,v,h));Y<=y+Math.max(0,v,h);Y++)
 for(let X=Math.ceil(x+Math.min(0,u,w));X<=x+Math.max(0,u,w);X++){
 const t=((X-x)*h-(Y-y)*w)/det,s=((Y-y)*u-(X-x)*v)/det
 if(t<0||s<0||t+s>1)continue
 const index=Y*n+X,d=z+t*dz+s*ez
 if(depth[index]>=d)continue
 depth[index]=d
 for(let c=0;c<3;c++)pic.data[index*4+c]=((rgb>>(16-8*c))&255)*light
 pic.data[index*4+3]=verts[j+3]===14&&verts[j+1]>-.22&&(verts[j+2]<.35||verts[j+1]>.15)?255*opacity:255
 }
 }
 ctx.putImageData(pic,0,0);return canvas
 }
}
