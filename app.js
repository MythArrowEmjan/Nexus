import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
import {scale,eye,buildSpace} from './space.js';
import {gesture,xrHands,webcam,startCamera,stopCamera} from './hands.js';
const $=id=>document.getElementById(id);
const message=s=>$('status').textContent=s;
const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(76,1,.035,90);
scene.add(rig);rig.add(camera);
const renderer=new T.WebGLRenderer({antialias:true});
renderer.domElement.id='world';
document.body.append(renderer.domElement);
renderer.xr.enabled=true;
renderer.xr.setReferenceSpaceType('local-floor');
renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));
function resize(){
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
}
onresize=resize;resize();
const space=buildSpace(scene);
const overview=new T.OrthographicCamera(-20,20,20,-20,.1,500);
let outside=true,selected=0,azimuth=0,elevation=1.03,zoom=1,extent=16,tourDistance=0;
const marks=[],pads=[];
const names=['K','KD','D','GD','G','GB','B','KB'];
function refresh(){
 const arm=space.arms[selected];
 const entries=space.history;
 const size=arm.targets.length-3;
 $('state').textContent=names[selected]+' · '+(size===8?'Sınırda':size?'Büyüdü':'Dengede');
 $('meters').innerHTML=[['Kol uzunluğu',Math.round(arm.length)+' m',arm.length,60],['Büyüme',size+' / 8',size,8],['Hafıza',entries.length+' / 64',entries.length,64]].map(([label,value,n,max])=>
   '<div>'+label+'<output>'+value+'</output><meter value="'+n+'" max="'+max+'"></meter></div>').join('');
 $('history').innerHTML=entries.slice(-5).reverse().map(e=>'<div>'+names[e.i]+' · '+(e.bend?e.bend+'°':'Düz')+'<output>'+e.lift+' m</output></div>').join('')||'Bir ışık noktasına dokunarak ilk kolu büyüt.';
 $('undo').disabled=$('clear').disabled=!entries.length;
 $('grow').disabled=$('break').disabled=size===8;
 for(let i=0;i<8;i++){
   marks[i].classList.toggle('active',i===selected);
   pads[i].classList.toggle('active',i===selected);
 }
 $('hint').textContent=outside?'Işıklı uçları tıklayarak büyüt · Sürükleyerek döndür · Kaydırarak yaklaş':'W / S ilerle ve geri git · A / D dön · Sürükleyerek bak';
 $('view').textContent=outside?'İçeri gir':'Dışarı çık';
 $('nodes').hidden=!outside;
}
function extend(bend){
 message('');
 if(!space.grow(selected,bend,+$('lift').value))message('Bu kol sınırda. Başka bir uç seç veya son adımı geri al.');
 pulse=0;refresh();
}
function choose(i){
 tour(false);selected=i;message('');refresh();
}
for(const [i,arm] of space.arms.entries()){
 const mark=document.createElement('button');
 mark.style.setProperty('--c',arm.color);
 mark.textContent=names[i];mark.title=names[i]+' yönünde kır ve uzat';
 const pad=mark.cloneNode(true);
 pad.title=(i+1)+' · '+names[i]+' kolunu seç';
 mark.onclick=()=>{choose(i);extend(+$('bend').value)};
 pad.onclick=()=>choose(i);
 $('nodes').append(mark);$('keys').append(pad);
 marks.push(mark);pads.push(pad);
}
$('options').onclick=()=>{$('right').classList.remove('open');$('left').classList.toggle('open')};
$('settings').onclick=()=>{$('left').classList.remove('open');$('right').classList.toggle('open')};
$('grow').onclick=()=>extend(0);
$('break').onclick=()=>extend(+$('bend').value);
function removeSteps(all){
 do{space.undo()}while(all&&space.history.length);
 message('');tour(false);refresh();
}
$('undo').onclick=()=>removeSteps(false);
$('clear').onclick=()=>removeSteps(true);
function setView(exterior){
 if(exterior&&usingCam)closeCam();
 outside=exterior;reset();refresh();
}
$('view').onclick=()=>setView(!outside);
function frameModel(dt){
 let radius=12;
 for(const a of space.arms)for(const p of a.points)radius=Math.max(radius,p.length());
 extent+=(radius-extent)*(1-Math.exp(-dt*5));
 const headroom=document.querySelector('header').getBoundingClientRect().bottom;
 const bottom=document.querySelector('footer').getBoundingClientRect().top;
 const sides=$('options').offsetWidth?0:460;
 const unit=Math.max((extent+2)*2/(innerWidth-sides),(extent+2)*1.82/(Math.max(90,bottom-headroom)))/zoom;
 overview.left=-innerWidth*unit/2;overview.right=-overview.left;
 overview.top=(headroom+bottom)*unit/2;overview.bottom=overview.top-innerHeight*unit;
 overview.position.setFromSphericalCoords(130,Math.PI/2-elevation,azimuth);
 overview.lookAt(0,0,0);overview.updateProjectionMatrix();overview.updateMatrixWorld();
 space.arms.forEach((arm,i)=>{
   const point=arm.points.at(-1).clone();point.y+=1.2;point.project(overview);
   marks[i].style.left=(point.x+1)*50+'%';marks[i].style.top=(1-point.y)*50+'%';
 });
}

