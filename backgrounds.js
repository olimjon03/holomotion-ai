const presets=[
 ['original',['Original','원본','Asl fon']],
 ['blur',['Blur','흐림','Xira fon']],
 ['studio',['Studio','스튜디오','Studiya'],'#65778e','#0a101d'],
 ['aurora',['Aurora','오로라','Shimol yog‘dusi'],'#18b69e','#28235d'],
 ['sunset',['Sunset','노을','Quyosh botishi'],'#392360','#fe9862'],
 ['night',['Night sky','밤하늘','Yulduzli osmon'],'#04071e','#383584'],
 ['black',['Black','검정','Qora'],'#060609','#060609'],
 ['green',['Green screen','그린 스크린','Yashil ekran'],'#00b140','#00b140']
]
export function maskAlpha(value){
 const t=Math.min(1,Math.max(0,(value-.28)/.48))
 return Math.round(255*t*t*(3-2*t))
}
export function coverSize(w,h,width,height){
 const s=Math.max(width/w,height/h)
 return [(width-w*s)/2,(height-h*s)/2,w*s,h*s]
}
function surface(w,h){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 return canvas.getContext('2d')
}
function scene(id,c){
 const {width:w,height:h}=c.canvas
 const [,,a,b]=presets.find(p=>p[0]===id)
 const g=id==='studio'?c.createRadialGradient(w*.5,h*.35,0,w*.5,h*.35,w*.65):c.createLinearGradient(0,0,0,h)
 g.addColorStop(0,a);g.addColorStop(1,b)
 c.fillStyle=g;c.fillRect(0,0,w,h)
 if(id==='aurora'){
  for(const [x,y,color] of [[.2,.66,'#7444da'],[.8,.27,'#50f3c6']]){
   const glow=c.createRadialGradient(x*w,y*h,0,x*w,y*h,w*.52)
   glow.addColorStop(0,color);glow.addColorStop(1,color+'00')
   c.fillStyle=glow;c.fillRect(0,0,w,h)
  }
 }
 if(id==='night'){
  c.fillStyle='#fff'
  for(let i=1;i<420;i++){
   c.globalAlpha=.25+(i%7)/10
   c.beginPath();c.arc(w*(i*.618034%1),h*(i*i*.4142136%1),w*(1+i%5)/3200,0,Math.PI*2);c.fill()
  }
  c.globalAlpha=1
 }
 if(id==='sunset'){
  c.fillStyle='#ffdfa5';c.beginPath();c.arc(.76*w,.64*h,h*.105,0,Math.PI*2);c.fill()
  for(let j=0;j<3;j++){
   c.fillStyle=['#ad5462','#703958','#38203f'][j];c.beginPath();c.moveTo(0,h)
   for(let i=0;i<=120;i++)c.lineTo(w*i/120,h*(.75+.09*j+.06*Math.sin(i*.08+j*3)+.02*Math.sin(i*.23+j)))
   c.lineTo(w,h);c.fill()
  }
 }
}
export function backgroundPicker(runtime,tr){
 const el=id=>document.getElementById(id)
 const toggle=el('bg-toggle'),panel=el('bg-panel'),file=el('bg-file'),status=el('bg-status')
 const mask=surface(1,1),person=surface(1,1),blur=surface(320,180)
 const images=new Map()
 for(const [id] of presets.slice(2)){
  const c=surface(1280,720);scene(id,c);images.set(id,c.canvas)
 }
 let choice='original',model,pending,valid=false,last=-Infinity,pixels,message
 function report(msg){
  message=msg;status.textContent=msg?tr(msg):'';status.hidden=!msg
 }
 function select(id){
  choice=id;valid=false;last=-Infinity;report(null);labels()
 }
 function labels(){
  const current=presets.find(p=>p[0]===choice)
  toggle.textContent='▧ '+tr(['Background','배경','Fon'])+' · '+tr(current?.[1]??['Photo','사진','Rasm'])+' ▾'
  panel.replaceChildren()
  for(const [id,name] of [...presets,['custom',['＋ Photo','＋ 사진','＋ Rasm']]]){
   const btn=document.createElement('button')
   btn.type='button';btn.setAttribute('aria-pressed',String(id===choice))
   const preview=document.createElement('span')
   preview.className='bg-swatch '+id
   if(images.has(id)){
    const thumb=surface(180,92),img=images.get(id)
    thumb.drawImage(img,...coverSize(img.width,img.height,180,92))
    preview.append(thumb.canvas)
   }else preview.textContent=id==='custom'?'+':id==='blur'?'◌':'◎'
   btn.append(preview,tr(name))
   btn.onclick=()=>id==='custom'?file.click():select(id)
   panel.append(btn)
  }
  report(message)
 }
 toggle.onclick=()=>{panel.hidden=!panel.hidden;toggle.setAttribute('aria-expanded',String(!panel.hidden))}
 file.onchange=async()=>{
  const f=file.files[0];if(!f)return
  file.value=''
  try{
   const pic=await createImageBitmap(f)
   const scale=Math.min(1,2048/Math.max(pic.width,pic.height))
   const c=surface(Math.max(1,Math.round(pic.width*scale)),Math.max(1,Math.round(pic.height*scale)))
   c.drawImage(pic,0,0,c.canvas.width,c.canvas.height);pic.close()
   images.set('custom',c.canvas);select('custom')
  }catch{report(['Cannot read photo','사진을 열 수 없습니다','Rasm ochilmadi'])}
 }
 function fail(){
  model?.close();model=null;select('original')
  report(['Background unavailable. Retry selection.','배경을 다시 선택하세요.','Fon yuklanmadi. Qayta tanlang.'])
 }
 function update(input,now){
  if(choice==='original'||pending||now-last<55)return
  if(!model){
   report(['Loading background…','배경 준비 중…','Fon yuklanmoqda…'])
   pending=runtime().then(({mp,files})=>mp.ImageSegmenter.createFromOptions(files,{
    baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite'},
    runningMode:'VIDEO',outputConfidenceMasks:true,outputCategoryMask:false
   })).then(value=>{model=value;report(null)}).catch(fail).finally(()=>{pending=null})
   return
  }
  last=now
  try{
   model.segmentForVideo(input,now,result=>{
    const m=result.confidenceMasks[0],values=m.getAsFloat32Array()
    if(mask.canvas.width!==m.width||mask.canvas.height!==m.height||!pixels){
     mask.canvas.width=m.width;mask.canvas.height=m.height;pixels=mask.createImageData(m.width,m.height)
    }
    for(let i=0;i<values.length;i++)pixels.data[i*4+3]=maskAlpha(values[i])
    mask.putImageData(pixels,0,0);valid=true
   })
  }catch{fail()}
 }
 function draw(c,input,r,mirror){
  if(choice==='original')return false
  const w=input.videoWidth||input.width,h=input.videoHeight||input.height
  if(!w||!h)return false
  c.save();c.translate(r.x,r.y);c.scale(r.width/w,r.height/h)
  if(choice!=='blur'){
   const img=images.get(choice)
   c.drawImage(img,...coverSize(img.width,img.height,w,h))
  }
  if(mirror){c.translate(w,0);c.scale(-1,1)}
  if(choice==='blur'){
   const bh=Math.max(1,Math.round(320*h/w))
   if(blur.canvas.height!==bh)blur.canvas.height=bh
   blur.filter='blur(6px)';blur.drawImage(input,-20,-20,360,bh+40)
   c.drawImage(blur.canvas,0,0,w,h)
  }
  if(valid){
   if(person.canvas.width!==w||person.canvas.height!==h){person.canvas.width=w;person.canvas.height=h}
   person.globalCompositeOperation='copy';person.drawImage(input,0,0,w,h)
   person.globalCompositeOperation='destination-in';person.drawImage(mask.canvas,0,0,w,h)
   c.drawImage(person.canvas,0,0)
  }
  c.restore();return true
 }
 return {labels,draw,update,reset(){valid=false;last=-Infinity}}
}
