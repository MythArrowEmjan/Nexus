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
const animate=buildSpace(scene);
let session=null,usingCam=false,touring=false,drag=null,clock=0,pulse=100,previous=0;
const keys=new Set(),axis=new T.Vector3(0,1,0);
function tour(on){
 touring=on;
 $('tour').textContent=on?'Turu durdur':'Otomatik tur';
 $('tour').classList.toggle('active',on);
}
function reset(){
 rig.position.set(0,0,3);rig.rotation.set(0,0,0);
 camera.position.set(0,eye,0);camera.rotation.set(0,0,0);
 keys.clear();tour(false);pulse=100;
}
reset();message('');
$('reset').onclick=reset;
$('tour').onclick=()=>{
 if(touring)return tour(false);
 closeCam();reset();tour(true);
};
$('pulse').onclick=()=>pulse=-rig.position.z;
for(const [id,unit] of [['speed',' m/s'],['turn','°/s'],['wave','%']]){
 const slider=$(id);
 slider.oninput=()=>slider.previousElementSibling.value=slider.value+unit;
 slider.oninput();
}
onkeydown=e=>{
 if(session||e.target.matches('input')||!['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return;
 e.preventDefault();tour(false);keys.add(e.code);
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>{keys.clear();drag=null;tour(false)};
const canvas=renderer.domElement;
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{
 if(!drag||session)return;
 rig.rotation.y-=(e.clientX-drag[0])*.004;
 camera.rotation.x=T.MathUtils.clamp(camera.rotation.x-(e.clientY-drag[1])*.004,-1.3,1.3);
 drag=[e.clientX,e.clientY];
};
function closeCam(){
 usingCam=false;stopCamera();$('cam').textContent='Kamerayı aç';message('');
}
$('cam').onclick=async()=>{
 if(usingCam)return closeCam();
 tour(false);usingCam=true;$('cam').textContent='Kamerayı kapat';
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
 closeCam();reset();
 try{
   session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor','hand-tracking']});
   session.addEventListener('end',()=>{session=null;reset();gesture(new Map());message('')},{once:true});
   await renderer.xr.setSession(session);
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
let frames=0,mark=0,fps=0;
function tick(now,frame){
 const dt=Math.min(.05,Math.max(0,(now-previous)/1000));previous=now;
 clock+=dt;pulse+=dt*6;
 const vr=!!frame&&renderer.xr.isPresenting;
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
 const action=gesture(hands);
 const down=(a,b)=>!vr&&(keys.has(a)||keys.has(b));
 const turn=Number(action==='Sol'||down('KeyA','ArrowLeft'))-Number(action==='Sağ'||down('KeyD','ArrowRight'));
 const walk=Number(touring||action==='İleri'||down('KeyW','ArrowUp'))-Number(down('KeyS','ArrowDown'));
 const angle=turn*dt*Number($('turn').value)*Math.PI/180;
 rig.position.sub(head).applyAxisAngle(axis,angle).add(head);
 rig.rotation.y+=angle;
 forward.set(0,0,-1).applyQuaternion(rotation);forward.y=0;
 if(touring)forward.set(0,0,-1);
 rig.position.addScaledVector(forward.normalize(),walk*dt*Number($('speed').value));
 rig.position.z=T.MathUtils.clamp(rig.position.z,-23,4.5);
 const limit=Math.abs(rig.position.z+10)<.6?1.38:2.1;
 rig.position.x=T.MathUtils.clamp(rig.position.x,-limit,limit);
 if(touring&&rig.position.z<=-23)tour(false);
 animate(clock,$('wave').value/100,pulse);
 panel.visible=vr;
 if(vr){
   panel.position.set(0,-.38,-1).applyQuaternion(rotation).add(head);
   panel.quaternion.copy(rotation);
 }
 frames++;
 if(!mark)mark=now;
 if(now-mark>350){
   fps=Math.round(1000*frames/(now-mark));frames=0;mark=now;
   const state=action||(touring?'Tur':walk?'Yürüme':turn?'Dönüş':'Duruyor');
   const info=(vr?'VR':'Masaüstü')+' · '+hands.size+' el · '+state+' · '+$('speed').value+' m/s · '+$('turn').value+'°/s · 1:'+scale+' · '+fps+' FPS';
   $('stats').textContent=info;
   if(vr){
     ink.clearRect(0,0,768,64);ink.fillStyle='#061529bb';ink.fillRect(0,0,768,64);
     ink.fillStyle='#fff';ink.font='20px system-ui';ink.textAlign='center';
     ink.fillText(hands.size?info:'El takibini aç ve ellerini görüş alanına getir',384,41);texture.needsUpdate=true;
   }
 }
 renderer.render(scene,camera);
}
renderer.setAnimationLoop(tick);
onpagehide=()=>{closeCam();session?.end()};
