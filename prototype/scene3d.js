/* Prumo · cena 3D (three.js)
   Substitui o desenho 2D do canteiro por modelos 3D com luz, sombra e
   material. Lê o mesmo estado do jogo (S, BLD, CRANE, DEPOT...) e só
   desenha: nenhuma regra do jogo mora aqui. Se o WebGL não existir,
   o jogo segue com a cena 2D antiga. */
import * as THREE from 'three';
import {RoundedBoxGeometry} from './vendor/RoundedBoxGeometry.js';
import {mergeGeometries} from './vendor/BufferGeometryUtils.js';

const G=window;                    /* globais do jogo (script clássico) */
const TAU=Math.PI*2;
const clamp01=t=>Math.max(0,Math.min(1,t));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>{t=clamp01(t);return t*t*(3-2*t);};
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};

/* ------------------------------------------------------------------ */
/* materiais e texturas                                                */
/* ------------------------------------------------------------------ */
const _mats=new Map();
function mat(color,o={}){
  const key=color+"|"+JSON.stringify(o,(k,v)=>v&&v.isTexture?v.uuid:v);
  if(_mats.has(key))return _mats.get(key);
  const m=new THREE.MeshStandardMaterial({
    color,roughness:o.r??.78,metalness:o.m??0,flatShading:!!o.flat,
    transparent:o.op!==undefined&&o.op<1,opacity:o.op??1,depthWrite:o.op===undefined||o.op>=1,
    emissive:o.e||"#000000",emissiveIntensity:o.ei??1,side:o.ds?THREE.DoubleSide:THREE.FrontSide,
    map:o.map||null,alphaTest:o.at||0,vertexColors:!!o.vc});
  _mats.set(key,m);return m;
}
function canvasTex(w,h,draw,rep){
  const c=document.createElement("canvas");c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  t.anisotropy=8;
  if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;}
  return t;
}
function noise(g,w,h,cols,n,sz){
  for(let i=0;i<n;i++){g.fillStyle=cols[i%cols.length];const s=sz*(.5+hash(i*3.1));
    g.fillRect(hash(i*1.7)*w,hash(i*2.3)*h,s,s*(.6+hash(i)*.8));}
}
const TEX={};
function buildTextures(){
  TEX.brick=canvasTex(256,128,(g,w,h)=>{
    g.fillStyle="#e8c9a8";g.fillRect(0,0,w,h);           /* argamassa */
    const rows=4,cols=4,bh=h/rows,bw=w/cols;
    for(let r=0;r<rows;r++)for(let c=-1;c<=cols;c++){
      const x=c*bw+(r%2?bw/2:0),k=hash(r*17+c*5);
      g.fillStyle=`hsl(${14+k*8},${52+k*12}%,${44+k*9}%)`;
      g.fillRect(x+3,r*bh+3,bw-6,bh-6);
      g.fillStyle="rgba(255,255,255,.08)";g.fillRect(x+3,r*bh+3,bw-6,4);
      g.fillStyle="rgba(0,0,0,.12)";g.fillRect(x+3,r*bh+bh-7,bw-6,4);
      /* furos do bloco cerâmico */
      g.fillStyle="rgba(60,20,10,.25)";for(let f=0;f<3;f++)g.fillRect(x+10+f*(bw-20)/3,r*bh+bh*.42,(bw-26)/3-4,bh*.16);
    }
  },true);
  TEX.plaster=canvasTex(128,128,(g,w,h)=>{g.fillStyle="#f1e6d2";g.fillRect(0,0,w,h);noise(g,w,h,["rgba(120,90,60,.05)","rgba(255,255,255,.12)"],500,3);},true);
  TEX.dirt=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle="#cfa676";g.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){g.fillStyle=i%2?"rgba(150,110,70,.18)":"rgba(240,214,170,.18)";
      g.beginPath();g.ellipse(hash(i)*w,hash(i+9)*h,20+hash(i+4)*60,8+hash(i+7)*20,hash(i+2)*3,0,TAU);g.fill();}
    noise(g,w,h,["rgba(110,80,50,.45)","rgba(255,244,222,.5)","rgba(90,70,55,.35)"],5200,3.2);
  },true);
  TEX.grass=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle="#7aa45e";g.fillRect(0,0,w,h);
    for(let i=0;i<80;i++){g.fillStyle=i%2?"rgba(60,110,50,.25)":"rgba(160,200,110,.22)";
      g.beginPath();g.ellipse(hash(i*5)*w,hash(i*7)*h,30+hash(i)*70,20+hash(i+1)*40,0,0,TAU);g.fill();}
    noise(g,w,h,["rgba(50,90,40,.5)","rgba(190,220,140,.45)"],6000,2.4);
  },true);
  TEX.asphalt=canvasTex(512,256,(g,w,h)=>{
    g.fillStyle="#4a515c";g.fillRect(0,0,w,h);
    noise(g,w,h,["rgba(20,24,30,.5)","rgba(160,165,175,.35)"],7000,2);
    g.strokeStyle="rgba(25,28,34,.45)";g.lineWidth=3;
    for(let i=0;i<6;i++){g.beginPath();let x=hash(i)*w,y=hash(i+3)*h;g.moveTo(x,y);
      for(let k=0;k<5;k++){x+=(hash(i*9+k)-.5)*60;y+=(hash(i*7+k)-.3)*30;g.lineTo(x,y);}g.stroke();}
  },true);
  TEX.walk=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#d8d2c4";g.fillRect(0,0,w,h);
    g.strokeStyle="rgba(120,110,95,.35)";g.lineWidth=3;
    for(let x=0;x<=w;x+=64){g.beginPath();g.moveTo(x,0);g.lineTo(x,h);g.stroke();}
    for(let y=0;y<=h;y+=64){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
    noise(g,w,h,["rgba(90,80,70,.15)","rgba(255,255,255,.25)"],1400,2);
  },true);
  TEX.hatch=canvasTex(128,128,(g,w,h)=>{
    g.clearRect(0,0,w,h);g.fillStyle="rgba(255,200,40,.85)";
    for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*64,h);g.lineTo(i*64+32,h);g.lineTo(i*64+32+h,0);g.lineTo(i*64+h,0);g.fill();}
  },true);
  TEX.drum=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#f3f4f2";g.fillRect(0,0,w,h);
    g.fillStyle="#f26b1d";
    for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*128,h);g.lineTo(i*128+46,h);g.lineTo(i*128+46+h*.9,0);g.lineTo(i*128+h*.9,0);g.fill();}
    noise(g,w,h,["rgba(120,120,110,.12)"],400,3);
  },true);
  TEX.sign=canvasTex(512,160,(g,w,h)=>{
    g.fillStyle="#f6f3ea";g.fillRect(0,0,w,h);
    g.fillStyle="#17304d";g.fillRect(0,0,w,40);
    g.fillStyle="#fff";g.font="800 26px Barlow,system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";
    g.fillText("CONSTRUTORA",w/2,21);
    g.fillStyle="#17304d";g.font="900 66px 'Barlow Condensed',Barlow,system-ui,sans-serif";g.fillText("OBRA PRUMO",w/2,92);
    g.fillStyle="#f26b1d";g.fillRect(0,h-26,w,26);
    g.fillStyle="#fff";g.font="700 18px Barlow,system-ui,sans-serif";g.fillText("RESIDENCIAL · 3 PAVIMENTOS · USO DE EPI OBRIGATÓRIO",w/2,h-13);
  });
  TEX.fence=canvasTex(64,64,(g,w,h)=>{
    g.clearRect(0,0,w,h);g.strokeStyle="rgba(230,236,240,.85)";g.lineWidth=2;
    g.beginPath();g.moveTo(0,0);g.lineTo(w,h);g.moveTo(w,0);g.lineTo(0,h);g.stroke();
  },true);
  TEX.net=canvasTex(64,64,(g,w,h)=>{
    g.fillStyle="rgba(242,107,29,.28)";g.fillRect(0,0,w,h);
    g.strokeStyle="rgba(255,140,60,.9)";g.lineWidth=2;
    g.beginPath();for(let i=0;i<=w;i+=16){g.moveTo(i,0);g.lineTo(i,h);g.moveTo(0,i);g.lineTo(w,i);}g.stroke();
  },true);
  TEX.cityDay=canvasTex(128,256,(g,w,h)=>{
    g.fillStyle="#dfe7ee";g.fillRect(0,0,w,h);
    for(let r=0;r<16;r++)for(let c=0;c<6;c++){g.fillStyle=hash(r*7+c)<.5?"#9fb6c9":"#b9cad8";g.fillRect(8+c*20,8+r*15,12,9);}
  },true);
  TEX.cityNight=canvasTex(128,256,(g,w,h)=>{
    g.fillStyle="#000";g.fillRect(0,0,w,h);
    for(let r=0;r<16;r++)for(let c=0;c<6;c++){if(hash(r*13+c*3)<.38){g.fillStyle=hash(r+c)<.5?"#ffd89a":"#ffe9c4";g.fillRect(8+c*20,8+r*15,12,9);}}
  },true);
  TEX.wrap=canvasTex(64,64,(g,w,h)=>{
    g.fillStyle="rgba(235,245,255,.28)";g.fillRect(0,0,w,h);
    g.strokeStyle="rgba(255,255,255,.55)";g.lineWidth=2;
    for(let i=0;i<4;i++){g.beginPath();g.moveTo(0,i*16+4);g.bezierCurveTo(20,i*16,40,i*16+10,64,i*16+4);g.stroke();}
  },true);
  TEX.flow=canvasTex(64,16,(g,w,h)=>{g.fillStyle="#5c646e";g.fillRect(0,0,w,h);g.fillStyle="#9aa2ab";g.fillRect(0,0,24,h);},true);
}

/* ------------------------------------------------------------------ */
/* geometria                                                           */
/* ------------------------------------------------------------------ */
function M(geo,material,cast=true,recv=true){const m=new THREE.Mesh(geo,material);m.castShadow=cast;m.receiveShadow=recv;return m;}
function scaleUV(geo,su,sv){const uv=geo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*su,uv.getY(i)*sv);uv.needsUpdate=true;return geo;}
/* caixa por limites (x0..x1, y0..y1, z0..z1) */
function B(parent,x0,x1,y0,y1,z0,z1,material,opt={}){
  const w=Math.abs(x1-x0),h=Math.abs(y1-y0),d=Math.abs(z1-z0);
  if(w<1e-4||h<1e-4||d<1e-4)return null;
  let geo=opt.r?new RoundedBoxGeometry(w,h,d,2,Math.min(opt.r,w/2,h/2,d/2)):new THREE.BoxGeometry(w,h,d);
  if(opt.uv)scaleUV(geo,(opt.uvAxis==="z"?d:w)/opt.uv[0],h/opt.uv[1]);
  const m=M(geo,material,opt.cast!==false,opt.recv!==false);
  m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);
  if(parent)parent.add(m);return m;
}
const _up=new THREE.Vector3(0,1,0);
/* cilindro entre dois pontos (treliças, cabos, tubos) */
function rodGeo(a,b,r,seg=5){
  const A=new THREE.Vector3(...a),Bv=new THREE.Vector3(...b),d=Bv.clone().sub(A),L=d.length();
  const g=new THREE.CylinderGeometry(r,r,L,seg,1,false);
  const q=new THREE.Quaternion().setFromUnitVectors(_up,d.normalize());
  g.applyQuaternion(q);g.translate((A.x+Bv.x)/2,(A.y+Bv.y)/2,(A.z+Bv.z)/2);
  return g;
}
function rods(list,r,seg){return mergeGeometries(list.map(([a,b,rr])=>rodGeo(a,b,rr||r,seg)));}
function cylY(r0,r1,h,seg,material,x,y,z){const m=M(new THREE.CylinderGeometry(r0,r1,h,seg),material);m.position.set(x,y+h/2,z);return m;}

/* árvore baixo-poli: copa com vários blocos amassados */
function treeGeo(seed,conifer){
  const parts=[];
  const trunkH=conifer?.45:.55+hash(seed)*.3;
  const trunk=new THREE.CylinderGeometry(.05,.085,trunkH,6);trunk.translate(0,trunkH/2,0);
  paint(trunk,"#6b4a30");parts.push(trunk);
  if(conifer){
    for(let i=0;i<3;i++){const r=.5-i*.13,h=.75-i*.12;
      const c=new THREE.ConeGeometry(r,h,7);c.translate(0,trunkH+.25+i*.38+h/2-.2,0);jitter(c,seed+i,.05);
      paint(c,i%2?"#2f6b45":"#3b7a4f",.22);parts.push(c);}
  }else{
    const n=3+Math.floor(hash(seed+1)*3),green=["#5d9a4e","#6aa956","#4f8c48","#78b45f"][Math.floor(hash(seed+5)*4)];
    for(let i=0;i<n;i++){
      const r=.3+hash(seed+i*3)*.22;
      const s=new THREE.IcosahedronGeometry(r,1);jitter(s,seed+i*7,.07);
      s.scale(1,.86,1);
      s.translate((hash(seed+i)-.5)*.5,trunkH+.25+hash(seed+i*2)*.35,(hash(seed+i*4)-.5)*.4);
      paint(s,green,.28);parts.push(s);
    }
  }
  return mergeGeometries(parts.map(p=>p.toNonIndexed()));
}
function jitter(g,seed,a){const p=g.attributes.position;const tmp={};
  for(let i=0;i<p.count;i++){const k=p.getX(i).toFixed(3)+","+p.getY(i).toFixed(3)+","+p.getZ(i).toFixed(3);
    if(!tmp[k])tmp[k]=[(hash(seed+i*1.3)-.5)*a*2,(hash(seed+i*2.1)-.5)*a*2,(hash(seed+i*3.7)-.5)*a*2];
    p.setXYZ(i,p.getX(i)+tmp[k][0],p.getY(i)+tmp[k][1],p.getZ(i)+tmp[k][2]);}
  g.computeVertexNormals();}
