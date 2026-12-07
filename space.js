import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
export const scale=70,eye=1.6;
export function buildSpace(scene){
 const model=new T.Group();
 model.scale.setScalar(scale);
 scene.add(model);
 scene.background=new T.Color(0x030710);
 const tau=Math.PI*2;
 const colors=['#62e9ff','#8eaaff','#cf98ff','#ffada0','#ffd298','#8aeed2','#5cd1ff','#b3a3ff'];
 const time={value:0},wave={value:.9},pulse={value:100};
 const arms=[],history=[];
 const V=T.Vector3;
 function segment(start,angle,length,lift){
   return start.clone().add(new V(Math.sin(angle)*length,lift,-Math.cos(angle)*length));
 }
 const plane=new T.PlaneGeometry(1,1,48,96);
 const vertexShader=`
 attribute vec3 side;
 attribute float travel;
 uniform float t,amplitude,signal;
 varying vec2 coord;
 varying float flash;
 varying float distanceAlong;
 void main(){
   distanceAlong=travel;
   float a=(uv.x-.5)*4.58;
   float phase=travel*.62-t;
   float u=a+.28*sin(phase);
   float n=.035*sin(3.*u+phase)+.022*sin(7.*u-phase*.6)+.014*sin(11.*u+phase)+.008*sin(17.*u+t);
   flash=exp(-pow(abs(travel-signal),2.));
   float r=2.05+amplitude*(n*4.+.19*sin(phase)+.27*flash);
   vec3 p=position+side*sin(a)*r+vec3(0.,1.18+r*cos(a),0.);
   coord=vec2(a,travel+.18*sin(a*3.+phase)*amplitude);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p/${scale}.0,1.);
 }`;
 const fragmentShader=`
 varying float distanceAlong;
 uniform vec3 tint;
 uniform float t,focus;
 varying vec2 coord;
 varying float flash;
 void main(){
   if(distanceAlong<3.55)discard;
   float a=coord.x,z=coord.y;
   float rib=abs(fract(z*2.1)-.5);
   float vein=abs(fract(a*5.)-.5);
   float f=.5+.5*cos(z*.92-t*1.4+a*2.);
   float light=exp(-rib*25.)+.21*exp(-rib*5.)+.32*exp(-vein*33.);
   vec3 c=mix(tint,vec3(.68,.93,1.),.21*f);
   gl_FragColor=vec4(c*(.09+light*(.66+.48*f)+flash*.75+focus*.09)+vec3(.035,.047,.09),.72);
 }`;
 function floorMesh(){
   const g=new T.PlaneGeometry(1,1,1,96);
   const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
     varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,fragmentShader:`
     varying vec2 st;
     void main(){
       float edge=step(.486,abs(st.x-.5));
       float grid=step(.965,fract(st.y*24.))+.45*step(.985,fract(st.x*4.));
       gl_FragColor=vec4(vec3(.036,.084,.16)+vec3(.35,.84,1.)*(edge+.19*grid),1.);
     }`});
   return new T.Mesh(g,mat);
 }
 for(let i=0;i<8;i++){
   const angle=i*tau/8;
   const start=new V(),mid=segment(start,angle,6,0);
   const end=segment(mid,angle+Math.sin(i*4+.7)*.51,[9,5,8,6,7,5,10,6][i],Math.sin(i*2)*2.1);
   const geometry=plane.clone();
   geometry.setAttribute('side',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count*3),3));
   geometry.setAttribute('travel',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count),1));
   const mat=new T.ShaderMaterial({vertexShader,fragmentShader,side:T.DoubleSide,transparent:true,depthWrite:false,
     uniforms:{t:time,amplitude:wave,signal:pulse,focus:{value:0},tint:{value:new T.Color(colors[i]).convertLinearToSRGB()}}});
   const mesh=new T.Mesh(geometry,mat),floor=floorMesh();
   mesh.frustumCulled=floor.frustumCulled=false;
   model.add(mesh,floor);
   arms.push({mesh,floor,color:colors[i],points:[start,mid,end],targets:[start.clone(),mid.clone(),end.clone()],samples:[],dirty:true});
 }
 plane.dispose();
 const hub=new T.Mesh(new T.CylinderGeometry(4/scale,4/scale,.18/scale,64),new T.MeshBasicMaterial({color:0x102340}));
 hub.position.y=-.095/scale;model.add(hub);
 const crown=new T.Mesh(new T.SphereGeometry(4.1,48,16,0,tau,0,Math.PI*.41),new T.MeshBasicMaterial({color:0x7bceff,wireframe:true,transparent:true,opacity:.19,side:T.DoubleSide}));
 crown.position.y=1.8;scene.add(crown);
 const core=new T.Group();scene.add(core);core.position.y=2;
 for(let i=0;i<5;i++){
   const ring=new T.Mesh(new T.TorusGeometry(2.7+i*.2,.022,5,100),new T.MeshBasicMaterial({color:colors[i]}));
   ring.rotation.set(i*.78,i*.38,0);core.add(ring);
 }
 const orb=new T.Mesh(new T.IcosahedronGeometry(2.36,4),new T.MeshBasicMaterial({wireframe:true,color:0x71ceff,transparent:true,opacity:.23,blending:T.AdditiveBlending}));
 core.add(orb);
 const dust=[];
 for(let i=0;i<4500;i++)dust.push((Math.random()-.5)*120,(Math.random()-.5)*65,(Math.random()-.5)*120);
 const stars=new T.BufferGeometry();
 stars.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 scene.add(new T.Points(stars,new T.PointsMaterial({color:0xa3caff,size:.046,transparent:true,opacity:.64})));
 function rebuild(arm){
   const curve=new T.CatmullRomCurve3(arm.points);
   arm.samples=curve.getSpacedPoints(96);
   arm.length=curve.getLength();
   const attrs=arm.mesh.geometry.attributes,deck=arm.floor.geometry.attributes.position;
   for(let j=0;j<=96;j++){
     const p=arm.samples[j];
     const tangent=arm.samples[Math.min(96,j+1)].clone().sub(arm.samples[Math.max(j-1,0)]);
     const side=new V(-tangent.z,0,tangent.x).normalize();
     for(let k=0;k<=48;k++){
       const idx=j*49+k;
       attrs.position.setXYZ(idx,p.x,p.y,p.z);
       attrs.side.setXYZ(idx,side.x,0,side.z);
       attrs.travel.setX(idx,arm.length*j/96);
     }
     for(let k=0;k<2;k++){
       const q=p.clone().addScaledVector(side,k?1.35:-1.35).divideScalar(scale);
       deck.setXYZ(j*2+k,q.x,q.y+(j===0?-.01:0)/scale,q.z);
     }
   }
   for(const attr of [attrs.position,attrs.side,attrs.travel,deck])attr.needsUpdate=true;
 }
 function grow(i,bend,lift){
   const arm=arms[i],path=arm.targets;
   if(path.length>=11)return false;
   const end=path.at(-1),delta=end.clone().sub(path.at(-2));
   const angle=Math.atan2(delta.x,-delta.z)+bend*Math.PI/180;
   const target=segment(end,angle,5,lift);
   history.push({i,bend,lift});
   path.push(target);
   arm.points.push(arm.points.at(-1).clone());
   arm.dirty=true;
   return true;
 }
 function undo(){
   const step=history.pop();
   if(!step)return;
   const arm=arms[step.i];
   arm.targets.pop();arm.points.pop();arm.dirty=true;
 }
 function animate(t,dt,amount,signal,selected,outside){
   time.value=t;wave.value=amount;pulse.value=signal;
   crown.visible=!outside;core.visible=outside;core.rotation.set(t*.14,t*.24,.3);
   for(const [i,arm] of arms.entries()){
     arm.mesh.material.uniforms.focus.value=i===selected?1:0;
     if(!arm.dirty)continue;
     arm.dirty=false;
     arm.points.forEach((p,k)=>{
       const goal=arm.targets[k];
       if(p.distanceTo(goal)>.008){
         p.lerp(goal,1-Math.exp(-dt*4));arm.dirty=true;
       }else p.copy(goal);
     });
     rebuild(arm);
   }
 }
 animate(0,.01,.9,100,0,true);
 const line=new T.Line3(),probe=new V();
 function constrain(pos){
   let best=Infinity,nearest=new V();
   for(const {samples} of arms){
     for(let i=1;i<samples.length;i++){
       const p=line.set(samples[i-1],samples[i]).closestPointToPoint(pos,true,probe);
       const d=p.distanceToSquared(pos);
       if(d<best){best=d;nearest.copy(p)}
     }
   }
   const offset=pos.clone().sub(nearest);offset.y=0;
   pos.copy(nearest).add(offset.clampLength(0,1.04));
 }
 return {arms,history,animate,grow,undo,constrain};
}
