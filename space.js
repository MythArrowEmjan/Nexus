import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
export const scale=70,eye=1.6;
export function buildSpace(scene){
 const model=new T.Group();
 model.scale.setScalar(scale);
 scene.add(model);
 scene.background=new T.Color(0x030710);
 const tau=Math.PI*2;
 const colors=['#5ff5e5','#80cfdd','#b2bcff','#ffd19b','#ffc27b','#8fe2cb','#6ad2eb','#a6caff'];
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
   float a=(uv.x-.5)*4.52;
   float vault=.5+.5*cos(travel*1.04);
   float phase=travel*.62-t;
   float u=a+.28*sin(phase);
   float n=.035*sin(3.*u+phase)+.022*sin(7.*u-phase*.6)+.014*sin(11.*u+phase)+.008*sin(17.*u+t);
   flash=exp(-pow(abs(travel-signal),2.));
   float r=2.05+amplitude*(n*4.+.19*sin(phase)+.27*flash);
   float span=1.+.24*vault;
   float rise=max(0.,cos(a));
   vec3 p=position+side*(sin(a)*r*span+.37*rise*sin(phase))+
     vec3(0.,1.14+r*cos(a)+rise*rise*(.35+1.55*vault),0.);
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
   float sweep=z+.62*cos(a*1.55)+.22*sin(z*.9+a*2.);
   float rib=abs(fract(sweep*.81)-.5);
   float seam=abs(fract(a*2.6)-.5);
   float vein=abs(fract(a*8.)-.5);
   float f=.5+.5*cos(z*.92-t*.9+a*2.);
   float fin=1.-smoothstep(.035,.084,rib);
   float lace=exp(-vein*31.)*.34+exp(-seam*24.)*.67;
   float aperture=smoothstep(.25,.37,rib)*smoothstep(.06,.11,seam);
   vec3 glass=mix(vec3(.025,.11,.16),tint,.09+.19*f+.12*focus);
   glass+=tint*(lace+.24*exp(-rib*7.)+flash*.68);
   vec3 brass=mix(vec3(.45,.24,.13),vec3(1.,.91,.69),.46+.48*cos(rib*68.+a*3.));
   vec3 shell=mix(glass,brass,fin);
   gl_FragColor=vec4(shell,mix(.76-.54*aperture,.99,fin));
 }`;
 function floorMesh(){
   const g=new T.PlaneGeometry(1,1,1,96);
   const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
     varying vec2 st;
     void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,fragmentShader:`
     varying vec2 st;
     void main(){
       float x=abs(st.x-.5);
       float edge=smoothstep(.47,.49,x)+.45*exp(-abs(x-.4)*210.);
       float tile=step(.988,fract(st.y*24.));
       vec3 deck=mix(vec3(.025,.083,.121),vec3(.12,.32,.35),.5+.5*cos(st.y*35.));
       gl_FragColor=vec4(deck+vec3(1.,.81,.52)*edge+tile*.088,1.);
     }`});
   return new T.Mesh(g,mat);
 }
 for(let i=0;i<8;i++){
   const angle=i*tau/8;
   const start=new V(),mid=segment(start,angle,6,0);
   const end=segment(mid,angle+Math.sin(i*4+.7)*.51,[9,5,8,6,7,5,10,6][i],Math.sin(i*2)*3.6);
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
 // A suspended atrium above a softly rippled horizon.
 const sky=new T.Mesh(new T.SphereGeometry(78,48,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,vertexShader:`
   varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`
   varying vec3 ray;
   void main(){
     vec3 d=normalize(ray);
     float sun=pow(max(0.,dot(d,normalize(vec3(.42,.17,-1.)))),12.);
     vec3 sky=mix(vec3(.012,.032,.094),vec3(.13,.41,.50),exp(-abs(d.y)*5.));
     sky+=vec3(.95,.47,.22)*sun*exp(-abs(d.y)*2.8);
     float ridge=.034+.028*sin(d.x*27.+d.z*8.)+.014*sin(47.*d.z+19.*d.x);
     sky=mix(sky,vec3(.055,.135,.21),1.-smoothstep(ridge,ridge+.004,d.y));
     gl_FragColor=vec4(sky,1.);
   }`}));
 scene.add(sky);
 const sea=new T.Mesh(new T.PlaneGeometry(155,155),new T.ShaderMaterial({
   uniforms:{t:time},vertexShader:`
   varying vec3 p;
   void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`
   uniform float t;varying vec3 p;
   void main(){
     float r=length(p.xz);
     float ripple=sin(r*3.-t*.7+sin(p.x*.9)+.7*cos(p.z*2.));
     float light=exp(-abs(r-10.+.6*ripple)*.24);
     vec3 c=mix(vec3(.015,.038,.093),vec3(.038,.18,.225),light);
     c+=vec3(.05,.2,.21)*pow(.5+.5*ripple,12.)*light*.45;
     c=mix(c,vec3(.10,.24,.31),smoothstep(24.,72.,r));
     gl_FragColor=vec4(c,1.);
   }`}));
 sea.rotation.x=-Math.PI/2;sea.position.y=-10;scene.add(sea);
 const core=new T.Group();scene.add(core);
 const ribs=new T.InstancedMesh(new T.TubeGeometry(new T.CatmullRomCurve3([
   new V(3.98,0,0),new V(3.83,2.25,.16),new V(3.1,4.1,.63),new V(1.48,5.22,.65),new V(.83,5.38,.23)
 ]),32,.055,8,false),new T.MeshStandardMaterial({color:0xffdfae,metalness:.46,roughness:.3}),24);
 const matrix=new T.Matrix4();
 for(let i=0;i<24;i++){
   matrix.makeRotationY((Math.floor(i/3)+.5)*tau/8+(i%3-1)*.046);
   ribs.setMatrixAt(i,matrix);
 }
 core.add(ribs);
 scene.add(new T.HemisphereLight(0xfff4df,0x43859c,2.15));
 const sun=new T.DirectionalLight(0xffd2a1,2.3);
 sun.position.set(6,11,-5);scene.add(sun);
 const lantern=new T.Group();core.add(lantern);
 const gem=new T.Mesh(new T.OctahedronGeometry(.61),new T.MeshStandardMaterial({color:0xffddaf,emissive:0xe87737,flatShading:true}));
 gem.scale.y=1.6;lantern.add(gem);
 for(const [radius,y] of [[.86,5.36],[1.19,5.18],[1.65,4.92],[3.68,.024],[3.84,.026]]){
   const ring=new T.Mesh(new T.TorusGeometry(radius,.029,6,80),new T.MeshBasicMaterial({color:0xffe1ab}));
   ring.rotation.x=Math.PI/2;ring.position.y=y;core.add(ring);
 }
 const glowCanvas=document.createElement('canvas');
 glowCanvas.width=glowCanvas.height=128;
 const pen=glowCanvas.getContext('2d'),grad=pen.createRadialGradient(64,64,0,64,64,64);
 grad.addColorStop(0,'#fff2ce');grad.addColorStop(.28,'#ffb36480');grad.addColorStop(1,'#ff8a3300');
 pen.fillStyle=grad;pen.fillRect(0,0,128,128);
 const glow=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(glowCanvas),blending:T.AdditiveBlending,transparent:true,depthWrite:false}));
 glow.scale.setScalar(5);lantern.add(glow);
 const portals=new T.InstancedMesh(new T.TorusGeometry(1.65,.055,8,64),new T.MeshBasicMaterial({color:0xffddaa}),16);
 portals.frustumCulled=false;scene.add(portals);
 const terraces=new T.InstancedMesh(new T.CylinderGeometry(2.18,1.65,.46,48),new T.MeshStandardMaterial({color:0x276778,metalness:.4}),8);
 terraces.frustumCulled=false;scene.add(terraces);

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
   lantern.position.y=4.05+.14*Math.sin(t);
   lantern.rotation.y=t*.48;
   sea.position.y=Math.min(-10,...arms.map(a=>Math.min(...a.targets.map(p=>p.y))-3));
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
     const tip=arm.samples[96],direction=tip.clone().sub(arm.samples[95]).normalize();
     terraces.setMatrixAt(i,matrix.makeTranslation(tip.x,tip.y-.24,tip.z));
     for(let j=0;j<2;j++){
       const center=tip.clone().addScaledVector(direction,1.35+j*.32);
       matrix.makeRotationY(Math.atan2(direction.x,direction.z));
       matrix.setPosition(center.x,tip.y+1.42,center.z);
       portals.setMatrixAt(i*2+j,matrix);
     }
     terraces.instanceMatrix.needsUpdate=portals.instanceMatrix.needsUpdate=true;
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