/* cor por vértice: mais escura embaixo (oclusão barata) */
function paint(g,hex,ao=0){
  const c=new THREE.Color(hex),p=g.attributes.position;
  g.computeBoundingBox();const y0=g.boundingBox.min.y,y1=g.boundingBox.max.y;
  const col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const t=(p.getY(i)-y0)/Math.max(1e-3,y1-y0);const f=1-ao*(1-t);
    col[i*3]=c.r*f;col[i*3+1]=c.g*f;col[i*3+2]=c.b*f;}
  g.setAttribute("color",new THREE.BufferAttribute(col,3));
}

/* ------------------------------------------------------------------ */
/* cena                                                                */
/* ------------------------------------------------------------------ */
let renderer,scene,camera,sun,hemi,canvas,stage,tagLayer;
const W={w:1,h:1};
const lampLights=[];
const dyn={};          /* objetos que mudam a cada quadro */

function init(){
  stage=document.getElementById("stage");
  const old=document.getElementById("scene");
  canvas=document.createElement("canvas");canvas.id="scene3d";
  canvas.setAttribute("aria-label",old.getAttribute("aria-label")||"");
  canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
  old.style.display="none";old.after(canvas);
  renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});
  if(!renderer.capabilities.isWebGL2&&!renderer.getContext())throw new Error("sem webgl");
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.9;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000,0);
  scene=new THREE.Scene();
  scene.fog=new THREE.Fog("#cfe3f0",34,90);
  camera=new THREE.PerspectiveCamera(24,1,.5,260);
  hemi=new THREE.HemisphereLight("#dcecff","#8a7356",1.25);scene.add(hemi);
  sun=new THREE.DirectionalLight("#fff4e2",3.0);sun.castShadow=true;
  const mob=Math.min(screen.width,screen.height)<600;
  sun.shadow.mapSize.set(mob?1536:2048,mob?1536:2048);
  const sc=sun.shadow.camera;sc.left=-14;sc.right=14;sc.top=14;sc.bottom=-14;sc.near=1;sc.far=80;
  sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=3;
  scene.add(sun);scene.add(sun.target);
  tagLayer=document.createElement("div");tagLayer.id="s3tags";
  tagLayer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:11;overflow:hidden";
  canvas.after(tagLayer);
  buildTextures();
  buildWorld();
  window.addEventListener("resize",resize);resize();
  gestures();
}
function resize(){
  const r=stage.getBoundingClientRect();W.w=Math.max(1,r.width);W.h=Math.max(1,r.height);
  const dpr=Math.min(2.5,window.devicePixelRatio||1);
  renderer.setPixelRatio(dpr);renderer.setSize(W.w,W.h,false);
  camera.aspect=W.w/W.h;camera.updateProjectionMatrix();CAMF.ready=false;
  if(measureChrome)measureChrome();
}

/* ---------- câmera que enquadra o canteiro entre o HUD e o dock ---------- */
const CAMF={dist:40,ox:0,oy:0,ready:false};
/* gestos: arrastar move, pinça/roda aproxima, dois toques volta */
const USER={zoom:1,zoomT:1,px:0,pz:0,pxT:0,pzT:0};
function clampUser(){USER.zoomT=Math.max(.38,Math.min(1,USER.zoomT));
  const lim=(1-USER.zoomT)*9+.4;USER.pxT=Math.max(-lim,Math.min(lim,USER.pxT));USER.pzT=Math.max(-lim*.6,Math.min(lim*.6,USER.pzT));}
