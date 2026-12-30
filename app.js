import {model as anatomyModel} from './cortex.js'
let orbitDrag=null
function orbitView(kind){
 params.view=kind;params.orbit=0;params.elevation=0;params.spin=false;params.boneOpacity=.38;params.eyes=true
 orbitDrag=null;renderControls()
}
function showModel(){
 const a=params.orbit*Math.PI/180,b=params.elevation*Math.PI/180
 const skull=params.view==='skull'
 const surface=anatomyModel(skull&&!params.eyes?'emptySkull':params.view,a,b)
 const size=Math.min(W*.96,H*.81)
 const g=ctx.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.max(W,H)*.62)
 g.addColorStop(0,'#203852');g.addColorStop(1,'#050912');ctx.fillStyle=g;ctx.fillRect(0,0,W,H)
 if(surface)ctx.drawImage(surface,(W-size)/2,(H-size)/2+H*.045,size,size)
 if(skull&&surface){
 const brain=anatomyModel('brain',a,b)
 if(brain){
 const diameter=size*.712
 const y=H*.545-size*.455*.246*Math.cos(b)
 ctx.save()
 ctx.globalAlpha=1-params.boneOpacity
 const front=Math.max(0,Math.cos(a)*Math.cos(b))
 const edge=H*.545-size*.455*(.158+.43*Math.sin(b))*front
 ctx.beginPath();ctx.rect(0,0,W,Math.max(0,edge+size*(1-front)));ctx.clip()
 ctx.drawImage(brain,(W-diameter)/2,y-diameter/2,diameter,diameter)
 ctx.restore()
 }
 }
 label((skull?tr(['Skull','두개골','Bosh suyagi']):params.view==='brain'?tr(['Brain','뇌','Miya']):tr(['Organs','장기','A’zolar']))+'  ·  '+Math.round(params.orbit)+'°',W/2,H*.09,'#dff6ff',13)
}
function syncOrbit(){
 for(const k of ['orbit','elevation']){
 const i=$('ctrl-'+k)
 if(i){i.value=Math.round(params[k]);i.previousElementSibling.querySelector('span').textContent=i.value}
 }
}
canvasEvents()
function canvasEvents(){
 const node=document.getElementById('view')
 for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
 node.addEventListener(name,e=>{
 if(mode!=='xray'||!params.view)return
 e.stopImmediatePropagation()
 if(name==='pointerdown'){
 node.setPointerCapture(e.pointerId);orbitDrag={id:e.pointerId,x:e.clientX,y:e.clientY}
 }else if(orbitDrag?.id===e.pointerId){
 if(name!=='pointermove'){orbitDrag=null;return}
 params.orbit=(params.orbit+360+(e.clientX-orbitDrag.x)*360/W)%360
 params.elevation=clamp(params.elevation+(e.clientY-orbitDrag.y)*180/H,-90,90)
 orbitDrag.x=e.clientX;orbitDrag.y=e.clientY;syncOrbit()
 }
 },true)
 }
}
import {headFilter} from './head.js'
let headTrack=headFilter()
const capture=document.createElement('canvas'),captureCtx=capture.getContext('2d',{alpha:false})
let captured=false
function snapshot(video){
 const w=video.videoWidth,h=video.videoHeight
 if(!w||!h)return video
 if(capture.width!==w||capture.height!==h){
  capture.width=w;capture.height=h;headTrack=headFilter()
 }
 captureCtx.drawImage(video,0,0,w,h)
 captured=true
 return capture
}
import {sample,spread} from './body.js'
let pose=[],poseModel,loading=false,lastPose=-1,retry=0,anchor
const touches=new Map()
async function detectBody(v,now){
 if(loading||now<retry||now-lastPose<45)return
 if(!poseModel){
 loading=true
 try{
 const {mp,files}=await visionRuntime()
 poseModel=await mp.PoseLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task'},runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.35,minPosePresenceConfidence:.35,minTrackingConfidence:.4})
 }catch{retry=performance.now()+15000}finally{loading=false}
 return
 }
 lastPose=now
 try{const next=poseModel.detectForVideo(v,now).landmarks[0]||[]
 pose=next.map((q,i)=>{
 const old=pose[i]
 if(!old||old.visibility<.45)return q
 const alpha=Math.min(1,.42+8*Math.hypot(old.x-q.x,old.y-q.y))
 return {...q,x:old.x+(q.x-old.x)*alpha,y:old.y+(q.y-old.y)*alpha}
 })}catch{pose=[];retry=now+3000}
}
let windows=[],selected=0
function scans(){
 const items=windows.slice()
 items[selected]={...scanCenter,size:params.xraySize}
 return items
}
function selectWindow(i,items=scans()){
 windows=items
 selected=i
 const item=items[i]
 if(item){scanCenter={x:item.x,y:item.y};params.xraySize=item.size}
 anchor=null;params.xrayScan=!!item;params.xrayFrame=true;renderControls()
}
function windowControls(btn){
 btn(tr(['+ Add frame','+ 프레임 추가','+ Ramka qo‘shish']),()=>{
 const items=params.xrayScan?scans():[]
 const n=items.length
 items.push({x:n%2?.69:.35,y:n===0?.38:.58,size:.42})
 selectWindow(n,items)
 })
 if(!params.xrayScan)return
 const n=scans().length
 if(n>1)btn(tr(['Next frame','다음 프레임','Keyingi ramka'])+' · '+(selected+1)+'/'+n,()=>selectWindow((selected+1)%n))
 btn(tr(['Remove frame','프레임 삭제','Ramkani o‘chirish'])+' '+(selected+1),()=>{
 const items=scans();items.splice(selected,1);selectWindow(Math.max(0,selected-1),items)
 })
}
function gesture(points){
 if(!params.xrayScan&&points.length<2)return
 const r=source==='camera'?fit():{x:0,y:0,width:W,height:H}
 if(!r)return
 if(points.length===1&&anchor?.d!=null)return
 if(points.length===1&&!anchor){
 const x=points[0].x*W,y=points[0].y*H
 const hits=scans().map((v,i)=>({...scanBounds(r,v),i})).filter(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h)
 if(hits.length&&!hits.some(b=>b.i===selected))selectWindow(hits.at(-1).i)
 }
 const g=spread(points.map(p=>scanPosition(p,r,W,H)).filter(Boolean),r.width,r.height,anchor?.drag?null:anchor,params.xraySize)
 anchor=g?.anchor||(g?{drag:true}:null)
 if(!g)return
 scanCenter={x:g.x,y:g.y}
 params.xraySize=+g.size.toFixed(2)
 if(!params.xrayScan||!params.xrayFrame){params.xrayFrame=params.xrayScan=true;renderControls()}
 const input=$('ctrl-xraySize')
 if(input){input.value=params.xraySize;input.previousElementSibling.querySelector('span').textContent=params.xraySize}
}
import {clamp,handInput,stringHits,modes,notes,circuitConnected,nearestComponent,cameraFit,overlayPoint,viewportHandInput,handEdges,facePaths} from './core.js';
import {renderXray,demoXray,scanPosition,scanBounds} from './xray.js';
const $=id=>document.getElementById(id);
const modeMeta={
 trace:['⌖',['Live Trace','라이브 트레이스','Jonli kuzatuv'],['Camera overlay','카메라 오버레이','Kamera ustidagi tasvir'],['See hand and face landmarks directly on the live camera.','실시간 카메라 영상 위에서 손과 얼굴 랜드마크를 확인하세요.','Qo‘l va yuz nuqtalarini jonli kamera tasviri ustida ko‘ring.'],['Enable the camera, show your hands or face, and choose an overlay.','카메라를 켜고 손이나 얼굴을 보여 주세요.','Kamerani yoqing, qo‘l yoki yuzni ko‘rsating.']],
 xray:['⊕',['X-Ray','엑스레이','X-Ray'],['Full body','전신','Butun tana'],['Full-body skeleton simulation. Keep your head and feet in view.','전신 골격 시뮬레이션입니다. 머리부터 발까지 보여 주세요.','Skelet simulyatsiyasi. Boshdan oyoq kameraga sig‘ing.'],['Enable scan window, then pinch to move. Pinch with both hands and spread to resize. Two-finger touch works too.','스캔 창을 켜고 한 손으로 집어 이동하고 두 손으로 집어 벌리면 확대됩니다. 두 손가락 터치도 가능합니다.','Skaner oynasini yoqing va barmoqlarni tutashtirib suring. Ikkala qo‘lda tutashtirib, qo‘llarni yoying. Ekranda ikki barmoq ham ishlaydi.']],
 forge:['◇',['Holo Forge','홀로 포지','Holo Forge'],['Sculpture control','3D 조형 제어','3D obyekt boshqaruvi'],['Rotate and scale a luminous 3D form.','빛나는 3D 형태를 회전하고 확대하세요.','Yorug‘ 3D obyektni aylantiring va kattalashtiring.'],['Drag to rotate. Pinch or press and move vertically to scale.','드래그로 회전. 집거나 누른 채 세로로 움직여 크기 조절.','Aylantirish uchun suring. Chimchilab yoki bosib vertikal suring.']],
 particles:['✦',['Particle Lab','파티클 랩','Particle Lab'],['Interactive physics','입자 시뮬레이션','Zarrachalar fizikasi'],['Shape a flowing particle field with your movement.','손 움직임으로 입자 흐름을 제어하세요.','Harakat orqali zarrachalar oqimini boshqaring.'],['Move to attract particles; press or pinch to repel them.','움직이면 끌어당기고, 집거나 누르면 밀어냅니다.','Harakat bilan torting, bosib yoki chimchilab itaring.']],
 draw:['⌁',['Air Canvas','에어 캔버스','Air Canvas'],['Freeform drawing','공중 드로잉','Havoda chizish'],['Paint luminous strokes in the virtual space.','가상 공간에 빛나는 선을 그리세요.','Virtual maydonda yorug‘ chiziqlar chizing.'],['Press or pinch to draw. Release to lift the brush.','집거나 누르면 그립니다. 놓으면 붓을 뗍니다.','Bosib yoki chimchilab chizing; qo‘yib yuborib to‘xtating.']],
 strings:['≋',['Air Strings','에어 스트링','Air Strings'],['Virtual instrument','가상 악기','Virtual cholg‘u'],['Pluck six independent synthesized strings.','여섯 개의 가상 현을 연주하세요.','Oltita mustaqil virtual torni chaling.'],['Enable sound, then hold a pinch or press and cross a string.','사운드를 켠 뒤 집거나 누른 채 현을 가로지르세요.','Ovozni yoqing, chimchilab yoki bosib torlarni kesib o‘ting.']],
 circuits:['⌘',['Virtual Circuits','가상 회로','Virtual Circuits'],['Circuit sandbox','회로 실습','Elektronika laboratoriyasi'],['Assemble an illustrative battery, resistor and LED circuit.','배터리, 저항, LED로 예시 회로를 구성하세요.','Batareya, rezistor va LED zanjirini yig‘ing.'],['Drag each component to its outlined socket; then toggle power.','부품을 지정된 위치로 옮긴 다음 전원을 켜세요.','Qismlarni belgilangan joyga suring, keyin quvvatni yoqing.']],
 portal:['◎',['Gesture Portal','제스처 포털','Gesture Portal'],['Spatial illusion','공간 시각화','Fazoviy effekt'],['Open a layered geometric portal in the viewport.','화면에서 기하학적 포털을 열어 보세요.','Ekranda geometrik virtual portal oching.'],['Pinch or press to open; move horizontally to tilt.','집거나 누르면 열리고, 좌우 이동으로 기울입니다.','Chimchilab yoki bosib oching, yon tomonga surib eging.']]
};
const dict={
 overlay:['Live overlays','실시간 오버레이','Jonli effektlar'],handOverlay:['Hand skeleton','손 골격','Qo‘l skeleti'],handOverlayDesc:['21 points per tracked hand','손당 21개 점','Har qo‘lga 21 nuqta'],faceOverlay:['Face contour','얼굴 윤곽','Yuz konturi'],faceOverlayDesc:['Local face landmarks, not recognition','로컬 얼굴 랜드마크, 신원 인식 아님','Mahalliy yuz nuqtalari, shaxsni tanimaydi'],facePoints:['Face points','얼굴 점','Yuz nuqtalari'],
 local:['Local processing','로컬 처리','Qurilmada ishlov'],experiments:['EXPERIMENTS','실험','TAJRIBALAR'],engine:['21 landmarks / hand','손당 21개 랜드마크','Har qo‘lga 21 nuqta'],privacy:['Camera frames stay on your device. No recording.','카메라 영상은 기기에서만 처리되며 녹화하지 않습니다.','Kamera kadrlari qurilmada qoladi. Yozib olinmaydi.'],workspace:['Workspace','작업 공간','Ish maydoni'],reset:['↻ Reset scene','↻ 장면 초기화','↻ Tiklash'],viewport:['Interactive viewport','인터랙티브 뷰','Interaktiv ekran'],camera:['Enable camera','카메라 켜기','Kamerani yoqish'],demo:['Pointer demo','포인터 데모','Demo'],flip:['Flip','전환','Almashtirish'],notice:['Try the demo with your mouse or touch. Camera is optional.','마우스나 터치로 데모를 체험하세요. 카메라는 선택 사항입니다.','Sichqoncha yoki barmoq bilan sinang. Kamera ixtiyoriy.'],tracking:['Tracking inspector','추적 정보','Tracking nazorati'],preview:['Input preview','입력 미리보기','Kirish tasviri'],previewDetail:['Simulated hand input','시뮬레이션 입력','Sun’iy qo‘l tasviri'],hands:['Hands','손','Qo‘llar'],points:['AI points','AI 점','AI nuqtalar'],gesture:['Gesture','제스처','Ishora'],controls:['Scene controls','장면 설정','Sozlamalar'],how:['How to interact','사용 방법','Boshqarish'],input:['Input','입력','Kirish'],inputDesc:['Pointer or camera landmarks','포인터 또는 카메라 랜드마크','Pointer yoki kamera nuqtalari'],interpret:['Interpret','분석','Tahlil'],interpretDesc:['Pinch, position & motion','집기, 위치 및 움직임','Chimchilash, joylashuv, harakat'],render:['Render','렌더링','Tasvirlash'],renderDesc:['Local interactive graphics','로컬 인터랙티브 그래픽','Mahalliy interaktiv grafika'],footer:['Experimental interface · no spatial calibration','실험용 인터페이스 · 공간 보정 없음','Tajriba interfeysi · fazoviy kalibrlash yo‘q']
};
let lang=localStorage.getItem('holo-lang')||'en';if(!['en','ko','uz'].includes(lang))lang='en';const ix=()=>['en','ko','uz'].indexOf(lang); const tr=(a)=>a[ix()]; const t=k=>tr(dict[k]||[k,k,k]);const canvas=$('view'),ctx=canvas.getContext('2d');let W=0,H=0,dpr=1,mode='trace',source='demo',pointer={x:.5,y:.5,pinch:false},prev=null, active=false, angle=0,scale=1, strokes=[],stroke=null,particle=[],vibes=new Array(6).fill(0),portal=.15,positions=[],grab=-1,power=false,audioCtx=null,sound=false,volume=.18,params={organs:true,xrayOpacity:.92,xrayFrame:true,xraySize:.82,xrayScan:false,xrayWire:false,density:700,speed:1,color:'#50e4dd',width:4,scale:1},last=performance.now(),fps=0,frameCounter=0, fpsTime=last,model=null,stream=null,epoch=0,facing='user',lastVideo=-1,tracked=[],cameraReady=false,faceModel=null,facePending=null,faceTracked=[],faceStatus='idle',lastFace=0,mpRuntime=null,scanCenter={x:.48,y:.5},scanDrag=false;
function resize(){let r=canvas.getBoundingClientRect();dpr=Math.min(2,devicePixelRatio||1);W=r.width;H=r.height;canvas.width=Math.max(1,Math.round(W*dpr));canvas.height=Math.max(1,Math.round(H*dpr));ctx.setTransform(dpr,0,0,dpr,0,0)}new ResizeObserver(resize).observe(canvas);resize();
function notice(text){$('notice').textContent=text}
function setMode(next){mode=next;reset();renderLabels()}
function reset(){headTrack=headFilter();captured=false;params.turn=0;params.film=true;params.view=null;params.section=false;windows=[];selected=0;pose=[];anchor=null;touches.clear();params.xrayScan=false;scanCenter={x:.48,y:.5};scanDrag=false;angle=0;scale=1;strokes=[];stroke=null;vibes.fill(0);portal=.15;positions=[{x:.22,y:.79},{x:.5,y:.79},{x:.78,y:.79}];grab=-1;power=false;prev=null;particle=Array.from({length:1200},()=>({x:Math.random(),y:Math.random(),vx:0,vy:0}));renderControls()}
function renderLabels(){
 document.documentElement.lang=lang;$('lang').value=lang;document.querySelectorAll('[data-t]').forEach(el=>{if(el.id==='notice'&&source!=='demo')return;el.textContent=t(el.dataset.t)});
 $('modes').replaceChildren(...modes.map(m=>{const b=document.createElement('button');b.className='mode-button';b.dataset.mode=m;b.setAttribute('aria-pressed',m===mode);const a=document.createElement('span');a.className='ico';a.textContent=modeMeta[m][0];const c=document.createElement('span');c.textContent=tr(modeMeta[m][1]);const sub=document.createElement('small');sub.textContent=tr(modeMeta[m][2]);c.append(sub);b.append(a,c);b.onclick=()=>setMode(m);return b}));
 $('mode-title').textContent=tr(modeMeta[mode][1]);const dot=document.createElement('span');dot.textContent='.';$('mode-title').append(dot);$('crumb-mode').textContent=tr(modeMeta[mode][1]);$('mode-description').textContent=tr(modeMeta[mode][3]);$('instructions').textContent=tr(modeMeta[mode][4]);$('stage-hint').textContent=source==='demo'?'POINTER / TOUCH':'HAND LANDMARKS';renderControls();
}
function renderControls(){
 const node=$('mode-controls');node.replaceChildren();
 function range(label,key,min,max,step){const wrap=document.createElement('div');wrap.className='control';let lab=document.createElement('label');lab.htmlFor='ctrl-'+key;lab.textContent=label;const out=document.createElement('span');out.textContent=params[key];lab.append(out);let inp=document.createElement('input');inp.id='ctrl-'+key;inp.type='range';inp.min=min;inp.max=max;inp.step=step;inp.value=params[key];inp.oninput=()=>{params[key]=Number(inp.value);out.textContent=inp.value};wrap.append(lab,inp);node.append(wrap)}
 function btn(label,fn){let b=document.createElement('button');b.className='secondary';b.textContent=label;b.onclick=fn;node.append(b)}
 if(mode==='trace'){const p=document.createElement('p');p.textContent=tr(['Overlay positions follow the camera image.','오버레이는 카메라 영상 위치를 따릅니다.','Effektlar kamera tasviridagi nuqtalarni kuzatadi.']);node.append(p)}
 if(mode==='xray'){
 if(!params.view)btn(params.film?tr(['Full anatomy','전신 해부도','Butun tana']):tr(['Skull scan','두개골 스캔','Bosh skaneri']),()=>{params.film=!params.film;pose=[];params.xrayScan=false;renderControls()})
 if(params.view!=='skull')btn(tr(['Skull 360°','두개골 360°','Bosh suyagi 360°']),()=>orbitView('skull'))
 if(params.view!=='brain')btn(tr(['Brain 360°','뇌 360°','Miya 360°']),()=>orbitView('brain'))
 if(params.view!=='torso')btn(tr(['Organs 360°','장기 360°','A’zolar 360°']),()=>orbitView('torso'))
 if(params.view){
 btn(tr(['Back to X-Ray','엑스레이로 돌아가기','X-Rayga qaytish']),()=>orbitView(null))
 if(params.view==='skull'){
 range(tr(['Skull opacity','두개골 불투명도','Suyak xiraligi']),'boneOpacity',0,1,.01)
 btn(params.eyes?tr(['Hide eyes','눈 숨기기','Ko‘zlarni yashirish']):tr(['Show eyes','눈 보이기','Ko‘zlarni ko‘rsatish']),()=>{params.eyes=!params.eyes;renderControls()})
 }
 range(tr(['Rotation °','회전 °','Burilish °']),'orbit',0,360,1)
 range(tr(['Tilt °','기울기 °','Egilish °']),'elevation',-90,90,1)
 const tip=document.createElement('p')
 tip.textContent=tr(['Drag to rotate · Anatomical simulation','드래그하여 회전 · 모의 해부도','Aylantirish uchun suring · Anatomik simulyatsiya'])
 node.append(tip);return
 }
 btn(params.section?tr(['Normal eyes','눈 보기','Oddiy ko‘z']):tr(['Eye cross-section','안구 단면','Ko‘z kesimi']),()=>{params.film=false;params.organs=true;params.section=!params.section;renderControls()})
 windowControls(btn);
 if(source==='demo')range(tr(['Head turn °','머리 회전 °','Bosh burilishi °']),'turn',-89,89,1);
 btn(params.organs?tr(['Bones only','뼈만 보기','Faqat suyaklar']):tr(['Show organs & vessels','장기와 혈관 보기','A’zolar va tomirlarni ko‘rsatish']),()=>{params.film=false;params.organs=!params.organs;renderControls()});range(tr(['Scan size','스캔 크기','Skaner o‘lchami']),'xraySize',.20,1,.02);range(tr(['Overlay opacity','오버레이 투명도','Effekt shaffofligi']),'xrayOpacity',.15,1,.05);btn(params.xrayScan?tr(['Full anatomy view','전체 해부학 보기','To‘liq suyak ko‘rinishi']):tr(['Use scan window','스캔 창 사용','Skaner oynasiga o‘tish']),()=>{params.xrayScan=!params.xrayScan;renderControls()});btn(params.xrayWire?tr(['Soft surface','부드러운 표면','Yumshoq tasvir']):tr(['Detailed mesh','상세 메시','Batafsil mesh']),()=>{params.xrayWire=!params.xrayWire;renderControls()});btn(params.xrayFrame?tr(['Hide tracking frames','추적 프레임 숨기기','Ramkani yashirish']):tr(['Show tracking frames','추적 프레임 표시','Ramkani ko‘rsatish']),()=>{params.xrayFrame=!params.xrayFrame;renderControls()});const p=document.createElement('p');p.textContent=tr(['Simulated anatomy · not medical imaging.','모의 해부학 · 의료 영상 아님.','Sun’iy anatomiya · tibbiy tasvir emas.']);node.append(p)}
 if(mode==='forge'){range(tr(['Scale','크기','O‘lcham']),'scale',.5,1.8,.05);range(tr(['Rotation speed','회전 속도','Aylanish tezligi']),'speed',0,2,.1)}
 if(mode==='particles'){range(tr(['Particle count','입자 수','Zarrachalar soni']),'density',100,1200,50);range(tr(['Motion','움직임','Harakat']),'speed',.2,2,.1)}
 if(mode==='draw'){range(tr(['Brush width','붓 두께','Chiziq qalinligi']),'width',1,12,1);let n=document.createElement('input');n.type='color';n.setAttribute('aria-label','Brush color');n.value=params.color;n.oninput=()=>params.color=n.value;node.append(n);btn(tr(['Clear drawing','그림 지우기','Rasmni tozalash']),()=>{strokes=[];stroke=null})}
 if(mode==='strings'){btn(sound?tr(['Mute sound','음소거','Ovozni o‘chirish']):tr(['Enable sound','소리 켜기','Ovozni yoqish']),async()=>{try{if(!sound){audioCtx??=new AudioContext();await audioCtx.resume();sound=true}else sound=false;renderControls()}catch{notice('Audio is unavailable in this browser.')}})}
 if(mode==='circuits'){btn(power?tr(['Power off','전원 끄기','Quvvatni o‘chirish']):tr(['Power on','전원 켜기','Quvvatni yoqish']),()=>{power=!power;renderControls()})}
 if(mode==='portal'){range(tr(['Expansion speed','확장 속도','Ochish tezligi']),'speed',.2,2,.1)}
}
function line(a,b,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
function circle(x,y,r,col,fill=false){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);if(fill){ctx.fillStyle=col;ctx.fill()}else{ctx.strokeStyle=col;ctx.lineWidth=1;ctx.stroke()}}
function label(text,x,y,color='#a7bbd2',size=11){ctx.fillStyle=color;ctx.font=size+'px ui-monospace, monospace';ctx.textAlign='center';ctx.fillText(text,x,y)}
function background(){let g=ctx.createRadialGradient(W*.5,H*.44,0,W*.5,H*.44,W*.68);g.addColorStop(0,'#122b3d');g.addColorStop(.55,'#0a1828');g.addColorStop(1,'#070d18');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);for(let x=-W;x<W*2;x+=W/10)line([W*.5+(x-W*.5)*.08,H*.52],[x,H],'#20354766');for(let i=0;i<9;i++){let y=H*.52+H*.48*(i/8)**2;line([0,y],[W,y],'#20354777')}for(let x=20;x<W;x+=26)for(let y=20;y<H*.51;y+=26){ctx.fillStyle='#36536b55';ctx.fillRect(x,y,1,1)}}
function effectCenter(){return source==='camera'&&tracked.length?{x:pointer.x*W,y:pointer.y*H}:{x:W*.5,y:H*.46}}
function project(x,y,z){const ca=Math.cos(angle),sa=Math.sin(angle),cx=x*ca-z*sa,cz=x*sa+z*ca;const tilt=.33, cy=y*Math.cos(tilt)-cz*Math.sin(tilt),zz=y*Math.sin(tilt)+cz*Math.cos(tilt);let k=Math.min(W,H)*.28*scale*params.scale/(3.9+zz)*3.2;const c=effectCenter();return [c.x+cx*k,c.y+cy*k]}
function knot(u,v){const r=.22,R=.62,theta=3*u,phi=2*u;return [(R+r*Math.cos(v))*Math.cos(theta)*(.75+.24*Math.cos(phi)),(R+r*Math.cos(v))*Math.sin(theta)*(.75+.24*Math.cos(phi)),.54*Math.sin(phi)+r*Math.sin(v)]}
function forge(dt){angle+=(.35*params.speed)*dt;if(active){angle+=(pointer.x-.5)*dt*3;scale=clamp(1.4-pointer.y,.55,1.4)}const {x:cx,y:cy}=effectCenter(),rad=Math.min(W,H)*.34;ctx.save();ctx.setLineDash([3,7]);circle(cx,cy,rad,'#4ce0d155');ctx.restore();for(let j=0;j<16;j++){let a=[];for(let i=0;i<=100;i++)a.push(project(...knot(i/100*Math.PI*2,j/16*Math.PI*2)));for(let i=1;i<a.length;i++)line(a[i-1],a[i],j%4?'#50ddea77':'#7afff4b0',j%4?.6:1.1)}for(let i=0;i<64;i++){let a=[];for(let j=0;j<=16;j++)a.push(project(...knot(i/64*Math.PI*2,j/16*Math.PI*2)));for(let j=1;j<a.length;j++)line(a[j-1],a[j],i%7?'#a4ddff55':'#ffb876aa',.85)}label('HOLO / 3D FORM',cx,H*.85,'#75bacc');label('ROT '+(angle*180/Math.PI%360).toFixed(0)+'°  ·  SCALE '+(scale*params.scale).toFixed(2)+'×',cx,H*.89)}
function particles(dt){const n=params.density;ctx.globalCompositeOperation='lighter';for(let i=0;i<n;i++){let p=particle[i];let dx=(pointer.x-p.x),dy=(pointer.y-p.y),d=Math.max(.025,Math.hypot(dx,dy)),force=(active?-1:1)*.0014*params.speed/(d+.06);p.vx=(p.vx+dx*force*.1)*.97;p.vy=(p.vy+dy*force*.1)*.97;p.x+=p.vx*dt*45;p.y+=p.vy*dt*45;if(p.x<0||p.x>1||p.y<0||p.y>1){p.x=Math.random();p.y=Math.random();p.vx=p.vy=0}ctx.fillStyle=i%5?'#38ccf9b0':'#ffb967cc';ctx.fillRect(p.x*W,p.y*H,i%6?1.6:2.6,i%6?1.6:2.6)}ctx.globalCompositeOperation='source-over';circle(pointer.x*W,pointer.y*H,25,active?'#ffbd78':'#62f6db');label(n+' PARTICLES',W*.5,H*.91)}
function draw(){for(const s of strokes){ctx.strokeStyle=s.color;ctx.lineWidth=s.width;ctx.lineJoin='round';ctx.lineCap='round';ctx.shadowColor=s.color;ctx.shadowBlur=7;ctx.beginPath();s.points.forEach((p,i)=>i?ctx.lineTo(p.x*W,p.y*H):ctx.moveTo(p.x*W,p.y*H));ctx.stroke();ctx.shadowBlur=0}if(strokes.length===0)label('PRESS / PINCH TO DRAW',W*.5,H*.48,'#7592ad',14)}
function playTone(i){vibes[i]=1;if(!sound||!audioCtx||audioCtx.state!=='running')return;let o=audioCtx.createOscillator(),g=audioCtx.createGain(),n=audioCtx.currentTime;o.type='triangle';o.frequency.value=notes[i];g.gain.setValueAtTime(volume,n);g.gain.exponentialRampToValueAtTime(.001,n+.38);o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(n+.4)}
function strings(dt){for(let i=0;i<6;i++){let y=H*(.25+i*.1);vibes[i]=Math.max(0,vibes[i]-dt*1.8);ctx.beginPath();for(let j=0;j<=64;j++){let x=W*(.12+.76*j/64),yy=y+Math.sin(j/64*Math.PI*3+performance.now()*.018)*vibes[i]*12*Math.sin(j/64*Math.PI);if(j)ctx.lineTo(x,yy);else ctx.moveTo(x,yy)}ctx.strokeStyle=vibes[i]>.1?'#ffc077':'#58dcd9';ctx.lineWidth=1.8;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=8;ctx.stroke();ctx.shadowBlur=0;label(String(i+1),W*.07,y+4);label(notes[i].toFixed(0)+'Hz',W*.92,y+4)}}
function circuits(){const on=power&&circuitConnected(positions);let target=[.27,.5,.73];for(let i=0;i<3;i++){let x=target[i]*W,y=.53*H;ctx.setLineDash([5,5]);ctx.strokeStyle='#4c8d9b';ctx.strokeRect(x-W*.08,y-H*.065,W*.16,H*.13);ctx.setLineDash([]);if(i<2)line([x+W*.08,y],[target[i+1]*W-W*.08,y],on?'#6fffe0':'#425a7a',2)}line([W*.27,H*.465],[W*.27,H*.34],on?'#6fffe0':'#425a7a',2);line([W*.27,H*.34],[W*.73,H*.34],on?'#6fffe0':'#425a7a',2);line([W*.73,H*.34],[W*.73,H*.465],on?'#6fffe0':'#425a7a',2);positions.forEach((p,i)=>{let x=p.x*W,y=p.y*H;ctx.fillStyle='#19364a';ctx.strokeStyle=on?'#6fffe0':'#548da8';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(x-W*.073,y-H*.055,W*.146,H*.11,8);ctx.fill();ctx.stroke();label(['+ −','/\\/\\','LED'][i],x,y+4,i===2&&on?'#fff09b':'#cde9f8',14);if(i===2&&on){ctx.shadowColor='#ffd86a';ctx.shadowBlur=24;circle(x,y,12,'#ffc55c',true);ctx.shadowBlur=0}});label(on?'CLOSED / LED ON':power?'OPEN / CHECK COMPONENTS':'POWER OFF',W*.5,H*.19,on?'#74fce1':'#a6bed1',13)}
function portalDraw(dt){portal=clamp(portal+(active?1:-.7)*dt*params.speed,.15,1);const x=source==='camera'&&tracked.length?pointer.x*W:W*.5+(pointer.x-.5)*W*.15,y=source==='camera'&&tracked.length?pointer.y*H:H*.48,r=Math.min(W,H)*.37*portal;for(let i=0;i<20;i++){ctx.save();ctx.translate(x,y);ctx.rotate(i*.09+performance.now()*.00025);ctx.scale(1,.8);ctx.strokeStyle=i%5===0?'#ffc479':'#4bdcec88';ctx.lineWidth=i%5===0?2:1;ctx.beginPath();let rr=r*(1-i/22);for(let j=0;j<=6;j++){let a=j/6*Math.PI*2;let px=Math.cos(a)*rr,py=Math.sin(a)*rr;j?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke();ctx.restore()}label('PORTAL '+Math.round(portal*100)+'%',W*.5,H*.9,'#7bdbe4')}
function applyInput(p){if(!p){active=false;prev=null;stroke=null;grab=-1;return}pointer=p;active=!!p.pinch;if(mode==='draw'){if(active){if(!stroke){stroke={color:params.color,width:params.width,points:[]};strokes.push(stroke);if(strokes.length>180)strokes.shift()}if(stroke.points.length<5000)stroke.points.push({x:p.x,y:p.y})}else stroke=null}if(mode==='strings')for(const i of stringHits(prev,p))playTone(i);if(mode==='circuits'){if(active){if(grab<0)grab=nearestComponent(positions,p.x,p.y);if(grab>=0)positions[grab]={x:p.x,y:p.y}}else if(grab>=0){let target={x:[.27,.5,.73][grab],y:.53};if(Math.hypot(positions[grab].x-target.x,positions[grab].y-target.y)<.09)positions[grab]=target;grab=-1}}prev={...p}}
function eventPoint(e,down){let r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height),pinch:down}}
function moveScan(e){touches.set(e.pointerId,eventPoint(e,true));gesture([...touches.values()])}
canvas.addEventListener('pointerdown',e=>{if(mode==='xray'){if(!params.xrayScan)return;if(!touches.size)anchor=null;scanDrag=true;canvas.setPointerCapture(e.pointerId);moveScan(e);return}if(source!=='demo')return;canvas.setPointerCapture(e.pointerId);applyInput(eventPoint(e,true))});canvas.addEventListener('pointermove',e=>{if(mode==='xray'){if(touches.has(e.pointerId))moveScan(e);return}if(source==='demo')applyInput(eventPoint(e,e.buttons>0||active))});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{if(touches.delete(e.pointerId)){anchor=null;touches.clear()}scanDrag=touches.size>0;if(source==='demo')applyInput({...pointer,pinch:false})});canvas.addEventListener('keydown',e=>{if(mode==='xray'&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();scanCenter={x:clamp(scanCenter.x+(e.key==='ArrowRight'?.04:e.key==='ArrowLeft'?-.04:0)),y:clamp(scanCenter.y+(e.key==='ArrowDown'?.04:e.key==='ArrowUp'?-.04:0))};return}if(source!=='demo')return;const delta={ArrowLeft:[-.03,0],ArrowRight:[.03,0],ArrowUp:[0,-.03],ArrowDown:[0,.03]};if(e.key===' '){e.preventDefault();applyInput({...pointer,pinch:!active})}else if(delta[e.key]){e.preventDefault();applyInput({x:clamp(pointer.x+delta[e.key][0]),y:clamp(pointer.y+delta[e.key][1]),pinch:active})}});
function fit(){const v=$('video');return cameraFit(W,H,v.videoWidth,v.videoHeight)}
function mirrored(){return facing==='user'}
function cameraBackdrop(){const v=mode==='xray'&&captured?capture:$('video'),r=fit();ctx.fillStyle='#08090e';ctx.fillRect(0,0,W,H);if(!r||(v!==capture&&v.readyState<2))return;ctx.save();if(mirrored()){ctx.translate(r.x+r.width,r.y);ctx.scale(-1,1);ctx.drawImage(v,0,0,r.width,r.height)}else ctx.drawImage(v,r.x,r.y,r.width,r.height);ctx.restore()}
function overlayPath(points,indices,r,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();let started=false;for(const i of indices){const p=overlayPoint(points[i],r,mirrored());if(!p){started=false;continue}if(started)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);started=true}ctx.stroke()}
function overlays(){const r=fit();if(!r)return;ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.width,r.height);ctx.clip();
 if($('hand-overlay').checked)for(const h of tracked){for(const e of handEdges)overlayPath(h,e,r,'#80fae6',2);for(const l of h){const p=overlayPoint(l,r,mirrored());if(p){circle(p.x,p.y,3,'#c5fff1',true);circle(p.x,p.y,5,'#81fae678')}}}
 if($('face-overlay').checked)for(const f of faceTracked){for(const path of facePaths)overlayPath(f,path,r,'#e0c9ffbb',1.25);for(const i of [1,10,33,263,61,291,152,168,234,454]){const p=overlayPoint(f[i],r,mirrored());if(p){ctx.strokeStyle='#f0e1ff';ctx.lineWidth=1;ctx.strokeRect(p.x-3,p.y-3,6,6)}}}
 ctx.restore();
}
function trace(){if(source==='demo'){label(tr(['CAMERA PREVIEW','카메라 미리보기','KAMERA TASVIRI']),W*.5,H*.45,'#d6c7ff',20);label(tr(['Enable camera to see live overlays','카메라를 켜서 실시간 오버레이를 확인하세요','Jonli effektlar uchun kamerani yoqing']),W*.5,H*.51,'#9296ae',12)}}
function xray(){
 if(params.view){showModel();return}
 const demo=source==='demo',r=demo?{x:0,y:0,width:W,height:H}:fit();if(!r)return;
 const data=demo?{pose:sample(W/H)}:{pose,faces:faceTracked,hands:tracked};
 if(demo){
 const angle=params.turn*Math.PI/180
 const f=demoXray(undefined,1,angle).faces[0]
 data.faces=[f.map(q=>({x:.5+((q.x-.4)*.31+.023*Math.sin(angle))*H/W,y:.108+(q.y-.49)*.361,z:q.z*.31*H/W}))]
 }
 if(params.film&&demo){
 const h=Math.min(H*.62,W*.63)
 data.faces=[data.faces[0].map(p=>({x:.5+(p.x-.5)*h/(H*.115),y:.565+(p.y-.108)*h/(H*.115),z:p.z*h/(H*.115)}))]
 }
 const counts=renderXray(ctx,{...data,film:params.film,section:params.section,headTrack:demo?null:headTrack,insetTitle:tr(['SIMULATION','모의 해부도','SIMULYATSIYA']),organs:params.organs,rect:r,mirror:!demo&&mirrored(),opacity:params.xrayOpacity,showFrame:params.xrayFrame,showFace:$('face-overlay').checked,showHands:$('hand-overlay').checked,demo,selected,scan:params.xrayScan?scans():null,wire:params.xrayWire,now:performance.now()});
 if(params.film){
 if(!counts.faces)label(tr(['Look at the camera','카메라를 봐 주세요','Kameraga qarang']),W/2,H*.85)
 return
 }
 if(!demo){
 const seen=i=>pose[i]&&!(pose[i].visibility<.45)
 const status=retry>performance.now()?tr(['Body tracking failed · retrying','전신 인식 오류 · 재시도 중','Tana modeli yuklanmadi · qayta urinish']):!poseModel?tr(['Loading body model…','모델 로딩 중','Tana modeli yuklanmoqda…']):!seen(11)||!seen(12)?tr(['Show both shoulders','양쪽 어깨를 보여 주세요','Ikkala yelkangizni ko‘rsating']):!seen(23)||!seen(24)?tr(['Upper body · step back for more','상체 · 뒤로 이동하세요','Yuqori tana · orqaga turing']):''
 if(status){ctx.fillStyle='#041226df';ctx.fillRect(r.x,r.y+r.height*.86,r.width,28);label(status,W*.5,r.y+r.height*.86+18,'#fff',Math.min(12,r.width/27))}
 }
}
function setFaceStatus(state){faceStatus=state;if(source!=='camera'&&state!=='idle')return;$('face-state').textContent=({idle:'—',loading:tr(['Loading','로딩','Yuklanmoqda']),ready:tr(['Ready','준비','Tayyor']),failed:tr(['Unavailable','사용 불가','Mavjud emas'])})[state]||'—'}
async function loadFace(){if(faceModel){setFaceStatus('ready');return}if(facePending)return facePending;setFaceStatus('loading');facePending=(async()=>{try{const {mp,files}=await visionRuntime();faceModel=await mp.FaceLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'},runningMode:'VIDEO',numFaces:1,minFaceDetectionConfidence:.4,minFacePresenceConfidence:.4,minTrackingConfidence:.45});if($('face-overlay').checked)setFaceStatus('ready')}catch{if($('face-overlay').checked)setFaceStatus('failed')}finally{facePending=null}})();return facePending}
function updateTracking(now){if(source!=='camera'||!cameraReady||!stream)return;const v=$('video');if(v.readyState<2||lastVideo===v.currentTime)return;lastVideo=v.currentTime;const input=mode==='xray'?snapshot(v):v;if(mode==='xray'&&!params.film)detectBody(input,now);if(model)try{const result=model.detectForVideo(input,now);tracked=result.landmarks||[];if(mode==='xray'&&(params.xrayScan||params.film&&tracked.length===2)&&!scanDrag)gesture(tracked.map(h=>viewportHandInput(h,fit(),W,H,mirrored())).filter(p=>p?.pinch));const p=viewportHandInput(tracked[0],fit(),W,H,mirrored());applyInput(p);$('hands').textContent=tracked.length;$('points').textContent=tracked.reduce((n,h)=>n+h.length,0);$('gesture').textContent=p?(p.pinch?'Pinch':'Open'):'—'}catch{tracked=[];applyInput(null);$('hands').textContent=0;$('points').textContent=0;$('gesture').textContent='—'}
 if(faceModel&&$('face-overlay').checked&&(mode==='xray'||now-lastFace>85)){lastFace=now;try{faceTracked=faceModel.detectForVideo(input,now).faceLandmarks||[];setFaceStatus('ready')}catch{faceTracked=[];setFaceStatus('failed')}}
 $('face-points').textContent=faceTracked.reduce((n,f)=>n+f.length,0)
}
function frame(now){const dt=Math.min(.04,(now-last)/1000);last=now;frameCounter++;if(now-fpsTime>750){fps=Math.round(frameCounter*1000/(now-fpsTime));$('fps').textContent=fps+' FPS';frameCounter=0;fpsTime=now}if(mode==='xray'&&params.view){if(W&&H)showModel();requestAnimationFrame(frame);return}updateTracking(now);if(W&&H){if(source==='camera')cameraBackdrop();else background();ctx.save();if(source==='camera'){const r=fit();if(r){ctx.beginPath();ctx.rect(r.x,r.y,r.width,r.height);ctx.clip()}}({trace,xray,forge,particles,draw,strings,circuits,portal:portalDraw})[mode](dt);if(source==='demo'&&mode!=='trace'&&mode!=='xray'||source==='camera'&&tracked.length&&mode!=='trace'&&mode!=='xray'){circle(pointer.x*W,pointer.y*H,active?13:7,active?'#ffc47c':'#76e7e4');circle(pointer.x*W,pointer.y*H,2,'#efffff',true)}ctx.restore();if(source==='camera'&&mode!=='xray')overlays()}requestAnimationFrame(frame)}
function stopCamera(){headTrack=headFilter();captured=false;pose=[];anchor=null;epoch++;cameraReady=false;stream?.getTracks().forEach(t=>t.stop());stream=null;const v=$('video');v.pause();v.srcObject=null;source='demo';tracked=[];faceTracked=[];lastVideo=-1;lastFace=0;applyInput(null);$('stage').classList.remove('live');$('stage').style.removeProperty('--camera-ratio');renderLabels();$('camera').disabled=false;$('switch').disabled=true;$('track-tag').textContent='DEMO';$('source-tag').textContent='POINTER DEMO';$('stage-state').textContent='Ready';$('hands').textContent=0;$('points').textContent=0;$('face-points').textContent=0;$('gesture').textContent='Pointer';setFaceStatus('idle')}
async function visionRuntime(){mpRuntime??=(async()=>{const mp=await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs');const files=await mp.FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm');return {mp,files}})();try{return await mpRuntime}catch(e){mpRuntime=null;throw e}}
async function startCamera(){stopCamera();const id=epoch;$('camera').disabled=true;notice(tr(['Requesting camera permission…','카메라 권한 요청 중…','Kamera ruxsati so‘ralmoqda…']));
 try{if(!navigator.mediaDevices?.getUserMedia)throw new Error('Camera needs HTTPS or localhost');const s=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:facing},width:{ideal:1280},height:{ideal:720}},audio:false});if(id!==epoch){s.getTracks().forEach(t=>t.stop());return}stream=s;const actual=s.getVideoTracks()[0]?.getSettings().facingMode;if(actual==='user'||actual==='environment')facing=actual;const v=$('video');v.muted=true;v.playsInline=true;v.srcObject=s;await v.play();if(id!==epoch)return;source='camera';params.view=null;params.xrayScan=false;renderControls();cameraReady=true;$('stage').classList.add('live');$('stage').style.setProperty('--camera-ratio',String(v.videoWidth/v.videoHeight||16/9));$('switch').disabled=false;$('camera').disabled=false;$('source-tag').textContent='LIVE CAMERA';$('track-tag').textContent='LIVE';$('stage-state').textContent='Camera';$('stage-hint').textContent='HAND / FACE LANDMARKS';notice(tr(['Camera active. Loading tracking models…','카메라 활성화. 추적 모델을 로드합니다…','Kamera faol. Kuzatuv modellari yuklanmoqda…']));
 }catch(e){if(id===epoch){stopCamera();notice('Camera unavailable: '+(e?.message||'Try again')+'. Pointer demo remains available.')}return}
 try{const runtime=await visionRuntime();if(id!==epoch)return;if($('face-overlay').checked)loadFace();if(!model){const next=await runtime.mp.HandLandmarker.createFromOptions(runtime.files,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.6,minTrackingConfidence:.6});if(id!==epoch){next.close();return}model=next}if(id!==epoch)return;$('stage-state').textContent='Tracking';notice(tr(['Live camera is active. Frames stay in the browser.','실시간 카메라가 켜졌습니다. 프레임은 브라우저에만 남습니다.','Jonli kamera faol. Kadrlar brauzerda qoladi.']))}
 catch{if(id===epoch){$('stage-state').textContent='Camera';notice(tr(['Tracking model unavailable. Live preview still works; retry camera to reload.','추적 모델을 사용할 수 없습니다. 카메라 미리보기는 작동합니다.','Kuzatuv modeli mavjud emas. Jonli kamera ishlaydi; qayta yoqib ko‘ring.']));if(!faceModel)setFaceStatus('failed')}}
}
$('face-overlay').onchange=()=>{faceTracked=[];$('face-points').textContent=0;headTrack=headFilter();if(source==='camera'&&$('face-overlay').checked)loadFace();else setFaceStatus('idle')};
$('camera').onclick=startCamera;$('demo').onclick=()=>{stopCamera();notice(t('notice'))};$('switch').onclick=()=>{facing=facing==='user'?'environment':'user';startCamera()};$('reset').onclick=reset;$('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('stage').requestFullscreen()}catch{notice('Fullscreen is unavailable.')}};$('lang').onchange=e=>{lang=e.target.value;localStorage.setItem('holo-lang',lang);renderLabels()};window.addEventListener('pagehide',()=>{stream?.getTracks().forEach(t=>t.stop());audioCtx?.close()});reset();renderLabels();setFaceStatus('idle');requestAnimationFrame(frame);