let vrHintUntil=0,session=null,usingCam=false,touring=false,drag=null,clock=0,pulse=100,previous=0;
const keys=new Set(),axis=new T.Vector3(0,1,0);
function tour(on){
 touring=on;
 $('tour').textContent=on?'Turu durdur':'Otomatik tur';
 $('tour').classList.toggle('active',on);
}
function reset(){
 rig.position.set(0,0,0);rig.rotation.set(0,-selected*Math.PI/4,0);
 azimuth=0;elevation=1.03;zoom=1;tourDistance=0;
 camera.position.set(0,eye,0);camera.rotation.set(0,0,0);
 keys.clear();tour(false);pulse=100;
}
reset();refresh();message('');
$('reset').onclick=reset;
$('tour').onclick=()=>{
 if(touring)return tour(false);
 closeCam();setView(false);tour(true);
};
$('pulse').onclick=()=>pulse=0;
for(const [id,unit] of [['speed',' m/s'],['turn','°/s'],['wave','%'],['lift',' m'],['bend','°']]){
 const slider=$(id);
 slider.oninput=()=>slider.previousElementSibling.value=slider.value+unit;
 slider.oninput();
}
onkeydown=e=>{
 if(!session&&/^[1-8]$/.test(e.key)){choose(+e.key-1);return}
 if(session||e.target.matches('input')||!['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
 e.preventDefault();if(outside)setView(false);tour(false);keys.add(e.code);
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>{keys.clear();drag=null;tour(false)};
const canvas=renderer.domElement;
canvas.onwheel=e=>{if(outside)zoom=T.MathUtils.clamp(zoom*Math.exp(-e.deltaY*.001),.45,3)};
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{
 if(!drag||session)return;
 if(outside){
   azimuth-=(e.clientX-drag[0])*.006;
   elevation=T.MathUtils.clamp(elevation+(e.clientY-drag[1])*.006,.14,1.54);
   drag=[e.clientX,e.clientY];return;
 }
 rig.rotation.y-=(e.clientX-drag[0])*.004;
 camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-(e.clientY-drag[1])*.004,-1.3,1.3);
 drag=[e.clientX,e.clientY];
};
function closeCam(){
 usingCam=false;stopCamera();$('cam').textContent='Kamerayı aç';message('');
}
$('cam').onclick=async()=>{
 if(usingCam)return closeCam();
 setView(false);usingCam=true;$('cam').textContent='Kamerayı kapat';
 message('Kamera ve el modeli hazırlanıyor…');
 try{
   await startCamera();
   if(usingCam)message('');
 }catch(error){
   if(!usingCam)return;
   closeCam();
   message(error.name==='NotAllowedError'?'Kamera izni kapalı. Tarayıcıdan izin ver.':'Kamera açılamadı. HTTPS, kamera ve internet bağlantısını kontrol et.');
 }
};
$('vr').onclick=async()=>{
 if(!navigator.xr)return message('Quest Browser’da HTTPS adresini aç ve el takibini etkinleştir.');
 if(session)return;
 closeCam();setView(false);
 try{
   session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor','hand-tracking']});
   session.addEventListener('end',()=>{session=null;reset();gesture(new Map());message('')},{once:true});
   await renderer.xr.setSession(session);vrHintUntil=clock+7;
 }catch{
   await session?.end().catch(()=>{});
   session=null;message('VR açılamadı. Quest’te el takibini, zemin sınırını ve site izinlerini kontrol et.');
 }
};
const hud=document.createElement('canvas');hud.width=768;hud.height=64;
const ink=hud.getContext('2d'),texture=new T.CanvasTexture(hud);
const panel=new T.Mesh(new T.PlaneGeometry(.72,.06),new T.MeshBasicMaterial({map:texture,transparent:true,depthTest:false}));
panel.renderOrder=10;scene.add(panel);
const head=new T.Vector3(),forward=new T.Vector3(),rotation=new T.Quaternion();
// XR joint positions and this panel both use the local-floor coordinate system.
function makePalmMenu(){
 const surface=document.createElement('canvas');
 surface.width=900;surface.height=600;
 const brush=surface.getContext('2d');
 const map=new T.CanvasTexture(surface);
 map.colorSpace=T.SRGBColorSpace;
 const menu=new T.Mesh(new T.PlaneGeometry(.18,.12),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false}));
 menu.renderOrder=50;menu.visible=false;rig.add(menu);
 const cursor=new T.Mesh(new T.SphereGeometry(.004,12,8),new T.MeshBasicMaterial({color:0xffda91,depthTest:false}));
 cursor.renderOrder=51;menu.add(cursor);
 const joints=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshBasicMaterial({color:0x8cf9ed,transparent:true,opacity:.76}),52);
 joints.frustumCulled=false;rig.add(joints);
 const jointMatrix=new T.Matrix4();
 const controls=[
   ['Kol değiştir',()=>choose((selected+1)%8)],
   ['Uzat',()=>extend(0)],
   ['Kır ve uzat',()=>extend(+$('bend').value)],
   ['Yükseklik',()=>{
     const heights=[0,1.5,-1.5];
     $('lift').value=heights[(heights.indexOf(+$('lift').value)+1)%3];
     $('lift').oninput();
   }],
   ['Darbe',()=>pulse=0],
   ['Geri al',()=>removeSteps(false)]
 ];
 let anchor=null,armed=false,previous='',lastHit=-1,until=0;
 const v=p=>new T.Vector3(p.x,p.y,p.z);
 function paint(hover,pressed){
   const label=names[selected]+'   /   '+$('lift').value+' m   /   '+space.history.length+' adım';
   const key=label+' '+hover+' '+pressed;
   if(previous===key)return;
   previous=key;
   brush.clearRect(0,0,900,600);
   function tile(x,y,w,h,r,color){
     brush.fillStyle=color;brush.beginPath();brush.roundRect(x,y,w,h,r);brush.fill();
   }
   tile(0,0,900,600,60,'#8ae8d6');
   tile(5,5,890,590,56,'#071c2b');
   brush.textBaseline='middle';brush.textAlign='left';
   brush.font='bold 39px system-ui';brush.fillStyle='#a4ffeb';brush.fillText('NEXUS',42,65);
   brush.textAlign='right';brush.font='35px system-ui';brush.fillText(label,855,65);
   controls.forEach(([title],i)=>{
     const x=30+i%3*280,y=120+Math.floor(i/3)*220;
     tile(x+6,y+6,268,208,32,pressed===i?'#ffcf84':hover===i?'#92f5e6':'#17394a');
     brush.fillStyle=hover===i||pressed===i?'#082131':'#f1fbff';
     brush.font='bold 34px system-ui';brush.textAlign='center';brush.fillText(title,x+140,y+110,250);
   });
   map.needsUpdate=true;
 }
 function update(hands,viewer,now){
   let count=0;
   for(const points of hands.values())for(const p of points){
     if(!p||count>=52)continue;
     const radius=p===points[8] ? .007 : .004;
     jointMatrix.makeScale(radius,radius,radius).setPosition(p.x,p.y,p.z);
     joints.setMatrixAt(count++,jointMatrix);
   }
   joints.count=count;joints.instanceMatrix.needsUpdate=true;
   const eyeLocal=rig.worldToLocal(viewer.clone());
   const old=anchor;
   anchor=null;
   for(const [source,p] of hands){
     if(!p[5]||!p[17]||!p[12]||!['left','right'].includes(source.handedness))continue;
     const wrist=v(p[0]),up=v(p[9]).sub(wrist);
     const size=up.length();
     if(size<.025||v(p[12]).distanceTo(wrist)<size*1.45||v(p[8]).distanceTo(wrist)<size*1.35)continue;
     const across=v(p[5]).sub(v(p[17]));
     if(source.handedness==='right')across.negate();
     const normal=across.cross(up).normalize();
     const center=wrist.lerp(v(p[9]),.57);
     const toward=eyeLocal.clone().sub(center);
     if(toward.length()<.16||toward.length()>.89||normal.dot(toward.normalize())<(old===source ? .42 : .72))continue;
     anchor=source;
     menu.position.copy(center).addScaledVector(normal,.035);
     menu.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(up.clone().cross(normal).normalize(),up.normalize(),normal));
     if(source===old)break;
   }
   menu.visible=!!anchor;cursor.visible=false;
   if(!anchor){armed=false;return false}
   if(anchor!==old)armed=false;
   const other=[...hands].find(([source])=>source!==anchor);
   let hover=-1;
   if(other){
     const finger=v(other[1][8]).sub(menu.position).applyQuaternion(menu.quaternion.clone().invert());
     const x=450+finger.x*5000,y=300-finger.y*5000;
     if(finger.z>.036)armed=true;
     if(Math.abs(finger.x)<.09&&Math.abs(finger.y)<.06&&finger.z>-.018&&finger.z<.09){
       cursor.visible=true;cursor.position.set(finger.x,finger.y,.002);
       if(x>=30&&x<870&&y>=120&&y<560)hover=Math.floor((x-30)/280)+3*Math.floor((y-120)/220);
       if(armed&&hover>=0&&finger.z<.014&&now>until){
         armed=false;lastHit=hover;until=now+350;controls[hover][1]();
       }
     }
   }else armed=false;
   paint(hover,now<until?lastHit:-1);
   return true;
 }
 return update;
}
const updatePalm=makePalmMenu();