function gestures(){
  const pts=new Map();let last=null,pinch0=null,moved=0,lastTap=0;
  canvas.style.touchAction="none";
  const worldPerPx=()=>2*CAMF.dist*USER.zoom*Math.tan(camera.fov*Math.PI/360)/W.h;
  canvas.addEventListener("pointerdown",e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;
    if(pts.size===2){const [a,b]=[...pts.values()];pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),z:USER.zoomT};}});
  canvas.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size>=2&&pinch0){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);USER.zoomT=pinch0.z*pinch0.d/Math.max(20,d);clampUser();return;}
    const k=worldPerPx();USER.pxT-=dx*k;USER.pzT-=dy*k*1.35;clampUser();});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch0=null;
    if(moved<6&&e.type==="pointerup"){const now=performance.now();if(now-lastTap<320){USER.zoomT=1;USER.pxT=USER.pzT=0;}lastTap=now;}};
  canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);
  canvas.addEventListener("wheel",e=>{e.preventDefault();USER.zoomT*=Math.exp(e.deltaY*.0012);clampUser();},{passive:false});
}
const CAM_DIR=new THREE.Vector3(-.14,.95,1).normalize();
const _v=new THREE.Vector3();
function fitCamera(dt){
  const dbg=window.PRUMO3D_VIEW;
  if(dbg){camera.clearViewOffset();camera.position.set(...dbg.pos);camera.lookAt(...dbg.at);camera.updateMatrixWorld();return;}
  const H=craneHeight();
  const pts=[[.4,0,4.6],[15.0,0,4.6],[.4,0,12.3],[15.0,0,12.3],[CRANE.x,H+1.9,CRANE.z],
    [CRANE.x-2.2,H+1.0,CRANE.z],[CRANE.x+2.2,H+1.0,CRANE.z],[BLD.x0,builtFloors()*FH+1,BLD.z1]];
  const target=new THREE.Vector3(7.6,1.6,8.2);
  const top=HUD_B||110,bot=DOCK_T||W.h-150,band=Math.max(120,bot-top);
  camera.clearViewOffset();
  const bbox=d=>{
    camera.position.copy(target).addScaledVector(CAM_DIR,d);camera.lookAt(target);camera.updateMatrixWorld();
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    pts.forEach(p=>{_v.set(p[0],p[1],p[2]).project(camera);x0=Math.min(x0,_v.x);x1=Math.max(x1,_v.x);y0=Math.min(y0,_v.y);y1=Math.max(y1,_v.y);});
    return{x0,x1,y0,y1};
  };
  let lo=8,hi=160;
  for(let i=0;i<22;i++){const m=(lo+hi)/2,b=bbox(m);
    const wpx=(b.x1-b.x0)/2*W.w,hpx=(b.y1-b.y0)/2*W.h;
    if(wpx<=W.w*1.02&&hpx<=band*.97)hi=m;else lo=m;}
  const b=bbox(hi);
  const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
  const ox=cx*W.w/2,oy=((1-cy)/2*W.h)-(top+band/2);
  if(!CAMF.ready){CAMF.dist=hi;CAMF.ox=ox;CAMF.oy=oy;CAMF.ready=true;}
  else{const k=Math.min(1,dt*1.6);CAMF.dist=lerp(CAMF.dist,hi,k);CAMF.ox=lerp(CAMF.ox,ox,k);CAMF.oy=lerp(CAMF.oy,oy,k);}
  const U=USER;U.zoom=lerp(U.zoom,U.zoomT,Math.min(1,dt*10));U.px=lerp(U.px,U.pxT,Math.min(1,dt*10));U.pz=lerp(U.pz,U.pzT,Math.min(1,dt*10));
  const tg2=target.clone();tg2.x+=U.px;tg2.z+=U.pz;
  camera.position.copy(tg2).addScaledVector(CAM_DIR,CAMF.dist*U.zoom);camera.lookAt(tg2);
  camera.setViewOffset(W.w,W.h,CAMF.ox,CAMF.oy*U.zoom+(1-U.zoom)*0,W.w,W.h);
  scene.fog.near=CAMF.dist+6;scene.fog.far=CAMF.dist+75;camera.far=CAMF.dist+120;camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
function project(x,y,z){_v.set(x,y,z).project(camera);return[(_v.x*.5+.5)*W.w,(-_v.y*.5+.5)*W.h];}

/* ------------------------------------------------------------------ */
/* mundo estático                                                      */
/* ------------------------------------------------------------------ */
function plane(x0,x1,z0,z1,material,y=0,rep){
  const g=new THREE.PlaneGeometry(x1-x0,z1-z0);g.rotateX(-Math.PI/2);
  if(rep)scaleUV(g,(x1-x0)/rep,(z1-z0)/rep);
  const m=M(g,material,false,true);m.position.set((x0+x1)/2,y,(z0+z1)/2);scene.add(m);return m;
}
function buildWorld(){
  
  /* chão: gramado, lote de terra, calçadas e rua */
  dyn.grassMat=mat("#ffffff",{map:TEX.grass,r:.95});
  dyn.dirtMat=mat("#ffffff",{map:TEX.dirt,r:.96});
  dyn.asphaltMat=mat("#ffffff",{map:TEX.asphalt,r:.88});
  plane(-60,80,-40,40,dyn.grassMat,-.02,16);
  plane(-6,26,3.9,10.5,dyn.dirtMat,0,5.5);
  const walkMat=mat("#ffffff",{map:TEX.walk,r:.9});
  B(scene,-60,80,0,.07,10.5,10.95,walkMat,{cast:false});
  B(scene,-60,80,0,.09,10.93,10.99,mat("#c9c3b5"),{cast:false});
  plane(-60,80,10.99,12.25,dyn.asphaltMat,.0,3);
  B(scene,-60,80,0,.09,12.21,12.27,mat("#c9c3b5"),{cast:false});
  B(scene,-60,80,0,.07,12.25,13.3,walkMat,{cast:false});
  /* faixa central tracejada */
  const dash=[];for(let x=-30;x<45;x+=1.0){const g=new THREE.PlaneGeometry(.55,.07);g.rotateX(-Math.PI/2);g.translate(x,.012,11.6);dash.push(g);}
  scene.add(M(mergeGeometries(dash),mat("#f4eedb",{r:.6}),false,true));
  /* rebaixo de guia nos portões */
  [[10.0,12.0],[12.6,14.3]].forEach(([a,b])=>B(scene,a,b,0,.075,10.48,10.97,mat("#bdb7aa"),{cast:false}));
  /* marcas de pneu no lote */
  const track=mat("#7d5c3e",{op:.28,r:1});
  [[-.22],[.22]].forEach(([o])=>{
    const c=new THREE.QuadraticBezierCurve3(new THREE.Vector3(11+o,.01,10.5),new THREE.Vector3(11+o,.01,9.7),new THREE.Vector3(12.05+o,.01,8.35));
    scene.add(ribbon(c.getPoints(16),.14,track));
    scene.add(ribbon([new THREE.Vector3(13.45+o,.01,8.35),new THREE.Vector3(13.45+o,.01,10.5)],.14,track));
  });
  /* baia de descarga zebrada */
  const bay=plane(BAY.x0,BAY.x1,BAY.z0,BAY.z1,mat("#ffffff",{map:TEX.hatch,op:.95,r:.8,at:.05}),.012,.9);bay.renderOrder=1;
  outline(BAY.x0,BAY.x1,BAY.z0,BAY.z1,"#ffc531",.06);
  /* área de içamento e área reservada */
  plane(STAGING.x-.75,STAGING.x+.75,STAGING.z-.5,STAGING.z+.5,mat("#f26b1d",{op:.16}),.011);
  outline(STAGING.x-.75,STAGING.x+.75,STAGING.z-.5,STAGING.z+.5,"#f26b1d",.04);
  dyn.reserved=new THREE.Group();scene.add(dyn.reserved);
  const R=RESERVED;
  const rp=new THREE.PlaneGeometry(R.x1-R.x0,R.z1-R.z0);rp.rotateX(-Math.PI/2);
  const rm=M(rp,mat("#3ea6ff",{op:.14}),false,true);rm.position.set((R.x0+R.x1)/2,.012,(R.z0+R.z1)/2);dyn.reserved.add(rm);
  dashedOutline(dyn.reserved,R.x0,R.x1,R.z0,R.z1,"#3ea6ff");
  /* ponto de espera */
  dyn.rest=new THREE.Group();scene.add(dyn.rest);
  const rr=new THREE.PlaneGeometry(REST.x1-REST.x0,REST.z1-REST.z0);rr.rotateX(-Math.PI/2);
  const rrm=M(rr,mat("#f26b1d",{op:.12}),false,true);rrm.position.set((REST.x0+REST.x1)/2,.012,(REST.z0+REST.z1)/2);dyn.rest.add(rrm);
  bench(dyn.rest,REST.x0+.35,REST.z0+.3,REST.x1-REST.x0-.7);
  waterCooler(dyn.rest,REST.x1-.42,REST.z1-.38);
  /* fundo: morros, cidade e árvores */
  backdrop();
  fence();
  lamps();
  props();
  depot();
  crane();
  dyn.building=new THREE.Group();scene.add(dyn.building);
  dyn.floorGroups=[];dyn.floorSig=[];
  for(let i=0;i<FLOORS;i++){const g=new THREE.Group();dyn.building.add(g);dyn.floorGroups.push(g);dyn.floorSig.push("");}
  B(dyn.building,BLD.x0-.25,BLD.x1+.25,0,.22,BLD.z0-.2,BLD.z1+.25,mat("#b9bec4",{r:.9}));
  dyn.roof=new THREE.Group();dyn.building.add(dyn.roof);
  dyn.scaffold=new THREE.Group();scene.add(dyn.scaffold);dyn.scaffoldSig="";
  dyn.highlights=[0,1,2].map(i=>{const g=new THREE.PlaneGeometry(1,1);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:["#ffc531","#ff8a3d","#37c978"][i],transparent:true,opacity:.1,depthWrite:false}));m.visible=false;scene.add(m);return m;});
  dyn.gourmet=new THREE.Group();scene.add(dyn.gourmet);dyn.gourmetSig="";
  dyn.trucks=new Map();
  workersInit();
  rainInit();
  confettiInit();
}
function ribbon(points,w,material){
  const pos=[],idx=[];
  for(let i=0;i<points.length;i++){
    const p=points[i],q=points[Math.min(points.length-1,i+1)],o=points[Math.max(0,i-1)];
    const dx=q.x-o.x,dz=q.z-o.z,L=Math.hypot(dx,dz)||1,nx=-dz/L*w/2,nz=dx/L*w/2;
    pos.push(p.x+nx,p.y,p.z+nz,p.x-nx,p.y,p.z-nz);
    if(i<points.length-1){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const m=M(g,material,false,true);return m;
}
function outline(x0,x1,z0,z1,col,w){
  const m=mat(col,{r:.6});
  B(scene,x0,x1,.005,.022,z0,z0+w,m,{cast:false});B(scene,x0,x1,.005,.022,z1-w,z1,m,{cast:false});
  B(scene,x0,x0+w,.005,.022,z0,z1,m,{cast:false});B(scene,x1-w,x1,.005,.022,z0,z1,m,{cast:false});
}
function dashedOutline(parent,x0,x1,z0,z1,col){
  const m=mat(col,{r:.6}),seg=[];
  const run=(ax,az,bx,bz)=>{const L=Math.hypot(bx-ax,bz-az),n=Math.floor(L/.32);
    for(let i=0;i<n;i+=2){const t0=i/n,t1=(i+1)/n;
      seg.push(rodGeo([lerp(ax,bx,t0),.02,lerp(az,bz,t0)],[lerp(ax,bx,t1),.02,lerp(az,bz,t1)],.025,4));}};
  run(x0,z0,x1,z0);run(x1,z0,x1,z1);run(x1,z1,x0,z1);run(x0,z1,x0,z0);
  parent.add(M(mergeGeometries(seg),m,false,false));
}
function bench(p,x,z,w){
  const wood=mat("#a7794b",{r:.8}),steel=mat("#4b5360",{r:.5,m:.4});
  B(p,x,x+w,.3,.36,z-.12,z+.12,wood,{r:.02});
  [x+.08,x+w-.12].forEach(xx=>B(p,xx,xx+.05,0,.3,z-.1,z+.1,steel));
}
function waterCooler(p,x,z){
  B(p,x-.14,x+.14,0,.42,z-.14,z+.14,mat("#e9edf1",{r:.4}),{r:.03});
  p.add(cylY(.1,.1,.26,12,mat("#3e8fd6",{r:.15,op:.85}),x,.42,z));
}
function backdrop(){
  /* morros ao longe */
  const hillM=mat("#7fa673",{flat:true,r:1});
  [[-30,-34,18,6],[-4,-40,24,8],[22,-36,20,6.5],[46,-38,22,7]].forEach(([x,z,r,h],i)=>{
    const g=new THREE.SphereGeometry(r,10,6,0,TAU,0,Math.PI/2);g.scale(1,h/r,.6);jitter(g,i*9,.6);
    const m=M(g,hillM,false,false);m.position.set(x,-.1,z);scene.add(m);});
  /* vizinhança: rua de trás e casas baixas (janelas acendem à noite) */
  dyn.cityMat=new THREE.MeshStandardMaterial({color:"#ffffff",map:TEX.cityDay,roughness:.85,emissive:"#ffffff",emissiveMap:TEX.cityNight,emissiveIntensity:0});
  plane(-60,80,-1.4,.1,dyn.asphaltMat,.005,3);
  B(scene,-60,80,0,.06,.1,.5,mat("#ffffff",{map:TEX.walk,r:.9}),{cast:false});
  B(scene,-60,80,0,.06,-1.8,-1.4,mat("#ffffff",{map:TEX.walk,r:.9}),{cast:false});
  const walls=["#efe4cf","#e7d3b3","#dfe6ea","#f3dccb","#e9e2d6","#d9e3d0"],roofs=["#b5543a","#9a4a36","#5d6b7a","#c06a45","#7a4d3a"];
  for(let i=0;i<22;i++){
    const x=-10+i*1.75+hash(i)*.3;
    house(x,1.55+hash(i*3)*.4,1.3+hash(i*5)*.3,1.2,.95+hash(i*7)*.9,walls[i%walls.length],roofs[Math.floor(hash(i*9)*roofs.length)],i);
    house(x+.6,-3.0-hash(i*4)*.5,1.35,1.2,1.0+hash(i*8)*1.2,walls[(i+3)%walls.length],roofs[Math.floor(hash(i*2)*roofs.length)],i+40);
  }
  /* árvores atrás do lote e nas laterais */
  const treeM=mat("#ffffff",{vc:true,flat:true,r:.9});
  const spots=[];
  for(let i=0;i<16;i++)spots.push([-4+i*1.45+(hash(i)-.5)*.5,3.25+hash(i*3)*.35,i%5===2]);
  [[-1.6,6.0],[-2.4,8.2],[-1.2,9.3],[17.4,5.2],[16.6,7.4],[18.2,9.1],[-3.4,13.9],[3.2,14.2],[9.6,14.0],[16.8,14.1],[21.5,13.9],[-7.5,14.3]].forEach(([x,z],i)=>spots.push([x,z,i%4===1]));
  spots.forEach(([x,z,con],i)=>{const t=M(treeGeo(i*19+3,con),treeM,true,true);const s=.9+hash(i*7)*.45;t.scale.set(s,s,s);t.position.set(x,0,z);t.rotation.y=hash(i)*TAU;scene.add(t);});
  /* arbustos na calçada da frente */
  for(let i=0;i<10;i++){const g=new THREE.IcosahedronGeometry(.28,1);jitter(g,i*5,.05);g.scale(1.2,.7,1);paint(g,"#5f9a4c",.3);
    const m=M(g,treeM);m.position.set(-6+i*3.1+hash(i)*.8,.2,12.95);scene.add(m);}
}
function house(x,z,w,d,h,wall,roof,seed){
  const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
  const wm=mat(wall,{r:.9}),rm=mat(roof,{r:.75,flat:true});
  B(g,-w/2,w/2,0,h,-d/2,d/2,wm);
  const sh=new THREE.Shape();sh.moveTo(-w/2-.12,0);sh.lineTo(w/2+.12,0);sh.lineTo(0,.5);sh.lineTo(-w/2-.12,0);
  const rg=new THREE.ExtrudeGeometry(sh,{depth:d+.24,bevelEnabled:false});rg.translate(0,h,-d/2-.12);
  g.add(M(rg,rm));
  const win=dyn.cityMat;
  const floors=Math.max(1,Math.round(h/.9));
  for(let f=0;f<floors;f++)for(let k=0;k<2;k++){
    const wx=(k?.25:-.25)*w,wy=.3+f*.85;
    if(f===0&&k===0&&hash(seed)<.6){B(g,wx-.12,wx+.12,0,.55,d/2,d/2+.02,mat("#6b4a33",{r:.7}),{cast:false});continue;}
    const wg=new THREE.BoxGeometry(.3,.32,.02);const wmsh=M(wg,win,false,false);wmsh.position.set(wx,wy+.16,d/2+.01);g.add(wmsh);
  }
}
function fence(){
  
  const post=mat("#7f8a96",{r:.45,m:.5}),mesh=mat("#ffffff",{map:TEX.fence,op:.9,at:.2,ds:true,r:.6});
  const runs=[[-6,10.0],[12.0,12.6],[14.3,26]];
  runs.forEach(([a,b])=>{
    const g=new THREE.PlaneGeometry(b-a,1.0);scaleUV(g,(b-a)/.25,1/.25);
    const m=M(g,mesh,false,false);m.position.set((a+b)/2,.55,10.5);scene.add(m);
    const ps=[];for(let x=a;x<=b+.01;x+=1.2)ps.push(rodGeo([x,0,10.5],[x,1.12,10.5],.03,6));
    ps.push(rodGeo([a,1.06,10.5],[b,1.06,10.5],.022,5));ps.push(rodGeo([a,.08,10.5],[b,.08,10.5],.018,5));
    scene.add(M(mergeGeometries(ps),post));
  });
  /* placa da obra */
  const sg=new THREE.BoxGeometry(2.8,.9,.05);
  const sm=[mat("#e8e4da"),mat("#e8e4da"),mat("#e8e4da"),mat("#e8e4da"),mat("#ffffff",{map:TEX.sign,r:.6}),mat("#d8d3c8")];
  const sign=new THREE.Mesh(sg,sm);sign.castShadow=true;sign.position.set(3.0,.95,10.45);scene.add(sign);
  [1.75,4.25].forEach(x=>scene.add(cylY(.035,.035,1.4,6,post,x,0,10.42)));
  /* portões: pilares listrados */
  const stripe=canvasTex(32,128,(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?"#e8422f":"#f4f4f2";g.fillRect(0,i*16,w,16);}});
  const sm2=mat("#ffffff",{map:stripe,r:.5});
  [10.0,12.0,12.6,14.3].forEach(x=>{const m=M(new THREE.BoxGeometry(.18,1.3,.18),sm2);m.position.set(x,.65,10.5);scene.add(m);
    scene.add(cylY(.06,.06,.04,8,mat("#ffc531",{e:"#ffb300",ei:.4}),x,1.3,10.5));});
}
function lamps(){
  const pole=mat("#56606c",{r:.4,m:.6});
  [[0.2,10.3],[7.9,10.3],[15.0,10.3]].forEach(([x,z])=>{
    const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
    g.add(cylY(.06,.09,3.0,8,pole,0,0,0));
    g.add(M(rodGeo([0,2.95,0],[.62,3.08,0],.035,6),pole));
    const head=B(g,.45,.85,2.95,3.06,-.12,.12,mat("#39414c",{r:.4,m:.5}),{r:.03});
    const bulb=B(g,.5,.8,2.93,2.95,-.08,.08,new THREE.MeshStandardMaterial({color:"#fff7e0",emissive:"#ffd58a",emissiveIntensity:0}),{cast:false});
    const L=new THREE.PointLight("#ffcf84",0,7,1.6);L.position.set(x+.65,2.7,z);scene.add(L);
    lampLights.push({L,bulb});
  });
}
function props(){
  const P=PROPS;
  /* banheiro químico */
  const w=P[0],wc=new THREE.Group();wc.position.set((w.x0+w.x1)/2,0,(w.z0+w.z1)/2);scene.add(wc);
  B(wc,-.27,.27,0,1.18,-.27,.27,mat("#2f7fc4",{r:.45}),{r:.04});
  B(wc,-.3,.3,1.16,1.28,-.3,.3,mat("#eef1f4",{r:.5}),{r:.05});
  B(wc,-.2,.2,.1,1.05,.27,.29,mat("#2668a3",{r:.5}),{r:.02});
  B(wc,.1,.16,.55,.62,.29,.31,mat("#e9edf1"));
  /* gerador */
  const gn=P[1],gg=new THREE.Group();gg.position.set((gn.x0+gn.x1)/2,0,(gn.z0+gn.z1)/2);scene.add(gg);
  B(gg,-.35,.35,.08,.56,-.25,.25,mat("#f4b223",{r:.45}),{r:.04});
  B(gg,-.3,.3,.56,.62,-.2,.2,mat("#3b424d",{r:.5}),{r:.02});
  for(let i=0;i<4;i++)B(gg,-.25+i*.15,-.18+i*.15,.18,.45,.25,.26,mat("#2b3038"));
  B(gg,-.38,.38,0,.08,-.28,.28,mat("#2b3038",{r:.6}));
  /* tábuas */
  const t=P[2];
  for(let i=0;i<4;i++)B(scene,t.x0,t.x1-i*.05,i*.06,i*.06+.055,t.z0+.02+i*.02,t.z1-.02,mat(i%2?"#d6a86a":"#c8995b",{r:.85}),{r:.01});
  /* monte de areia */
  const sand=new THREE.ConeGeometry(.75,.7,12,3);jitter(sand,7,.06);sand.scale(1,1,.8);
  const sm=M(sand,mat("#e2c08a",{flat:true,r:1}));sm.position.set(2.6,.35,9.75);scene.add(sm);
  /* carrinho de mão */
  const cart=new THREE.Group();cart.position.set(3.55,0,9.85);cart.rotation.y=-.35;scene.add(cart);
  const tray=new THREE.CylinderGeometry(.32,.18,.2,10,1,true);tray.scale(1.3,1,.85);
  const tm=M(tray,mat("#e8452f",{r:.4,m:.2,ds:true}));tm.position.set(0,.38,0);cart.add(tm);
  const wh=M(new THREE.TorusGeometry(.1,.035,6,12),mat("#24282e",{r:.8}));wh.position.set(.42,.13,0);cart.add(wh);
  cart.add(M(rodGeo([.42,.13,-.1],[-.55,.38,-.2],.02),mat("#5d6670",{m:.5,r:.4})));
  cart.add(M(rodGeo([.42,.13,.1],[-.55,.38,.2],.02),mat("#5d6670",{m:.5,r:.4})));
  /* cones nos portões */
  const coneM=mat("#f26b1d",{r:.45}),white=mat("#f6f6f4",{r:.4}),base=mat("#2b3038");
  [9.75,12.25,12.35,14.55].forEach(x=>{
    const c=M(new THREE.ConeGeometry(.12,.48,12),coneM);c.position.set(x,.3,10.75);scene.add(c);
    const s=M(new THREE.CylinderGeometry(.062,.085,.08,12),white);s.position.set(x,.3,10.75);scene.add(s);
    B(scene,x-.15,x+.15,.06,.1,10.6,10.9,base);
  });
}

/* ---------- depósito ---------- */
function depot(){
  const D=DEPOT,s=D.silo;
  const silo=new THREE.Group();silo.position.set(s.x,0,s.z);scene.add(silo);
  const steel=mat("#dfe3e7",{r:.35,m:.55}),legM=mat("#6b7480",{r:.5,m:.5});
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b])=>silo.add(M(rodGeo([a*.42,0,b*.42],[a*.3,1.05,b*.3],.04,6),legM)));
  silo.add(M(rodGeo([-.42,.45,-.42],[.42,.45,.42],.02),legM));silo.add(M(rodGeo([.42,.45,-.42],[-.42,.45,.42],.02),legM));
  const cone=M(new THREE.ConeGeometry(s.r,.55,24),steel);cone.rotation.x=Math.PI;cone.position.y=.95+.275-.02;silo.add(cone);
  silo.add(cylY(s.r,s.r,s.h-1.2,28,steel,0,1.2,0));
  const cap=M(new THREE.SphereGeometry(s.r,24,8,0,TAU,0,Math.PI/2),steel);cap.scale.y=.35;cap.position.y=s.h;silo.add(cap);
  silo.add(cylY(s.r+.012,s.r+.012,.14,28,mat("#f26b1d",{r:.45}),0,s.h-.6,0));
  /* escada e guarda-corpo */
  const lad=[];for(let y=1.25;y<s.h;y+=.2)lad.push(rodGeo([-.12,y,s.r+.06],[.12,y,s.r+.06],.012,4));
  lad.push(rodGeo([-.12,1.2,s.r+.06],[-.12,s.h+.15,s.r+.06],.016,4),rodGeo([.12,1.2,s.r+.06],[.12,s.h+.15,s.r+.06],.016,4));
  silo.add(M(mergeGeometries(lad),legM));
  /* visor de nível */
  B(silo,-.09,.09,1.3,s.h-.3,s.r-.02,s.r+.03,mat("#25303d",{r:.3}));
  dyn.siloLevel=B(silo,-.06,.06,1.3,1.31,s.r+.02,s.r+.05,new THREE.MeshStandardMaterial({color:"#9fb0c0",emissive:"#4a6a8a",emissiveIntensity:.25}),{cast:false});
  dyn.siloRange=[1.33,s.h-.33];
  /* cavaletes do ferro */
  const r=D.rack,stand=mat("#5d6673",{r:.5,m:.5});
  [r.x0+.12,(r.x0+r.x1)/2,r.x1-.15].forEach(x=>{B(scene,x-.05,x+.05,0,.52,r.z0,r.z1,stand);B(scene,x-.08,x+.08,.5,.56,r.z0-.05,r.z1+.05,stand);});
  const bar=new THREE.CylinderGeometry(.028,.028,r.x1-r.x0+.3,6);bar.rotateZ(Math.PI/2);
  dyn.rebar=new THREE.InstancedMesh(bar,mat("#9a5636",{r:.55,m:.35}),6*9);dyn.rebar.castShadow=true;dyn.rebar.receiveShadow=true;
  const mtx=new THREE.Matrix4();let k=0;
  for(let l=0;l<6;l++)for(let b=0;b<9;b++){mtx.makeTranslation((r.x0+r.x1)/2,.6+l*.065,r.z0+.08+b*((r.z1-r.z0-.16)/8)+(l%2)*.03);dyn.rebar.setMatrixAt(k++,mtx);}
  scene.add(dyn.rebar);
  /* paletes de blocos */
  const p=D.pallets;dyn.pallets=[];
  const palM=mat("#9a7a52",{r:.85}),brickM=mat("#ffffff",{map:TEX.brick,r:.85}),wrapM=mat("#ffffff",{map:TEX.wrap,op:.6,r:.2,depthWrite:false});
  for(let rr=0;rr<p.rows;rr++)for(let c=0;c<p.cols;c++){
    const x=p.x0+c*1.2,z=p.z0+rr*.95;
    pallet(scene,x,x+1.0,z,z+.8,palM);
    const stack=new THREE.Group();scene.add(stack);
    B(stack,x+.06,x+.94,.14,.84,z+.05,z+.75,brickM,{uv:[.68,.34]});
    B(stack,x+.04,x+.96,.14,.86,z+.03,z+.77,wrapM,{cast:false});
    stack.userData={r:rr,c};dyn.pallets.push(stack);
  }
  /* pilha de içamento perto do guindaste */
  dyn.staging=new THREE.Group();scene.add(dyn.staging);
  const st=STAGING;
  dyn.stagingFerro=new THREE.Group();dyn.staging.add(dyn.stagingFerro);
  for(let i=0;i<2;i++)bundle(dyn.stagingFerro,st.x,.16+i*.0,st.z-.2+i*.42,1.3,10);
  dyn.stagingBlocos=new THREE.Group();dyn.staging.add(dyn.stagingBlocos);
  pallet(dyn.stagingBlocos,st.x-.5,st.x+.4,st.z-.4,st.z+.35,palM);
  B(dyn.stagingBlocos,st.x-.45,st.x+.35,.14,.6,st.z-.35,st.z+.3,brickM,{uv:[.68,.34]});
}
function pallet(p,x0,x1,z0,z1,m){
  B(p,x0,x1,.1,.14,z0,z1,m);
  [z0+.04,(z0+z1)/2,z1-.04].forEach(z=>B(p,x0,x1,0,.1,z-.05,z+.05,m));
}
/* feixe de vergalhões amarrado */
function bundle(p,cx,cy,cz,len,n){
  const gs=[];
  for(let i=0;i<n;i++){const a=(i%5)/5*TAU+(i>4?.6:0),rr=i<1?0:(i>4?.06:.035);
    gs.push(rodGeo([cx-len/2,cy+.06+Math.sin(a)*rr,cz+Math.cos(a)*rr],[cx+len/2,cy+.06+Math.sin(a)*rr,cz+Math.cos(a)*rr],.016,5));}
  const m=M(mergeGeometries(gs),mat("#9a5636",{r:.55,m:.35}));p.add(m);
  [-.3,.3].forEach(o=>{const t=M(new THREE.TorusGeometry(.085,.012,4,10),mat("#f26b1d",{r:.6}));t.rotation.y=Math.PI/2;t.position.set(cx+o*len,cy+.06,cz);p.add(t);});
  return m;
}

