const tips=[8,16,20];
const actions=['İleri','Sol','Sağ'];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const held=new Map();
export function gesture(hands){
 const active=new Set();
 for(const [id,points] of hands){
   const size=distance(points[0],points[9]);
   if(size<.001)continue;
   const gaps=tips.map(i=>distance(points[4],points[i])/size);
   const previous=held.get(id);
   let index=previous;
   if(previous===undefined||gaps[previous]>.42){
     index=gaps.indexOf(Math.min(...gaps));
     if(gaps[index]>.29)continue;
   }
   held.set(id,index);
   active.add(id);
 }
 for(const id of held.keys())if(!active.has(id))held.delete(id);
 const commands=new Set(held.values());
 return commands.size===1?actions[[...commands][0]]:'';
}
export function xrHands(frame,space){
 const hands=new Map();
 for(const source of frame.session.inputSources){
   if(!source.hand)continue;
   const points=[];
   const digits=['index','middle','ring','pinky'];
   for(const [n,digit] of digits.entries()){
     for(const [k,part] of ['phalanx-proximal','phalanx-intermediate','phalanx-distal'].entries()){
       const joint=source.hand.get(digit+'-finger-'+part);
       const pose=joint&&frame.getJointPose(joint,space);
       if(pose)points[5+n*4+k]=pose.transform.position;
     }
   }
   for(const [i,joint] of [[0,'wrist'],[4,'thumb-tip'],[8,'index-finger-tip'],[12,'middle-finger-tip'],[16,'ring-finger-tip'],[20,'pinky-finger-tip']]){
     const pose=frame.getJointPose(source.hand.get(joint),space);
     if(pose)points[i]=pose.transform.position;
   }
   if([0,4,8,9,16,20].every(i=>points[i]))hands.set(source,points);
 }
 return hands;
}
const video=document.querySelector('video'),preview=document.querySelector('#preview');
const ctx=preview.getContext('2d');
let detector,stream,version=0,last=-1,seen=0,current=new Map();
export function stopCamera(){
 version++;
 stream?.getTracks().forEach(track=>track.stop());
 stream=null;
 video.srcObject=null;
 preview.hidden=true;
 detector?.close();
 detector=null;
 current.clear();
 last=-1;
 gesture(current);
}
export async function startCamera(){
 const token=++version;
 const media=await navigator.mediaDevices.getUserMedia({video:{width:640,height:480}});
 if(token!==version){media.getTracks().forEach(track=>track.stop());return}
 stream=media;
 video.srcObject=stream;
 await video.play();
 const base='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304';
 const {HandLandmarker,FilesetResolver}=await import(base+'/vision_bundle.mjs');
 const files=await FilesetResolver.forVisionTasks(base+'/wasm');
 if(token!==version)return;
 const model=await HandLandmarker.createFromOptions(files,{
   baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'},
   runningMode:'VIDEO',numHands:2
 });
 if(token!==version){model.close();return}
 detector=model;
 preview.hidden=false;
}
export function webcam(now){
 if(!detector||video.readyState<2||!stream.active||stream.getVideoTracks()[0].muted)return new Map();
 if(last===video.currentTime||now-seen<40)return now-seen<180?current:new Map();
 last=video.currentTime;seen=now;
 const result=detector.detectForVideo(video,now);
 current=new Map();
 ctx.drawImage(video,0,0,320,240);
 ctx.fillStyle='#80ffef';
 result.landmarks.forEach((points,i)=>{
   current.set(result.handedness[i][0].categoryName,result.worldLandmarks[i]);
   for(const p of points){
     ctx.beginPath();ctx.arc(p.x*320,p.y*240,3,0,7);ctx.fill();
   }
 });
 return current;
}