let frames=0,mark=0,fps=0;
function tick(now,frame){
 const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;
 clock+=dt;pulse+=dt*6;
 const vr=!!frame&&renderer.xr.isPresenting;
 space.animate(clock,dt,$('wave').value/100,pulse,selected,outside&&!vr);
 if(outside&&!vr)frameModel(dt);
 const view=vr?renderer.xr.getCamera():camera;
 rig.updateMatrixWorld(true);
 if(vr)renderer.xr.updateCamera(camera);
 head.setFromMatrixPosition(view.matrixWorld);
 rotation.setFromRotationMatrix(view.matrixWorld);
 let hands=new Map();
 try{
   if(vr)hands=xrHands(frame,renderer.xr.getReferenceSpace());
   else if(usingCam)hands=webcam(now);
 }catch{
   if(!vr){closeCam();message('El takibi durdu. Kamerayı tekrar açabilirsin.')}
 }
 const menuOpen=updatePalm(vr?hands:new Map(),head,now);
 const action=gesture(menuOpen?new Map():hands);
 if(action&&touring)tour(false);
 const down=(a,b)=>!vr&&(keys.has(a)||keys.has(b));
 const turn=Number(action==='Sol'||down('KeyA','ArrowLeft'))-Number(action==='Sağ'||down('KeyD','ArrowRight'));
 const walk=Number(touring||action==='İleri'||down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'));
 const angle=turn*dt*Number($('turn').value)*Math.PI/180;
 rig.position.sub(head).applyAxisAngle(axis,angle).add(head);
 rig.rotation.y+=angle;
 forward.set(0,0,-1).applyQuaternion(rotation);forward.y=0;
 if(touring){
   const arm=space.arms[selected];
   tourDistance+=dt*Number($('speed').value);
   const f=Math.min(95.99,96*tourDistance/arm.length);
   const i=Math.floor(f);
   const a=arm.samples[i],b=arm.samples[i+1];
   rig.position.lerpVectors(a,b,f-i);
   rig.rotation.y=Math.atan2(a.x-b.x,a.z-b.z);
   if(tourDistance>=arm.length)tour(false);
 }else if(!outside&&!menuOpen){
   rig.position.addScaledVector(forward.normalize(),walk*dt*Number($('speed').value));
   space.constrain(rig.position);
 }
 panel.visible=vr&&!menuOpen&&(!hands.size||clock<vrHintUntil);
 if(vr){
   panel.position.set(0,-.38,-1).applyQuaternion(rotation).add(head);
   panel.quaternion.copy(rotation);
 }
 frames++;
 if(!mark)mark=now;
 if(now-mark>350){
   refresh();
   fps=Math.round(1000*frames/(now-mark));frames=0;mark=now;
   const state=action||(touring?'Tur':walk?'Yürüme':turn?'Dönüş':'Duruyor');
   const info=(outside?'Dış görünüm':vr?'VR':'Masaüstü')+' · '+hands.size+' el · '+state+' · 1:'+scale+' · '+fps+' FPS';
   $('stats').textContent=info;
   if(vr){
     ink.clearRect(0,0,768,64);ink.fillStyle='#061529bb';ink.fillRect(0,0,768,64);
     ink.fillStyle='#fff';ink.font='20px system-ui';ink.textAlign='center';
     ink.fillText(hands.size?'Menü için açık avucunu kendine çevir':'El takibini aç ve ellerini görüş alanına getir',384,41);texture.needsUpdate=true;
   }
 }
 renderer.render(scene,outside&&!vr?overview:camera);
}
renderer.setAnimationLoop(tick);
onpagehide=()=>{closeCam();session?.end()};