/* ---------- guindaste de torre treliçado ---------- */
function crane(){
  const C=CRANE;
  dyn.crane=new THREE.Group();dyn.crane.position.set(C.x,0,C.z);scene.add(dyn.crane);
  dyn.craneYel=mat("#f2ae1c",{r:.45,m:.25});
  /* base com lastro */
  B(dyn.crane,-.7,.7,0,.28,-.7,.7,mat("#9aa1a9",{r:.9}));
  [[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45]].forEach(([a,b])=>B(dyn.crane,a-.18,a+.18,.28,.5,b-.18,b+.18,mat("#7d858e",{r:.9})));
  dyn.mast=new THREE.Mesh(new THREE.BufferGeometry(),dyn.craneYel);dyn.mast.castShadow=true;dyn.mast.receiveShadow=true;dyn.crane.add(dyn.mast);
  dyn.mastH=-1;
  /* parte giratória */
  dyn.slew=new THREE.Group();dyn.crane.add(dyn.slew);
  const Y=dyn.craneYel,dark=mat("#3f4752",{r:.5,m:.4});
  dyn.slew.add(cylY(.36,.36,.16,16,dark,0,0,0));
  /* cabine do operador */
  const cab=new THREE.Group();cab.position.set(.05,.16,.42);dyn.slew.add(cab);
  B(cab,-.28,.28,0,.5,-.2,.2,mat("#f4f5f6",{r:.4}),{r:.05});
  B(cab,.2,.29,.18,.46,-.16,.16,mat("#23364a",{r:.08,m:.6}));
  B(cab,-.2,.2,.18,.46,.19,.21,mat("#23364a",{r:.08,m:.6}));
  /* torre do topo (pico) */
  const peak=[];const h=1.15;
  [[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]].forEach(([a,b])=>peak.push([[a,.16,b],[0,.16+h,0]]));
  peak.push([[-.2,.6,-.2],[.2,.6,.2]],[[.2,.6,-.2],[-.2,.6,.2]]);
  dyn.slew.add(M(rods(peak,.035,6),Y));
  /* lança (treliça triangular) */
  const L=C.jib,y0=.42,y1=.8,jw=.2,jl=[];
  jl.push([[0,y0,-jw],[L,y0,-jw*.6]],[[0,y0,jw],[L,y0,jw*.6]],[[0,y1,0],[L-.3,y0+.12,0]]);
  for(let s=0;s<L-.35;s+=.45){
    const t=s/L,t2=(s+.45)/L,yt=lerp(y1,y0+.12,t),yt2=lerp(y1,y0+.12,Math.min(1,t2));
    const w1=lerp(jw,jw*.6,t),w2=lerp(jw,jw*.6,Math.min(1,t2));
    jl.push([[s,y0,-w1],[s+.225,yt,0]],[[s,y0,w1],[s+.225,yt,0]],[[s+.45,y0,-w2],[s+.225,yt,0]],[[s+.45,y0,w2],[s+.225,yt,0]]);
    jl.push([[s,y0,-w1],[s,y0,w1]]);
    void yt2;
  }
  dyn.slew.add(M(rods(jl,.03,5),Y));
  /* contra-lança com passarela e contrapesos */
  const cj=C.cjib,cl=[];
  cl.push([[0,y0,-.2],[-cj,y0,-.2]],[[0,y0,.2],[-cj,y0,.2]]);
  for(let s=0;s<cj;s+=.35)cl.push([[-s,y0,-.2],[-s-.35,y0,.2]],[[-s,y0,-.2],[-s,y0,.2]]);
  dyn.slew.add(M(rods(cl,.025,5),Y));
  B(dyn.slew,-cj,-.1,y0-.03,y0+.0,-.22,.22,mat("#5a6370",{r:.7,m:.3}));
  for(let i=0;i<3;i++)B(dyn.slew,-cj+.05+i*.22,-cj+.25+i*.22,y0-.45,y0+.2,-.24,.24,mat("#b7bcc2",{r:.95}),{r:.02});
  /* tirantes do pico até as pontas */
  dyn.slew.add(M(rods([[[0,.16+h,0],[L*.72,y1-.06,0]],[[0,.16+h,0],[-cj+.1,y0+.05,-.18]],[[0,.16+h,0],[-cj+.1,y0+.05,.18]]],.014,4),dark));
  /* luz de aviso no topo */
  dyn.craneLight=M(new THREE.SphereGeometry(.06,10,8),new THREE.MeshStandardMaterial({color:"#ff4a3a",emissive:"#ff2a1a",emissiveIntensity:1}),false,false);
  dyn.craneLight.position.set(0,.16+h+.06,0);dyn.slew.add(dyn.craneLight);
  /* carrinho, cabos, moitão e carga */
  dyn.trolley=new THREE.Group();dyn.slew.add(dyn.trolley);
  B(dyn.trolley,-.18,.18,y0-.12,y0,-.17,.17,dark,{r:.02});
  dyn.cable=M(new THREE.CylinderGeometry(.012,.012,1,4),mat("#22272e",{r:.6}),false,false);
  dyn.cable2=dyn.cable.clone();dyn.trolley.add(dyn.cable);dyn.trolley.add(dyn.cable2);
  dyn.hook=new THREE.Group();dyn.trolley.add(dyn.hook);
  B(dyn.hook,-.1,.1,-.02,.16,-.08,.08,mat("#f2ae1c",{r:.45}),{r:.02});
  B(dyn.hook,-.1,.1,.02,.08,-.081,.081,mat("#2a2f36"));
  const hk=M(new THREE.TorusGeometry(.05,.014,6,10,Math.PI*1.4),mat("#2a2f36",{m:.6,r:.35}));hk.position.y=-.08;hk.rotation.z=Math.PI*.8;dyn.hook.add(hk);
  dyn.load=new THREE.Group();dyn.hook.add(dyn.load);
  dyn.loadFerro=new THREE.Group();dyn.load.add(dyn.loadFerro);
  bundle(dyn.loadFerro,0,-.75,0,1.4,10);
  dyn.loadFerro.add(M(rods([[[0,-.1,0],[-.5,-.65,0]],[[0,-.1,0],[.5,-.65,0]]],.008,3),mat("#22272e")));
  dyn.loadBlocos=new THREE.Group();dyn.load.add(dyn.loadBlocos);
  pallet(dyn.loadBlocos,-.42,.42,-.35,.35,mat("#9a7a52",{r:.85}));
  dyn.loadBlocos.children.forEach(c=>c.position.y-=.72);
  B(dyn.loadBlocos,-.38,.38,-.58,-.26,-.3,.3,mat("#ffffff",{map:TEX.brick,r:.85}),{uv:[.68,.34]});
  dyn.loadBlocos.add(M(rods([[[0,-.1,0],[-.36,-.26,-.28]],[[0,-.1,0],[.36,-.26,.28]],[[0,-.1,0],[-.36,-.26,.28]],[[0,-.1,0],[.36,-.26,-.28]]],.007,3),mat("#22272e")));
  dyn.slewY0=y0;
}
function rebuildMast(H){
  if(Math.abs(H-dyn.mastH)<.01)return;dyn.mastH=H;
  const m=.3,list=[],sec=.6,y0=.5;
  const corners=[[-m,-m],[m,-m],[m,m],[-m,m]];
  corners.forEach(([a,b])=>list.push([[a,y0,b],[a,H,b],.045]));
  for(let y=y0;y<H-.01;y+=sec){
    const y1=Math.min(H,y+sec);
    for(let f=0;f<4;f++){const [a,b]=corners[f],[c,d]=corners[(f+1)%4];
      list.push([[a,y,b],[c,y,d],.026]);
      list.push([[a,y,b],[c,y1,d],.022]);}
  }
  dyn.mast.geometry.dispose();dyn.mast.geometry=rods(list,.02,5);
  dyn.slew.position.y=H;
}

