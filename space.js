import * as T from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';
export const scale=70,eye=1.6;
export function buildSpace(scene){
 const model=new T.Group();
 model.scale.setScalar(scale);
 scene.add(model);
 const m=1/scale;
 const world=new T.Group();
 model.add(world);
 scene.background=new T.Color(0x04081b);
 scene.fog=new T.FogExp2(0x081432,.032);
 const uniforms={clock:{value:0},wave:{value:1},pulse:{value:100}};
 // Source surface spans 36 m from the rear wall to the far end.
 const shell=new T.PlaneGeometry(1,1,144,240);
 const fabric=new T.ShaderMaterial({
   uniforms,side:T.DoubleSide,
   vertexShader:`
   uniform float clock,wave,pulse;
   varying vec2 surface;
   varying float flash;
   void main(){
     float z=6.-uv.y*36.;
     float a=(uv.x-.5)*4.68;
     float phase=z*.38+clock*.72;
     float u=a+.32*sin(phase*.75);
     float n=.035*sin(3.*u+phase)+.022*sin(7.*u-phase*.6)+.014*sin(11.*u+phase)+.008*sin(17.*u+clock);
     flash=exp(-pow(abs(z+pulse)*.65,2.));
     float r=4.9+wave*(n*8.+.58*sin(phase)+.38*flash);
     vec3 p=vec3(sin(a)*r,1.85+cos(a)*r*.96,z);
     surface=vec2(a,z+.42*sin(a*3.+phase)*wave);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p/${scale}.0,1.);
   }`,
   fragmentShader:`
   varying vec2 surface;
   varying float flash;
   uniform float clock;
   void main(){
     float a=surface.x,z=surface.y;
     float d=abs(fract(z*1.6)-.5);
     float line=abs(fract(a*12.)-.5);
     float flow=.5+.5*cos(z*.63+clock*1.4+a*2.);
     vec3 hue=mix(vec3(.17,.84,1.),vec3(.72,.36,1.),.5+.5*sin(a*1.7+z*.26+clock*.35));
     float edge=exp(-d*24.)+.29*exp(-d*6.);
     float vein=exp(-line*38.);
     float rib=.5+.5*cos(6.283*d);
     vec3 color=vec3(.012,.026,.075)+hue*(.12*rib+edge*(.32+.72*flow)+vein*.22+flash*.62);
     color+=vec3(.62,.9,1.)*pow(flow,8.)*vein*edge;
     gl_FragColor=vec4(color,1.);
   }`
 });
 const vault=new T.Mesh(shell,fabric);
 vault.frustumCulled=false;
 world.add(vault);
 function box(x,y,z,w,h,d,color){
   const mesh=new T.Mesh(new T.BoxGeometry(w*m,h*m,d*m),new T.MeshBasicMaterial({color}));
   mesh.position.set(x*m,y*m,z*m);world.add(mesh);return mesh;
 }
 box(0,-.06,-12,15,.1,36,0x080f25);
 const grid=new T.GridHelper(36*m,36,0x367eaa,0x193558);
 grid.position.z=-12*m;world.add(grid);
 for(const sign of [-1,1]){
   box(sign*1.74,.005,-12,.028,.01,36,0x91faff);
   box(sign*1.82,.005,-12,.012,.01,36,0x6962ff);
   box(sign*4,3,-10,4.6,6,.24,0x111838);
   box(sign*1.7,1.8,-9.85,.065,3.6,.08,0xe6fdff);
   for(let j=0;j<6;j++){
     const z=2-j*5;
     box(sign*2.85,.4,z,.78,.8,.78,0x243968);
     box(sign*2.85,.81,z,.79,.02,.79,0x76e4ff);
   }
 }
 box(0,5,-10,3.4,2.8,.24,0x111838);
 box(0,3.6,-9.85,3.46,.06,.08,0xfaffff);
 for(const z of [6,-30])box(0,3,z,15,10,.05,0x090e24);
 for(let j=0;j<10;j++){
   for(const sign of [-1,1])box(sign*.12,.015,2-j*3,.32,.01,.035,0x79dff5).rotation.y=-sign*.6;
 }
 for(let i=0;i<=16;i++)box(-1.55,i*.1+.012,-9.8,i%5?.08:.2,.014,.03,0xffd299);
 const core=new T.Group();
 world.add(core);
 const orb=new T.Mesh(new T.IcosahedronGeometry(1.12*m,5),new T.MeshBasicMaterial({wireframe:true,color:0x7adfff,transparent:true,opacity:.36,blending:T.AdditiveBlending}));
 core.add(orb);
 for(let i=0;i<7;i++){
   const ring=new T.Mesh(new T.TorusGeometry((1.34+i*.075)*m,.012*m,6,96),new T.MeshBasicMaterial({color:i%2?0xb388ff:0x8cffff}));
   ring.rotation.set(.36*i,.62*i,0);core.add(ring);
 }
 const dust=[];
 for(let i=0;i<1800;i++)dust.push((Math.random()-.5)*9*m,Math.random()*6*m,(6-36*Math.random())*m);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(dust,3));
 const points=new T.Points(geo,new T.PointsMaterial({color:0xb3edff,size:.018,transparent:true,opacity:.75}));
 world.add(points);
 return (t,amount,pulse)=>{
   uniforms.clock.value=t;uniforms.wave.value=amount;uniforms.pulse.value=pulse;
   core.position.set(0,(2.25+.23*Math.sin(t))*m,-26*m);
   core.rotation.set(t*.23,t*.44,t*.09);
   points.position.y=.28*m*Math.sin(t*.48);
 };
}