/* ---------- prédio ---------- */
const COL={conc:"#c3c7cb",brick:"#c9653b",wood:"#c8995b",rebar:"#8c4a2e",plaster:"#f0e5d2",plaster2:"#e4d4b9"};
function floorSig(i,td){
  const f=floorState(i);const q=v=>Math.round(v*25)/25;
  return q(f.struct)+"|"+q(f.mason)+"|"+(f.insp>=1?1:0)+"|"+(td.night>.3?1:0);
}
function clearGroup(g){
  for(let i=g.children.length-1;i>=0;i--){const c=g.children[i];g.remove(c);
    c.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
}
function buildFloor(i,td){
  const g=dyn.floorGroups[i];clearGroup(g);
  const f=floorState(i);if(f.struct<=0)return;
  const {x0,x1,z0,z1}=BLD,y0=i*FH,ySlab=(i+1)*FH-.3,hW=FH-.3;
  const xs=bayXs(),delivered=f.insp>=1,lit=delivered&&td.night>.3;
  const concM=mat(COL.conc,{r:.88}),plaster2=mat(COL.plaster2,{r:.85}),rebarM=mat(COL.rebar,{r:.6,m:.3});
  const brickM=mat("#ffffff",{map:TEX.brick,r:.9}),plasterM=mat("#ffffff",{map:TEX.plaster,r:.88});
  /* pilares (concreto até onde já foi concretado, gaiola de ferro acima) */
  const column=(x,z)=>{
    const cs=.34,conc=hW*clamp01((f.struct-.12)/.6),bar=hW*clamp01(f.struct/.5);
    if(conc>.02)B(g,x-cs/2,x+cs/2,y0,y0+conc,z-cs/2,z+cs/2,delivered?plaster2:concM);
    if(bar>conc+.02){const rl=[];
      [[-.1,-.1],[.1,-.1],[.1,.1],[-.1,.1]].forEach(([a,b])=>rl.push([[x+a,y0+conc,z+b],[x+a,y0+bar,z+b]]));
      for(let yy=y0+conc+.18;yy<y0+bar;yy+=.22){rl.push([[x-.11,yy,z-.11],[x+.11,yy,z-.11]],[[x+.11,yy,z-.11],[x+.11,yy,z+.11]],[[x+.11,yy,z+.11],[x-.11,yy,z+.11]],[[x-.11,yy,z+.11],[x-.11,yy,z-.11]]);}
      g.add(M(rods(rl,.014,4),rebarM));}
  };
  xs.forEach(x=>{column(x,z1-.17);column(x,z0+.17);});
  column(x1,(z0+z1)/2);column(x0,(z0+z1)/2);
  /* escoras de madeira enquanto a laje está em fôrma */
  const slabT=f.struct>.62?clamp01((f.struct-.62)/.38):0;
  if(f.struct>.5&&slabT<.9){const pl=[];
    for(let xx=x0+.5;xx<x1;xx+=.8)for(let zz=z0+.6;zz<z1;zz+=.9)pl.push([[xx,y0,zz],[xx,ySlab,zz]]);
    g.add(M(rods(pl,.03,4),mat(COL.wood,{r:.85})));}
  /* laje */
  if(slabT>0){
    const col=new THREE.Color(COL.wood).lerp(new THREE.Color(COL.conc),clamp01((slabT-.55)/.45));
    const xb=lerp(x0-.12,x1+.12,clamp01(slabT*1.8));
    B(g,x0-.12,xb,ySlab,ySlab+.3,z0-.05,z1+.12,delivered?mat("#f1f2ec",{r:.8}):mat("#"+col.getHexString(),{r:.85}));
    if(slabT<.55){/* tábuas da fôrma */const pl=[];for(let xx=x0;xx<xb;xx+=.3)pl.push(rodGeo([xx,ySlab+.305,z0],[xx,ySlab+.305,z1+.1],.008,3));if(pl.length)g.add(M(mergeGeometries(pl),mat("#a87d4a"),false,true));}
    else if(slabT<.9&&!delivered){/* malha de ferro sobre a laje */
      const pl=[];for(let xx=x0;xx<xb;xx+=.35)pl.push(rodGeo([xx,ySlab+.31,z0],[xx,ySlab+.31,z1],.012,3));
      for(let zz=z0;zz<z1;zz+=.35)pl.push(rodGeo([x0,ySlab+.31,zz],[xb,ySlab+.31,zz],.012,3));
      g.add(M(mergeGeometries(pl),rebarM,false,true));}
  }
  /* parede de trás (interior escuro) */
  if(f.mason>0){const back=clamp01(f.mason*1.2)*hW;
    B(g,x0,x1,y0,y0+back,z0+.12,z0+.26,delivered?plasterM:brickM,{uv:[.68,.34]});}
  /* alvenaria: 3 vãos da frente + lateral direita, enchendo em sequência */
  const bays=[[xs[0],xs[1]],[xs[1],xs[2]],[xs[2],xs[3]],"R"];
  const total=f.mason*bays.length;
  bays.forEach((b,bi)=>{
    const fill=clamp01(total-bi);if(fill<=0)return;
    const h=hW*fill;
    if(b==="R"){
      const za=z0+.2,zb=z1-.2;
      B(g,x1-.07,x1+.07,y0,y0+h,za,zb,delivered?plasterM:brickM,{uv:[.68,.34],uvAxis:"z"});
      if(fill>=1)windowSide(g,x1+.075,za+.55,zb-.55,y0+.75,y0+hW-.45,delivered,lit);
      return;
    }
    const xa=b[0]+.17,xb=b[1]-.17,z=z1-.07;
    B(g,xa,xb,y0,y0+h,z-.07,z+.07,delivered?plasterM:brickM,{uv:[.68,.34]});
    if(fill<1)return;
    const w=xb-xa,zf=z1+.005;
    if(delivered&&i===0&&bi===1){
      /* entrada: porta de vidro com toldo */
      glassPane(g,xa+w*.22,xb-w*.22,y0+.2,y0+1.75,zf,lit,true);
      B(g,xa+w*.08,xb-w*.08,y0+1.85,y0+1.95,z1,z1+.62,mat("#2f6fb0",{r:.5}),{r:.02});
      B(g,xa+w*.16,xb-w*.16,y0+.02,y0+.12,z1,z1+.45,mat("#d9d4c8",{r:.8}));
    }else windowFront(g,xa+w*.18,xb-w*.18,y0+.7,y0+hW-.4,zf,delivered,lit);
    if(delivered&&i>0&&bi===1){
      /* sacada com guarda-corpo de vidro */
      B(g,xa-.12,xb+.12,y0+.02,y0+.15,z1,z1+.62,mat("#f4f4f0",{r:.7}),{r:.02});
      B(g,xa-.12,xb+.12,y0+.15,y0+.85,z1+.6,z1+.62,mat("#bfe2f5",{op:.35,r:.05,m:.1}),{cast:false});
      [xa-.11,xb+.11].forEach(x=>B(g,x-.01,x+.01,y0+.15,y0+.85,z1,z1+.62,mat("#bfe2f5",{op:.35,r:.05}),{cast:false}));
      B(g,xa-.12,xb+.12,y0+.84,y0+.88,z1,z1+.63,mat("#e7eaee",{r:.3,m:.6}));
    }
  });
}
const frameM=()=>mat("#f8f9fa",{r:.45});
function glassPane(g,xa,xb,ya,yb,z,lit,door){
  const glass=lit?mat("#ffd98a",{e:"#ffb84d",ei:.9,r:.4}):mat(door?"#2d4a66":"#7fb2d6",{r:.08,m:.55});
  B(g,xa,xb,ya,yb,z-.02,z,glass,{cast:false});
  const F=frameM(),t=.04;
  B(g,xa-t,xb+t,ya-t,ya,z-.02,z+.025,F);B(g,xa-t,xb+t,yb,yb+t,z-.02,z+.025,F);
  B(g,xa-t,xa,ya,yb,z-.02,z+.025,F);B(g,xb,xb+t,ya,yb,z-.02,z+.025,F);
  B(g,(xa+xb)/2-.015,(xa+xb)/2+.015,ya,yb,z-.01,z+.02,F);
}
function windowFront(g,xa,xb,ya,yb,z,delivered,lit){
  if(!delivered){B(g,xa,xb,ya,yb,z-.03,z,mat("#2c323c",{r:.9}),{cast:false});return;}
  glassPane(g,xa,xb,ya,yb,z,lit);
  B(g,xa,xb,lerp(ya,yb,.62)-.015,lerp(ya,yb,.62)+.015,z-.01,z+.02,frameM());
  B(g,xa-.07,xb+.07,ya-.08,ya-.02,z-.02,z+.08,mat("#f4f4f2",{r:.6}));
}
function windowSide(g,x,za,zb,ya,yb,delivered,lit){
  if(!delivered){B(g,x-.02,x+.005,ya,yb,za,zb,mat("#2c323c",{r:.9}),{cast:false});return;}
  const glass=lit?mat("#ffd98a",{e:"#ffb84d",ei:.9,r:.4}):mat("#7fb2d6",{r:.08,m:.55});
  B(g,x-.02,x,ya,yb,za,zb,glass,{cast:false});
  const F=frameM(),t=.04;
  B(g,x-.02,x+.025,ya-t,ya,za-t,zb+t,F);B(g,x-.02,x+.025,yb,yb+t,za-t,zb+t,F);
  B(g,x-.02,x+.025,ya,yb,za-t,za,F);B(g,x-.02,x+.025,ya,yb,zb,zb+t,F);
  B(g,x-.01,x+.02,ya,yb,(za+zb)/2-.015,(za+zb)/2+.015,F);
}
function buildRoof(){
  clearGroup(dyn.roof);
  if(!S.floors.every(f=>f.insp>=1))return;
  const {x0,x1,z0,z1}=BLD,y=FLOORS*FH,w=mat("#ecede6",{r:.8});
  B(dyn.roof,x0-.12,x1+.12,y,y+.42,z1-.02,z1+.12,w);B(dyn.roof,x0-.12,x1+.12,y,y+.42,z0-.05,z0+.08,w);
  B(dyn.roof,x0-.12,x0+.02,y,y+.42,z0,z1,w);B(dyn.roof,x1-.02,x1+.12,y,y+.42,z0,z1,w);
  B(dyn.roof,x0+.6,x0+1.9,y,y+1.15,z0+.4,z0+1.5,mat("#d8dde2",{r:.8}));
  dyn.roof.add(cylY(.42,.42,.55,20,mat("#2f7fc4",{r:.35,m:.1}),x0+1.25,y+1.15,z0+.95));
  dyn.roof.add(cylY(.44,.44,.06,20,mat("#2668a3"),x0+1.25,y+1.7,z0+.95));
  for(let i=0;i<3;i++)B(dyn.roof,x0+2.5+i*.9,x0+3.2+i*.9,y,y+.35,z0+.6,z0+1.1,mat("#c5cbd1",{r:.5,m:.4}),{r:.03});
}
function buildScaffold(){
  clearGroup(dyn.scaffold);
  if(S.floors.every(f=>f.insp>=1)||!S.started)return;
  const {x0,x1,z1}=BLD,top=Math.max(1,builtFloors()),zf=z1+.62,zb=z1+.18,H=top*FH+.9;
  const tube=[],step=1.3;
  for(let x=x0-.25;x<=x1+.31;x+=step)[zb,zf].forEach(z=>tube.push([[x,0,z],[x,H,z]]));
  for(let i=0;i<=top;i++){
    const y=i*FH+1.0;tube.push([[x0-.25,y,zf],[x1+.3,y,zf]],[[x0-.25,y-.45,zf],[x1+.3,y-.45,zf]]);
    if(i<top)for(let x=x0-.25;x<x1+.3-step+.01;x+=step)tube.push([[x,i*FH+.05,zf],[x+step,i*FH+FH,zf]]);
  }
  dyn.scaffold.add(M(rods(tube,.026,5),mat("#a3adb8",{r:.4,m:.6})));
  const plank=mat("#c8995b",{r:.85});
  for(let i=1;i<=top;i++)B(dyn.scaffold,x0-.3,x1+.35,i*FH+.02,i*FH+.08,zb-.02,zf+.02,plank);
  const ft=builtFloors()-1;
  if(ft>=0){const g=new THREE.PlaneGeometry(x1-x0+.55,FH);scaleUV(g,(x1-x0+.55)/.3,FH/.3);
    const n=M(g,mat("#ffffff",{map:TEX.net,op:.85,ds:true,at:.05}),false,false);n.position.set((x0+x1)/2+.03,ft*FH+.1+FH/2,zf+.04);dyn.scaffold.add(n);}
}
function buildGourmet(){
  clearGroup(dyn.gourmet);
  if(!S.additive.accepted)return;
  const r=RESERVED;
  const t=S.additive.done?1:clamp01(1-(S.additive.dueDay-S.day-(S.hour-DAY_START)/11)/2);
  B(dyn.gourmet,r.x0,r.x1,0,.15,r.z0,r.z1,mat("#cfc8bb",{r:.9}));
  const ph=FH*.85*Math.min(1,Math.max(.15,t)*1.6),wood=mat("#b98a52",{r:.8});
  [[r.x0+.1,r.z0+.1],[r.x1-.25,r.z0+.1],[r.x0+.1,r.z1-.25],[r.x1-.25,r.z1-.25]].forEach(([x,z])=>B(dyn.gourmet,x,x+.15,.15,.15+ph,z,z+.15,wood));
  if(t>.6)B(dyn.gourmet,r.x0-.1,r.x1+.1,.15+ph,.32+ph,r.z0-.1,r.z1+.1,S.additive.done?mat("#b5543a",{r:.7}):wood);
  if(S.additive.done)B(dyn.gourmet,r.x0+.5,r.x1-.5,.15,.75,r.z0+.5,r.z1-.5,mat("#8a6a4a",{r:.7}),{r:.03});
}

/* ------------------------------------------------------------------ */
/* caminhões                                                           */
/* ------------------------------------------------------------------ */
function cabGeo(){
  const s=new THREE.Shape();
  s.moveTo(.55,.44);s.lineTo(1.4,.44);s.lineTo(1.46,.62);s.lineTo(1.44,1.02);
  s.quadraticCurveTo(1.42,1.08,1.38,1.1);s.lineTo(1.22,1.6);s.quadraticCurveTo(1.18,1.68,1.08,1.68);
  s.lineTo(.62,1.68);s.quadraticCurveTo(.55,1.68,.55,1.6);s.lineTo(.55,.44);
  const g=new THREE.ExtrudeGeometry(s,{depth:.88,bevelEnabled:true,bevelThickness:.05,bevelSize:.04,bevelSegments:3,curveSegments:6});
  g.translate(0,0,-.44);return g;
}
let _cabGeo=null;
function wheel(parent,x,z,r){
  const g=new THREE.Group();g.position.set(x,r,z);parent.add(g);
  const tire=M(new THREE.CylinderGeometry(r,r,.17,18),mat("#1f2328",{r:.85}));tire.rotation.x=Math.PI/2;g.add(tire);
  const side=Math.sign(z)||1;
  const rim=M(new THREE.CylinderGeometry(r*.58,r*.58,.02,14),mat("#c9ced4",{r:.3,m:.8}));rim.rotation.x=Math.PI/2;rim.position.z=side*.087;g.add(rim);
  const hub=M(new THREE.CylinderGeometry(r*.2,r*.25,.04,8),mat("#8d949c",{r:.35,m:.8}));hub.rotation.x=Math.PI/2;hub.position.z=side*.1;g.add(hub);
  for(let i=0;i<6;i++){const n=M(new THREE.BoxGeometry(.03,.03,.02),mat("#5a6069",{m:.7,r:.4}));const a=i/6*TAU;n.position.set(Math.cos(a)*r*.38,Math.sin(a)*r*.38,side*.098);g.add(n);}
  return g;
}
function makeTruck(matKey){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const cabCol=TRUCK_COL[matKey]||"#d8432a";
  const cabM=mat(cabCol,{r:.32,m:.15}),chrome=mat("#d4d9de",{r:.2,m:.9}),dark=mat("#2b3036",{r:.6,m:.3}),glass=mat("#1d2b3a",{r:.06,m:.7});
  if(!_cabGeo)_cabGeo=cabGeo();
  const parts={wheels:[]};
  /* chassi */
  B(body,-1.45,1.3,.3,.44,-.3,.3,dark);
  B(body,-1.5,-1.42,.2,.5,-.5,.5,dark);
  /* rodas */
  [[.95,.25],[-.55,.25],[-1.02,.25]].forEach(([x,r])=>[-.44,.44].forEach(z=>parts.wheels.push(wheel(body,x,z,r))));
  /* para-lamas */
  [-.5,.5].forEach(z=>{B(body,.66,1.24,.5,.56,z-.09*Math.sign(z),z+.0,dark,{r:.02});B(body,-1.3,-.26,.52,.58,z-.09*Math.sign(z),z,dark,{r:.02});});
  /* cabine */
  const cab=M(_cabGeo,cabM);body.add(cab);
  /* para-brisa e janelas */
  const ws=M(new THREE.BoxGeometry(.03,.52,.86),glass,false,false);
  ws.position.set(1.31,1.36,0);ws.rotation.z=Math.atan2(1.6-1.1,1.22-1.38)+Math.PI/2;body.add(ws);
  [-1,1].forEach(sd=>{
    const sh=new THREE.Shape();sh.moveTo(.68,1.08);sh.lineTo(1.3,1.08);sh.lineTo(1.16,1.56);sh.lineTo(.68,1.56);sh.lineTo(.68,1.08);
    const wg=new THREE.ShapeGeometry(sh);const wm=M(wg,glass,false,false);wm.position.z=sd*.495;if(sd<0)wm.rotation.y=Math.PI,wm.position.x=0,wm.scale.x=-1;body.add(wm);
    /* faixa e maçaneta */
    B(body,.6,1.4,.78,.83,sd*.49-.01,sd*.49+.01,mat("#f4f4f2",{r:.4}),{cast:false});
    B(body,.75,.85,1.0,1.03,sd*.5-.01,sd*.5+.01,chrome,{cast:false});
    /* retrovisor */
    body.add(M(rodGeo([1.32,1.42,sd*.48],[1.38,1.42,sd*.66],.012,4),dark));
    B(body,1.33,1.39,1.3,1.56,sd*.64,sd*.7,dark,{r:.01});
    /* degraus */
    B(body,.7,.95,.48,.52,sd*.47,sd*.53,mat("#9aa1a9",{m:.6,r:.4}));
  });
  /* grade, para-choque, faróis */
  B(body,1.47,1.5,.56,.98,-.34,.34,mat("#1f242a",{r:.5,m:.4}));
  for(let i=0;i<4;i++)B(body,1.49,1.51,.6+i*.1,.62+i*.1,-.33,.33,chrome,{cast:false});
  B(body,1.44,1.58,.34,.5,-.52,.52,mat("#3a4048",{r:.5,m:.5}),{r:.03});
  parts.head=[];
  [-.38,.38].forEach(z=>{const h=B(body,1.48,1.52,.6,.72,z-.08,z+.08,new THREE.MeshStandardMaterial({color:"#f4f6f8",emissive:"#fff1c8",emissiveIntensity:.15,roughness:.2,metalness:.3}),{cast:false});parts.head.push(h);
    B(body,1.48,1.52,.52,.57,z-.07,z+.07,mat("#ff9a1f",{e:"#ff8a00",ei:.3}),{cast:false});});
  parts.tail=[];
  [-.44,.44].forEach(z=>parts.tail.push(B(body,-1.53,-1.5,.32,.44,z-.05,z+.05,new THREE.MeshStandardMaterial({color:"#c62828",emissive:"#ff2a1a",emissiveIntensity:.25}),{cast:false})));
  /* luzes do teto e giroflex */
  for(let i=0;i<4;i++)B(body,1.15,1.19,1.69,1.73,-.3+i*.2,-.26+i*.2,mat("#ff9a1f",{e:"#ff8a00",ei:.4}),{cast:false});
  parts.beacon=M(new THREE.CylinderGeometry(.06,.07,.09,10),new THREE.MeshStandardMaterial({color:"#ffb300",emissive:"#ff9a00",emissiveIntensity:.2,transparent:true,opacity:.95}),false,false);
  parts.beacon.position.set(.85,1.78,0);body.add(parts.beacon);
  /* escapamento e tanque */
  body.add(cylY(.035,.035,1.05,8,chrome,.5,.85,-.42));
  const tank=M(new THREE.CylinderGeometry(.12,.12,.42,14),chrome);tank.rotation.z=Math.PI/2;tank.position.set(.2,.42,-.42);body.add(tank);
  const box2=B(body,.1,.42,.3,.56,.34,.48,dark,{r:.02});void box2;
  /* carroceria por material */
  if(matKey==="concreto"){
    const prof=[[.0,.0],[.18,.04],[.42,.2],[.56,.45],[.58,.85],[.55,1.05],[.42,1.3],[.26,1.48],[.12,1.56]].map(([r,y])=>new THREE.Vector2(r,y));
    const dg=new THREE.LatheGeometry(prof,28);dg.translate(0,-.78,0);
    const drum=M(dg,mat("#ffffff",{map:TEX.drum,r:.4,m:.15}));
    const holder=new THREE.Group();holder.position.set(-.38,1.1,0);holder.rotation.z=Math.PI/2+.22;body.add(holder);
    holder.add(drum);parts.spin=drum;
    B(body,.18,.36,.44,1.02,-.3,.3,mat("#7a838d",{r:.5,m:.4}));
    B(body,-1.2,-1.02,.44,1.28,-.32,.32,mat("#7a838d",{r:.5,m:.4}));
    /* funil e bica */
    const fun=M(new THREE.CylinderGeometry(.22,.08,.3,12,1,true),mat("#5d6670",{r:.5,m:.5,ds:true}));fun.position.set(-1.38,1.55,0);body.add(fun);
    const ch=M(new THREE.BoxGeometry(.6,.05,.2),mat("#5d6670",{r:.5,m:.5}));ch.position.set(-1.62,1.05,0);ch.rotation.z=.6;body.add(ch);parts.chute=ch;
    /* caixa d'água e escada */
    const wt=M(new THREE.CylinderGeometry(.18,.18,.7,14),mat("#e9edf1",{r:.35,m:.3}));wt.rotation.x=Math.PI/2;wt.position.set(.38,1.28,0);body.add(wt);
    const lad=[];for(let y=.6;y<1.55;y+=.15)lad.push([[-1.25,y,.36],[-1.25,y,.5]]);lad.push([[-1.25,.55,.36],[-1.25,1.6,.36]],[[-1.25,.55,.5],[-1.25,1.6,.5]]);
    body.add(M(rods(lad,.012,4),mat("#9aa1a9",{m:.6,r:.4})));
  }else{
    /* carroceria plana */
    const deck=mat(matKey==="ferro"?"#5a6370":"#7a5a3c",{r:.75,m:matKey==="ferro"?.3:0});
    B(body,-1.5,.48,.5,.6,-.52,.52,deck);
    const st=[];for(let x=-1.45;x<=.45;x+=.38)[-.5,.5].forEach(z=>st.push([[x,.6,z],[x,.86,z]]));
    body.add(M(rods(st,.02,4),mat("#3a4048",{m:.5,r:.4})));
    B(body,.42,.48,.6,1.38,-.5,.5,mat("#3a4048",{m:.5,r:.4}));
    if(matKey==="ferro"){
      parts.items=[];
      for(let i=0;i<3;i++){const g=new THREE.Group();body.add(g);bundle(g,-.5,.6+(i===2?.13:0),-.3+(i%2)*.3+(i===2?.15:0)-(i===2?.15:0),1.95,10);parts.items.push(g);}
      const straps=[];[-1.1,-.5,.1].forEach(x=>straps.push([[x,.6,-.52],[x,.86,-.3],[x,.86,.3],[x,.6,.52]]));
      straps.forEach(s=>{for(let k=0;k<s.length-1;k++)body.add(M(rodGeo(s[k],s[k+1],.012,3),mat("#f26b1d",{r:.6}),false,false));});
    }else{
      parts.items=[];
      const brickM=mat("#ffffff",{map:TEX.brick,r:.85}),wrapM=mat("#ffffff",{map:TEX.wrap,op:.6,r:.2});
      [[-1.42,-.98,-.48,-.02],[-1.42,-.98,.02,.48],[-.92,-.48,-.48,-.02],[-.92,-.48,.02,.48]].forEach(([a,b,c,d])=>{
        const g=new THREE.Group();body.add(g);
        B(g,a,b,.6,.66,c,d,mat("#9a7a52",{r:.85}));
        B(g,a+.02,b-.02,.66,1.06,c+.02,d-.02,brickM,{uv:[.68,.34]});
        B(g,a+.01,b-.01,.66,1.07,c+.01,d-.01,wrapM,{cast:false});
        parts.items.push(g);});
      /* guindauto (munck) dobrado atrás da cabine */
      const Y=mat("#f2ae1c",{r:.45,m:.25});
      B(body,-.05,.38,.6,1.7,-.18,.18,Y,{r:.03});
      const boom=M(new THREE.BoxGeometry(1.4,.16,.16),Y);boom.position.set(-.45,1.72,-.1);boom.rotation.z=-.08;boom.castShadow=true;body.add(boom);
      const boom2=M(new THREE.BoxGeometry(1.2,.12,.12),Y);boom2.position.set(-.4,1.58,.12);boom2.castShadow=true;body.add(boom2);
      body.add(M(rodGeo([.25,.95,0],[-.35,1.62,0],.045,8),mat("#c9ced4",{m:.8,r:.3})));
      [-1,1].forEach(sd=>B(body,.0,.18,.28,.62,sd*.5,sd*.66,Y));
    }
  }
  root.traverse(o=>{if(o.isMesh){o.castShadow=o.castShadow!==false;}});
  return{root,body,parts,mat:matKey,lastX:null,lastZ:null,roll:0};
}

/* ------------------------------------------------------------------ */
/* equipe                                                              */
/* ------------------------------------------------------------------ */
const WK={pool:[],last:[]};
const skinM=()=>mat("#d49a6a",{r:.7}),pantsM=()=>mat("#2e3d52",{r:.85}),bootM=()=>mat("#3a2b20",{r:.8});
function makeWorker(){
  const root=new THREE.Group();
  const hip=new THREE.Group();hip.position.y=.4;root.add(hip);
  const legs=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(0,0,s*.065);hip.add(p);
    B(p,-.055,.055,-.38,0,-.05,.05,pantsM(),{r:.02});B(p,-.06,.09,-.4,-.33,-.055,.055,bootM(),{r:.02});return p;});
  const torso=new THREE.Group();hip.add(torso);
  const shirt=B(torso,-.075,.075,0,.33,-.13,.13,mat("#f26b1d"),{r:.05});
  const stripe=B(torso,-.078,.078,.13,.16,-.132,.132,mat("#eef3f6",{e:"#d8e4ec",ei:.15,r:.3}),{cast:false});
  const head=new THREE.Group();head.position.y=.42;torso.add(head);
  const face=M(new THREE.SphereGeometry(.075,12,10),skinM());head.add(face);
  const helmet=M(new THREE.SphereGeometry(.088,12,8,0,TAU,0,Math.PI/2),mat("#ffc531",{r:.35}));helmet.position.y=.012;head.add(helmet);
  const brim=M(new THREE.CylinderGeometry(.1,.1,.012,14),mat("#ffc531",{r:.35}));brim.position.set(.012,.012,0);head.add(brim);
  const arms=[-1,1].map(s=>{const p=new THREE.Group();p.position.set(0,.3,s*.16);torso.add(p);
    B(p,-.038,.038,-.27,0,-.035,.035,mat("#f26b1d"),{r:.02});
    const hand=M(new THREE.SphereGeometry(.035,8,6),skinM());hand.position.y=-.29;p.add(hand);return p;});
  const carry=new THREE.Group();carry.position.set(.13,.16,0);torso.add(carry);
  const cBloco=B(carry,-.07,.07,-.05,.05,-.1,.1,mat("#ffffff",{map:TEX.brick,r:.85}));
  const cFerro=M(new THREE.CylinderGeometry(.018,.018,.9,5),mat("#9a5636",{m:.3,r:.5}));cFerro.rotation.x=Math.PI/2;carry.add(cFerro);
  const clip=B(torso,.08,.1,.14,.3,-.06,.06,mat("#f4f1e8"));
  root.userData={hip,legs,torso,arms,shirt,helmet,brim,carry,cBloco,cFerro,clip,head};
  root.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  return root;
}
function workersInit(){dyn.workers=new THREE.Group();scene.add(dyn.workers);}
function updateWorkers(now,td){
  const specs=workerSpecs(now);
  while(WK.pool.length<specs.length){const w=makeWorker();dyn.workers.add(w);WK.pool.push(w);WK.last.push(null);}
  WK.pool.forEach((w,i)=>{
    const sp=specs[i];w.visible=!!sp;if(!sp){WK.last[i]=null;return;}
    const u=w.userData;
    const prev=WK.last[i];
    w.position.set(sp.x,sp.y+(sp.y>0?.3:0),sp.z);
    if(sp.y>0)w.position.y=sp.y+ (sp.y>=FH?0:0);
    let face=w.userData.face;
    if(prev){const dx=sp.x-prev.x,dz=sp.z-prev.z;if(Math.hypot(dx,dz)>.004)face=Math.atan2(-dz,dx);}
    if(face===undefined)face=sp.dir>0?.35:Math.PI-.35;
    if(sp.idle)face=Math.PI/2*-1+ (sp.dir>0?.4:-.4); /* parados olham pra rua */
    if(sp.clipboard&&!prev)face=-Math.PI/2+.3;
    u.face=lerpAngle(u.face??face,face,.25);w.rotation.y=u.face;
    WK.last[i]={x:sp.x,z:sp.z};
    u.shirt.material=mat(sp.vest,{r:.6});u.arms.forEach(a=>a.children[0].material=u.shirt.material);
    u.helmet.material=u.brim.material=mat(sp.helmet,{r:.35});
    const walking=!sp.working&&!sp.idle&&!sp.clipboard;
    const ph=sp.phase;
    const sw=walking?Math.sin(ph)*.6:0;
    u.legs[0].rotation.z=sw;u.legs[1].rotation.z=-sw;
    u.hip.position.y=.4+(walking?Math.abs(Math.cos(ph))*.02:0);
    u.torso.rotation.z=sp.working?-.35-Math.sin(ph)*.1:0;
    u.cBloco.visible=sp.carry==="bloco";u.cFerro.visible=sp.carry==="ferro";u.carry.visible=!!sp.carry;
    u.clip.visible=!!sp.clipboard;
    if(sp.carry){u.arms[0].rotation.z=u.arms[1].rotation.z=-1.1;}
    else if(sp.working){u.arms[1].rotation.z=-1.2+Math.sin(ph*1.6)*.7;u.arms[0].rotation.z=-.6;}
    else if(sp.clipboard){u.arms[0].rotation.z=-.9;u.arms[1].rotation.z=-.2;}
    else{u.arms[0].rotation.z=-sw*.8;u.arms[1].rotation.z=sw*.8;}
    if(sp.idle){u.torso.rotation.z=Math.sin(ph)*.04;}
  });
}
function lerpAngle(a,b,t){let d=((b-a+Math.PI*3)%TAU)-Math.PI;return a+d*t;}

/* ------------------------------------------------------------------ */
/* chuva e confete                                                     */
/* ------------------------------------------------------------------ */
function rainInit(){
  const n=900,pos=new Float32Array(n*6);
  for(let i=0;i<n;i++){const x=-4+Math.random()*24,y=Math.random()*14,z=2+Math.random()*12;
    pos.set([x,y,z,x-.03,y-.45,z+.02],i*6);}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(pos,3));
  dyn.rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:"#cfe3f5",transparent:true,opacity:.55}));
  dyn.rain.visible=false;dyn.rain.frustumCulled=false;scene.add(dyn.rain);
}
function updateRain(dt){
  const on=!!S.raining;dyn.rain.visible=on;if(!on)return;
  const p=dyn.rain.geometry.attributes.position,a=p.array;
  for(let i=0;i<a.length;i+=6){a[i+1]-=dt*16;a[i+4]-=dt*16;if(a[i+4]<0){const y=12+Math.random()*3;a[i+1]=y;a[i+4]=y-.45;}}
  p.needsUpdate=true;
}
function confettiInit(){
  const g=new THREE.PlaneGeometry(.12,.07);
  dyn.conf=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),70);
  const cols=["#ffc531","#f26b1d","#37c978","#3ea6ff","#ff5a8a","#ffffff"].map(c=>new THREE.Color(c));
  for(let i=0;i<70;i++)dyn.conf.setColorAt(i,cols[i%cols.length]);
  dyn.conf.visible=false;dyn.conf.frustumCulled=false;scene.add(dyn.conf);
}
const _m4=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_s=new THREE.Vector3(1,1,1),_p=new THREE.Vector3();
function updateConfetti(realNow){
  const on=S.floors.every(f=>f.insp>=1);dyn.conf.visible=on;if(!on)return;
  const {x0,x1,z1}=BLD,top=FLOORS*FH+3;
  for(let i=0;i<70;i++){const ph=(realNow*.18+hash(i))%1;
    _p.set(lerp(x0-1,x1+1,hash(i*3))+Math.sin(realNow+i)*.3,top-ph*top*.9,z1+hash(i*5)*1.5);
    _e.set(realNow*3+i,realNow*2+i*.5,0);_q.setFromEuler(_e);_m4.compose(_p,_q,_s);dyn.conf.setMatrixAt(i,_m4);}
  dyn.conf.instanceMatrix.needsUpdate=true;
}

/* ------------------------------------------------------------------ */
/* etiquetas DOM (barra de descarga, "cheio", parados)                 */
/* ------------------------------------------------------------------ */
const TAGS={};
function tag(id,cls){
  if(TAGS[id])return TAGS[id];
  const el=document.createElement("div");el.className="s3tag "+cls;tagLayer.appendChild(el);TAGS[id]=el;return el;
}
function placeEl(el,x,y,html){
  if(html!==undefined&&el._h!==html){el.innerHTML=html;el._h=html;}
  el.style.display="";el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
}
function hideTags(except){Object.keys(TAGS).forEach(k=>{if(!except.has(k))TAGS[k].style.display="none";});}

/* ------------------------------------------------------------------ */
/* quadro                                                              */
/* ------------------------------------------------------------------ */
let _last=0;
const SKY_DAY=["#6fb0e3","#cfe8f4"];
function frame(now,realNow){
  if(realNow===undefined)realNow=now;
  const dt=_last?Math.min(.1,Math.max(0,realNow-_last)):.016;_last=realNow;
  const td=timeOfDay();
  if(measureChrome&&(!frame._mc||realNow-frame._mc>1)){measureChrome();frame._mc=realNow;}
  fitCamera(dt);
  /* céu e luz */
  const [top,bot]=skyColors(td);
  if(frame._sky!==top+bot){stage.style.background=`linear-gradient(180deg,${top} 0%,${bot} 62%)`;frame._sky=top+bot;}
  scene.fog.color.set(bot);
  const t=td.t===undefined?.3:td.t,night=td.night||0;
  const sx=lerp(-12,12,t),sy=lerp(15,22,Math.sin(t*Math.PI))*(1-night*.4);
  sun.position.set(7.5+sx,sy,8+11);sun.target.position.set(7.5,0,7.5);
  const warm=td.warm||0;
  sun.color.set("#fff4e2").lerp(new THREE.Color(td.morning?"#ffc58a":"#ff9f63"),warm*.8);
  sun.intensity=(S.raining?.9:2.7)*(1-night*.92);
  hemi.intensity=(S.raining?.9:.75)*(1-night*.55);
  hemi.color.set(night>.5?"#6f86b8":"#dcecff");hemi.groundColor.set(night>.5?"#3a3550":"#8a7356");
  renderer.toneMappingExposure=.9-night*.2;
  dyn.cityMat.emissiveIntensity=night*1.2;
  lampLights.forEach(l=>{l.L.intensity=night*6;l.bulb.material.emissiveIntensity=night*3;});
  dyn.grassMat.color.set(S.raining?"#c7d3c2":"#ffffff");dyn.dirtMat.color.set(S.raining?"#b59f85":"#ffffff");
  dyn.dirtMat.roughness=S.raining?.6:.96;dyn.asphaltMat.roughness=S.raining?.35:.88;
  /* prédio */
  for(let i=0;i<FLOORS;i++){const sg=floorSig(i,td);if(sg!==dyn.floorSig[i]){dyn.floorSig[i]=sg;buildFloor(i,td);}}
  const roofSig=S.floors.every(f=>f.insp>=1)?"1":"0";if(roofSig!==dyn.roofSig){dyn.roofSig=roofSig;buildRoof();}
  const scSig=(S.started?1:0)+"|"+builtFloors()+"|"+roofSig;if(scSig!==dyn.scaffoldSig){dyn.scaffoldSig=scSig;buildScaffold();}
  const gSig=S.additive.accepted?(S.additive.done?"d":"a"+Math.round(clamp01(1-(S.additive.dueDay-S.day-(S.hour-DAY_START)/11)/2)*10)):"";
  if(gSig!==dyn.gourmetSig){dyn.gourmetSig=gSig;buildGourmet();}
  dyn.reserved.visible=!S.additive.accepted;
  dyn.rest.visible=!!S.started;
  /* destaque da frente de serviço */
  const fr=S.started&&S.phase==="dia"?fronts():{struct:null,mason:null,insp:null};
  const pulse=.5+.5*Math.sin(now*2.6);
  [fr.struct,fr.mason,fr.insp].forEach((idx,k)=>{const m=dyn.highlights[k];m.visible=idx!==null&&idx!==undefined;
    if(!m.visible)return;const {x0,x1,z1}=BLD;m.scale.set(x1-x0+.5,FH-.1,1);m.position.set((x0+x1)/2+.02,idx*FH+FH/2,z1+.66+k*.01);
    m.material.opacity=.07+.07*pulse;});
  /* guindaste */
  const H=craneHeight();rebuildMast(H);
  const tg=craneTarget(now);const CS=CRANE_STATE;CS.ang=tg.ang;CS.r=tg.r;CS.hook=tg.y;
  dyn.slew.rotation.y=-tg.ang;
  dyn.trolley.position.x=tg.r;
  const hookY=tg.y+.75-H;            /* relativo ao topo do mastro */
  const cableTop=dyn.slewY0-.12,len=Math.max(.05,cableTop-(hookY+.16));
  [dyn.cable,dyn.cable2].forEach((c,k)=>{c.scale.y=len;c.position.set(0,cableTop-len/2,k?.06:-.06);});
  dyn.hook.position.y=hookY;
  dyn.load.visible=!!(tg.loaded&&tg.kind);
  dyn.loadFerro.visible=tg.kind==="ferro";dyn.loadBlocos.visible=tg.kind==="blocos";
  dyn.craneLight.material.emissiveIntensity=Math.sin(realNow*3)>0?2.2:.1;
  dyn.staging.visible=!!(S.started&&tg.kind);dyn.stagingFerro.visible=tg.kind==="ferro";dyn.stagingBlocos.visible=tg.kind==="blocos";
  /* depósito */
  const cf=clamp01(S.stock.concreto/MATERIALS.concreto.cap);
  const [a,b]=dyn.siloRange;dyn.siloLevel.scale.y=Math.max(.01,(b-a)*cf/.01);dyn.siloLevel.position.y=a+(b-a)*cf/2;
  dyn.siloLevel.material.color.set(cf<.12?"#ff6b5a":"#9fb0c0");dyn.siloLevel.material.emissive.set(cf<.12?"#ff2a1a":"#4a6a8a");
  const layers=Math.ceil(clamp01(S.stock.ferro/MATERIALS.ferro.cap)*6);dyn.rebar.count=layers*9;
  const p=DEPOT.pallets,per=MATERIALS.blocos.cap/(p.cols*p.rows),n=Math.ceil(S.stock.blocos/per-.05);
  const order=dyn.pallets.slice().sort((A,Bb)=>(Bb.userData.r-A.userData.r)||(A.userData.c-Bb.userData.c));
  order.forEach((st,k)=>st.visible=k<n);
  /* caminhões */
  const seen=new Set(),used=new Set();
  S.trucks.forEach(tk=>{
    if(tk.spawnIn>0)return;seen.add(tk.id);
    let T=dyn.trucks.get(tk.id);
    if(!T){T=makeTruck(tk.mat);dyn.trucks.set(tk.id,T);scene.add(T.root);}
    const pose=truckPose(tk);
    T.root.position.set(pose.x,0,pose.z);T.root.rotation.y=-pose.ang;
    if(T.lastX!==null){const d=Math.hypot(pose.x-T.lastX,pose.z-T.lastZ);T.roll+=d/.25;}
    T.lastX=pose.x;T.lastZ=pose.z;
    T.parts.wheels.forEach(w=>w.rotation.z=-T.roll);
    const load=tk.state==="baia"||tk.state==="saindo"?tk.unloadLeft/Math.max(1,tk.qty):1;
    if(T.parts.items){const k=Math.ceil(load*T.parts.items.length-.01);T.parts.items.forEach((it,i)=>it.visible=i<k);}
    const unloading=tk.state==="baia"&&tk.unloadLeft>.01&&S.stock[tk.mat]<MATERIALS[tk.mat].cap-.01;
    if(T.parts.spin)T.parts.spin.rotation.y+=dt*(unloading?-4:-1.2);
    T.parts.beacon.material.emissiveIntensity=tk.state!=="baia"&&Math.sin(realNow*7+tk.id)>.2?3:.15;
    T.parts.head.forEach(h=>h.material.emissiveIntensity=night>.4?3:.15);
    T.parts.tail.forEach(h=>h.material.emissiveIntensity=night>.4||tk.state==="entrando"?1.6:.25);
    /* etiquetas: barra de descarga e "cheio" */
    if(tk.state==="baia"){
      const frac=1-tk.unloadLeft/Math.max(1,tk.qty-(tk.rejected||0));
      const [x,y]=project(pose.x,2.25,pose.z);
      const el=tag("bar"+tk.id,"s3bar");used.add("bar"+tk.id);
      placeEl(el,x,y,'<i style="width:'+Math.round(clamp01(frac)*100)+'%"></i>');
    }
    if(tk.rejected&&(tk.state==="baia"||tk.state==="saindo")){
      const [x,y]=project(pose.x,2.65,pose.z);const el=tag("full"+tk.id,"s3full");used.add("full"+tk.id);
      placeEl(el,x,y,"CHEIO · volta "+tk.rejected+" "+MATERIALS[tk.mat].unit);
    }
    unloadFx(tk,T,pose,unloading,realNow,used);
  });
  dyn.trucks.forEach((T,id)=>{if(!seen.has(id)){scene.remove(T.root);T.root.traverse(o=>{if(o.geometry&&o.geometry!==_cabGeo)o.geometry.dispose();});dyn.trucks.delete(id);}});
  if(dyn.hose&&!used.has("hose")){dyn.hose.visible=false;}
  if(dyn.fly&&!used.has("fly"))dyn.fly.forEach(f=>f.visible=false);
  /* equipe */
  updateWorkers(now,td);
  /* parados */
  const info=idleInfo();
  if(S.started&&!S.finished&&!S.freePlay&&S.phase==="dia"&&info.people>0){
    const R=REST,[x,y]=project((R.x0+R.x1)/2,1.45,(R.z0+R.z1)/2);
    placeEl(tag("rest","s3rest"),x,y,"☕ "+info.people+" parado"+(info.people>1?"s":""));used.add("rest");
  }
  hideTags(used);
  updateRain(dt);
  updateConfetti(realNow);
  renderer.render(scene,camera);
  placeTags();
}
/* descarga: mangote do concreto até o silo, vergalhões e paletes voando até o depósito */
function unloadFx(tk,T,pose,unloading,realNow,used){
  if(tk.state!=="baia"||!unloading)return;
  const D=DEPOT,ux=Math.cos(pose.ang),uz=Math.sin(pose.ang);
  if(tk.mat==="concreto"){
    const a=new THREE.Vector3(pose.x-ux*1.6,1.0,pose.z-uz*1.6),bb=new THREE.Vector3(D.silo.x+.3,D.silo.h+.05,D.silo.z+.2);
    const key=a.x.toFixed(2)+a.z.toFixed(2);
    if(!dyn.hose||dyn.hoseKey!==key){
      if(dyn.hose){scene.remove(dyn.hose);dyn.hose.geometry.dispose();}
      const mid=a.clone().lerp(bb,.5);mid.y=Math.max(a.y,bb.y)+1.2;
      const curve=new THREE.QuadraticBezierCurve3(a,mid,bb);
      const tex=TEX.flow.clone();tex.wrapS=THREE.RepeatWrapping;tex.repeat.set(14,1);tex.needsUpdate=true;
      dyn.hose=M(new THREE.TubeGeometry(curve,32,.07,8,false),new THREE.MeshStandardMaterial({map:tex,roughness:.6,metalness:.2}));
      dyn.hoseKey=key;scene.add(dyn.hose);
    }
    dyn.hose.visible=true;dyn.hose.material.map.offset.x=-realNow*1.6;used.add("hose");
  }else{
    if(!dyn.fly){dyn.fly=[0,1,2].map(()=>{const g=new THREE.Group();
      const f=new THREE.Group();bundle(f,0,-.06,0,.9,6);g.add(f);g.userData.f=f;
      const bl=B(g,-.2,.2,0,.22,-.16,.16,mat("#ffffff",{map:TEX.brick,r:.85}),{uv:[.68,.34]});g.userData.b=bl;scene.add(g);return g;});}
    const to=tk.mat==="ferro"?[(D.rack.x0+D.rack.x1)/2,1.0,D.rack.z1]:[D.pallets.x0+1.1,1.0,D.pallets.z0+3.2];
    dyn.fly.forEach((g,i)=>{const ph=(realNow*.8+i/3)%1;g.visible=true;
      g.position.set(lerp(pose.x,to[0],ph),lerp(1.0,to[1],ph)+Math.sin(ph*Math.PI)*1.4,lerp(pose.z,to[2],ph));
      g.userData.f.visible=tk.mat==="ferro";g.userData.b.visible=tk.mat!=="ferro";g.rotation.y=-pose.ang;});
    used.add("fly");
  }
}

/* ------------------------------------------------------------------ */
/* miniaturas 3D para cartões (caminhões e rostos)                     */
/* ------------------------------------------------------------------ */
function thumbs(){
  const c=document.createElement("canvas");
  const r=new THREE.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});
  r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.1;
  r.setPixelRatio(1);
  const sc=new THREE.Scene();
  sc.add(new THREE.HemisphereLight("#eef6ff","#8a7a66",1.6));
  const L=new THREE.DirectionalLight("#ffffff",2.6);L.position.set(3,5,4);sc.add(L);
  const L2=new THREE.DirectionalLight("#cfe0ff",.8);L2.position.set(-4,2,-2);sc.add(L2);
  const cam=new THREE.PerspectiveCamera(22,240/150,.1,50);
  r.setSize(240,150,false);
  Object.keys(MATERIALS).forEach(k=>{
    const T=makeTruck(k);sc.add(T.root);T.root.rotation.y=-.55;
    cam.position.set(2.6,3.0,7.8);cam.lookAt(0,.85,0);
    r.render(sc,cam);TRUCK_IMG[k]=c.toDataURL("image/png");sc.remove(T.root);
  });
  /* rostos dos personagens */
  r.setSize(160,160,false);cam.aspect=1;cam.fov=20;cam.updateProjectionMatrix();
  const looks={jorge:{skin:"#d9a27a",helmet:"#f4f6f8",shirt:"#5b3fb0",hair:"#5a4030",mustache:true},
               luiz:{skin:"#a8714f",helmet:"#f4f6f8",shirt:"#0e8f8a",hair:"#2a2220",glasses:true},
               pedro:{skin:"#c9875c",helmet:"#ffb21f",shirt:"#c93a6e",hair:"#3b2a20",beard:true}};
  Object.keys(CHARACTERS).forEach(k=>{
    const lk=looks[k]||looks.jorge,g=bust(lk);sc.add(g);
    cam.position.set(.8,.22,2.25);cam.lookAt(0,-.06,0);
    r.render(sc,cam);
    const out=document.createElement("canvas");out.width=out.height=160;const o=out.getContext("2d");
    const col=CHARACTERS[k].color;
    const grd=o.createLinearGradient(0,0,0,160);grd.addColorStop(0,mix(col,"#ffffff",.55));grd.addColorStop(1,mix(col,"#ffffff",.15));
    o.fillStyle=grd;o.fillRect(0,0,160,160);
    o.fillStyle="rgba(255,255,255,.18)";o.beginPath();o.arc(120,30,60,0,TAU);o.fill();
    o.drawImage(c,0,0,160,160);
    CHAR_IMG[k]=out.toDataURL("image/png");sc.remove(g);
  });
  r.dispose();r.forceContextLoss&&r.forceContextLoss();
}
function bust(lk){
  const g=new THREE.Group();
  const skin=mat(lk.skin,{r:.6}),hair=mat(lk.hair,{r:.8});
  const sh=new THREE.CapsuleGeometry(.55,.5,6,16);sh.scale(1,.6,.62);
  const torso=M(sh,mat(lk.shirt,{r:.7}));torso.position.y=-.95;g.add(torso);
  /* colete laranja com faixa */
  [-1,1].forEach(s=>{const v=M(new THREE.BoxGeometry(.24,.62,.08),mat("#f26b1d",{r:.6}));v.position.set(s*.3,-.86,.33);v.rotation.y=-s*.25;g.add(v);
    const st=M(new THREE.BoxGeometry(.25,.06,.09),mat("#eef3f6",{e:"#cfe0ea",ei:.2}));st.position.set(s*.3,-.82,.34);st.rotation.y=-s*.25;g.add(st);});
  const neck=M(new THREE.CylinderGeometry(.13,.15,.3,12),skin);neck.position.y=-.42;g.add(neck);
  const headG=new THREE.SphereGeometry(.36,24,18);headG.scale(.92,1.08,.95);
  const head=M(headG,skin);g.add(head);
  [-1,1].forEach(s=>{const e=M(new THREE.SphereGeometry(.07,10,8),skin);e.position.set(s*.34,-.02,0);e.scale.set(.5,1,.8);g.add(e);});
  const eyeM=mat("#20242a",{r:.3});
  [-1,1].forEach(s=>{const e=M(new THREE.SphereGeometry(.035,10,8),eyeM);e.position.set(s*.12,.04,.31);g.add(e);
    const br=M(new THREE.BoxGeometry(.13,.03,.03),hair);br.position.set(s*.12,.13,.31);br.rotation.z=s*-.12;g.add(br);});
  const nose=M(new THREE.SphereGeometry(.05,10,8),skin);nose.scale.set(.9,1.1,1.2);nose.position.set(0,-.04,.35);g.add(nose);
  const mouth=M(new THREE.TorusGeometry(.07,.012,6,12,Math.PI),mat("#7a3b2c"));mouth.rotation.z=Math.PI;mouth.position.set(0,-.16,.31);g.add(mouth);
  if(lk.mustache){const m=M(new THREE.CapsuleGeometry(.03,.14,4,8),hair);m.rotation.z=Math.PI/2;m.position.set(0,-.1,.33);g.add(m);}
  if(lk.beard){const bg=new THREE.SphereGeometry(.33,20,12,0,TAU,Math.PI*.55,Math.PI*.45);const b=M(bg,hair);b.scale.set(.95,1.05,.97);g.add(b);mouth.position.z=.35;}
  if(lk.glasses){const gm=mat("#1f2933",{r:.3,m:.4});[-1,1].forEach(s=>{const r=M(new THREE.TorusGeometry(.075,.012,6,16),gm);r.position.set(s*.12,.04,.33);g.add(r);});
    const br=M(new THREE.BoxGeometry(.08,.014,.014),gm);br.position.set(0,.05,.34);g.add(br);}
  const hel=M(new THREE.SphereGeometry(.4,24,12,0,TAU,0,Math.PI/2),mat(lk.helmet,{r:.3}));hel.position.y=.12;hel.scale.set(1,.85,1.02);g.add(hel);
  const brim=M(new THREE.CylinderGeometry(.46,.46,.03,24),mat(lk.helmet,{r:.3}));brim.position.set(0,.12,.04);g.add(brim);
  const ridge=M(new THREE.BoxGeometry(.06,.06,.7),mat(lk.helmet,{r:.3}));ridge.position.y=.45;g.add(ridge);
  g.rotation.y=.12;
  return g;
}

/* ------------------------------------------------------------------ */
/* ligação com o jogo                                                  */
/* ------------------------------------------------------------------ */
try{
  if(!/[?&]3d\b/.test(location.search))throw new Error("cena 3D só com ?3d (a padrão é a ilustrada)");
  init();
  G.drawScene=frame;
  G.P3=(x,y,z)=>project(x,y,z);
  try{thumbs();if(buildCards)buildCards();if(refreshAll)refreshAll();
    if(renderPlan&&document.getElementById("planBg")?.classList.contains("show"))renderPlan();}catch(e){console.warn("miniaturas 3D",e);}
  document.documentElement.classList.add("s3d");
  window.PRUMO3D={scene,camera,renderer,THREE};
}catch(e){
  if(/[?&]3d\b/.test(location.search))console.warn("Prumo: cena 3D indisponível, seguindo com a 2D.",e);
  if(canvas)canvas.remove();const old=document.getElementById("scene");if(old)old.style.display="";
}
