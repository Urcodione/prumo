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
  TEX.concrete=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#f8f5ef";g.fillRect(0,0,w,h);
    noise(g,w,h,["#73573a19","#68544816","#ffffff91"],1900,3);
    for(let x=0;x<w;x+=64){
      g.fillStyle="#503f3526";g.fillRect(x,0,2,h);
      g.fillStyle="#3b302940";for(const y of [24,229])g.fillRect(x+8,y,4,4);
    }
    const shade=g.createLinearGradient(0,0,0,h);
    shade.addColorStop(0,"#46322439");shade.addColorStop(.15,"#46322400");shade.addColorStop(.85,"#46322400");shade.addColorStop(1,"#46322436");
    g.fillStyle=shade;g.fillRect(0,0,w,h);
  },true);
  // Reflexo estilizado do céu e da linha de prédios nas vidraças.
  TEX.glass=canvasTex(256,256,(g,w,h)=>{
    const sky=g.createLinearGradient(0,0,32,h);
    sky.addColorStop(0,"#83bad2");sky.addColorStop(.56,"#cae5eb");sky.addColorStop(1,"#42677b");
    g.fillStyle=sky;g.fillRect(0,0,w,h);
    g.fillStyle="#2848608a";
    for(let i=0;i<12;i++)g.fillRect(i*22,120+hash(i*19)*86,23,150);
    g.transform(1,0,-.49,1,0,0);g.fillStyle="#ffffff37";
    for(const x of [66,95,260])g.fillRect(x,0,x===95?9:26,h);
  });
  TEX.skyFallback=TEX.glass.image;
  TEX.water=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#f4fafb";g.fillRect(0,0,w,h);
    for(let i=0;i<135;i++){
      g.fillStyle=i%3?"#244d7030":"#ffffffb0";
      g.fillRect(hash(i+45)*w,hash(i)*h,6+hash(i*8)*39,1+hash(i*9)*4);
    }
  },true);
  TEX.tiles=canvasTex(256,256,(g,w,h)=>{
    for(let i=0;i<10;i++)for(let j=0;j<9;j++){
      const x=i*25.6,y=j*28.45;
      const grad=g.createLinearGradient(x,0,x+26,0);
      grad.addColorStop(0,"#8c7363");grad.addColorStop(.37,"#fff3df");grad.addColorStop(1,"#bd9d89");
      g.fillStyle=grad;g.fillRect(x,y,27,30);
      g.fillStyle="rgba(78,34,18,"+hash(i*71+j)*.21+")";g.fillRect(x,y,26,29);
      g.fillStyle="#3c1d1670";g.fillRect(x,y,26,3);
    }
  },true);
  TEX.paving=canvasTex(256,256,(g,w,h)=>{
    for(let y=0;y<8;y++)for(let x=-1;x<4;x++){
      g.fillStyle="hsl(34 22% "+(66+hash(x+y*31)*12)+"%)";
      g.fillRect(x*64+(y%2)*32,y*32,64,32);
      g.strokeStyle="#65554b60";g.lineWidth=2;g.strokeRect(x*64+(y%2)*32,y*32,64,32);
    }
    noise(g,w,h,["#58473830","#ffffff50"],1500,2);
  },true);
  TEX.azulejo=canvasTex(128,128,(g)=>{
    g.fillStyle="#fff6dd";g.fillRect(0,0,128,128);g.fillStyle="#2477a7";
    for(let x=16;x<128;x+=32)for(let y=16;y<128;y+=32){
      g.beginPath();g.moveTo(x-15,y);g.lineTo(x,y-15);g.lineTo(x+15,y);g.lineTo(x,y+15);g.fill();
      g.fillStyle="#91d2dc";g.fillRect(x-5,y-5,10,10);g.fillStyle="#2477a7";
    }
  },[1,1]);
  TEX.contact=canvasTex(128,64,(g,w,h)=>{
    g.scale(2,1);const grad=g.createRadialGradient(32,32,2,32,32,32);
    grad.addColorStop(0,"#1d1210b0");grad.addColorStop(.7,"#25191288");grad.addColorStop(1,"#25191200");
    g.fillStyle=grad;g.fillRect(0,0,w,h);
  });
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
    g.fillStyle="#c6a070";g.fillRect(0,0,w,h);
    for(let i=0;i<60;i++){g.fillStyle=i%2?"rgba(150,110,70,.18)":"rgba(240,214,170,.18)";
      g.beginPath();g.ellipse(hash(i)*w,hash(i+9)*h,20+hash(i+4)*60,8+hash(i+7)*20,hash(i+2)*3,0,TAU);g.fill();}
    noise(g,w,h,["rgba(110,80,50,.45)","rgba(255,244,222,.5)","rgba(90,70,55,.35)"],2800,1.55);
  },true);
  TEX.grass=canvasTex(512,512,(g,w,h)=>{
    g.fillStyle="#809753";g.fillRect(0,0,w,h);noise(g,w,h,["#32471214","#dbdf8423"],12000,2.8);
    for(let i=0;i<80;i++){g.fillStyle=i%2?"rgba(60,110,50,.042)":"rgba(160,200,110,.045)";
      g.beginPath();g.ellipse(hash(i*5)*w,hash(i*7)*h,30+hash(i)*70,20+hash(i+1)*40,0,0,TAU);g.fill();}
    noise(g,w,h,["rgba(50,90,40,.5)","rgba(190,220,140,.45)"],3200,1.15);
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
  TEX.beams=canvasTex(128,128,(g,w,h)=>{
    const light=g.createLinearGradient(0,0,w,0);
    light.addColorStop(0,"#ffe6a900");light.addColorStop(.18,"#fff3ceae");light.addColorStop(1,"#ffefba00");
    for(const y of [45,83]){
      g.fillStyle=light;g.beginPath();g.moveTo(0,y-4);g.lineTo(w,y-47);
      g.lineTo(w,y+47);g.lineTo(0,y+4);g.fill();
    }
  });
  TEX.drum=canvasTex(256,256,(g,w,h)=>{
    g.fillStyle="#f3f4f2";g.fillRect(0,0,w,h);
    g.fillStyle="#f26b1d";
    for(let i=-2;i<4;i++){g.beginPath();g.moveTo(i*128,h);g.lineTo(i*128+46,h);g.lineTo(i*128+46+h*.9,0);g.lineTo(i*128+h*.9,0);g.fill();}
    noise(g,w,h,["rgba(120,120,110,.12)"],400,3);
  },true);
  TEX.sign=canvasTex(512,160,(g,w,h)=>{
    g.fillStyle="#f6f3ea";g.fillRect(0,0,w,h);
    g.fillStyle="#17304d";g.fillRect(0,0,w,40);
    g.fillStyle="#fff";g.font="800 26px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";
    g.fillText("CONSTRUTORA",w/2,21);
    g.fillStyle="#17304d";g.font="900 66px system-ui,sans-serif";g.fillText("OBRA PRUMO",w/2,92);
    g.fillStyle="#f26b1d";g.fillRect(0,h-26,w,26);
    g.fillStyle="#fff";g.font="700 18px system-ui,sans-serif";g.fillText("RESIDENCIAL · 3 PAVIMENTOS · USO DE EPI OBRIGATÓRIO",w/2,h-13);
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
  let geo=opt.r?new RoundedBoxGeometry(w,h,d,1,Math.min(opt.r,w/2,h/2,d/2)):new THREE.BoxGeometry(w,h,d);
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
  const bark=(a,b,r)=>{
    const g=rodGeo(a,b,r,7);paint(g,"#74523a",.4);parts.push(g);
  };
  const h=.8+hash(seed)*.32;
  bark([0,0,0],[.025,h,0],.069);
  // Normais suaves, sombra na base de cada ramo e variação de cor por folha.
  const green=["#749044","#557d48","#7b984e","#597849","#6b8945"][Math.floor(hash(seed+5)*5)];
  function crown(x,y,z,r,col,sy,i){
    const g=new THREE.SphereGeometry(r,8,6);
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++){
      const a=p.getX(j),b=p.getY(j),c=p.getZ(j);
      const f=1+.17*Math.sin(a*15+i)*Math.cos(c*16+b*9);
      p.setXYZ(j,x+a*f,y+b*sy*f,z+c*f);
    }
    paint(g,col,.51);
    const colors=g.attributes.color;
    for(let j=0;j<p.count;j++){
      const f=.74+.58*hash(i+j)+.13*(y-h);
      colors.setXYZ(j,colors.getX(j)*f,colors.getY(j)*f,colors.getZ(j)*f);
    }
    parts.push(g);
  }
  if(conifer){
    for(let i=0;i<6;i++){
      const r=.5-i*.065;
      const g=new THREE.ConeGeometry(r,.57,11,2);
      jitter(g,seed+i,.032);g.translate(0,.72+i*.25,0);
      paint(g,i<3?"#35614c":"#477759",.65);parts.push(g);
    }
  }else{
    for(let i=0;i<7;i++){
      const a=seed+i*2.4,d=i===6?0:.27+hash(seed+i)*.12;
      const x=d*Math.cos(a),z=d*Math.sin(a),y=h+(i===6 ? .55 : hash(seed+i*4)*.32);
      if(i<6)bark([0,h*.52,0],[x,y,z],.032);
      crown(x,y,z,.32+hash(seed+7*i)*.15,green,.61+hash(seed+i)*.51,i);
    }
  }
  return mergeGeometries(parts.map(p=>p.index?p.toNonIndexed():p));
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
  let savedMode="high";try{savedMode=localStorage.getItem("prumo.graphics")||"high";}catch{}
  /* Eco desliga o antialias já na criação (trocar depois vale ao reabrir,
     o contexto WebGL não muda de atributo) e a sombra suave no resize. */
  renderer=new THREE.WebGLRenderer({canvas,antialias:savedMode!=="eco",alpha:true,powerPreference:"high-performance"});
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
  const mob=Math.min(innerWidth,innerHeight)<600;
  sun.shadow.mapSize.set(mob?1024:1536,mob?1024:1536);
  const sc=sun.shadow.camera;sc.left=-14;sc.right=14;sc.top=14;sc.bottom=-14;sc.near=1;sc.far=80;
  sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;sun.shadow.radius=3;
  scene.add(sun);scene.add(sun.target);
  tagLayer=document.createElement("div");tagLayer.id="s3tags";
  tagLayer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:11;overflow:hidden";
  canvas.after(tagLayer);
  buildTextures();
  buildWorld();
  const mode=document.getElementById("graphicsMode");
  if(mode){
    try{const saved=localStorage.getItem("prumo.graphics");
      if(Object.hasOwn(PIXELS,saved))mode.value=saved;
    }catch{}
    mode.onchange=()=>{
      try{localStorage.setItem("prumo.graphics",mode.value);}catch{}
      resize();
    };
    document.getElementById("graphicsPanel").hidden=false;
  }
  window.addEventListener("resize",resize);resize();
  gestures();
}
// Orçamento por quadro. A opção alta mantém a resolução física em telas 1,5K.
const PIXELS={high:3800000,balanced:2100000,eco:1150000};
function resize(){
  const r=stage.getBoundingClientRect();W.w=Math.max(1,r.width);W.h=Math.max(1,r.height);
  const mode=document.getElementById("graphicsMode")?.value||"high";
  const dpr=Math.min(2,window.devicePixelRatio||1,Math.sqrt(PIXELS[mode]/(W.w*W.h)),
    mode==="eco"?1.65:Infinity,renderer.capabilities.maxTextureSize/Math.max(W.w,W.h));
  renderer.setDrawingBufferSize(W.w,W.h,dpr);
  if(resize._mode!==mode){
    resize._mode=mode;
    const eco=mode==="eco";
    renderer.shadowMap.type=eco?THREE.PCFShadowMap:THREE.PCFSoftShadowMap;
    const mob=Math.min(innerWidth,innerHeight)<600,shadowPx=eco?512:(mob?1024:1536);
    if(sun.shadow.mapSize.x!==shadowPx){sun.shadow.mapSize.set(shadowPx,shadowPx);
      if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null;}}
    scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});
  }
  const info=document.getElementById("graphicsInfo");
  if(info)info.textContent=canvas.width+" × "+canvas.height+" px · "+(mode==="eco"
    ?"Eco: sem sombra suave; o antialias desligado vale ao reabrir o jogo."
    :"Se travar, reduza a resolução.");
  camera.aspect=W.w/W.h;camera.updateProjectionMatrix();CAMF.ready=false;
  if(measureChrome)measureChrome();
}

/* ---------- câmera que enquadra o canteiro entre o HUD e o dock ---------- */
const CAMF={dist:40,ox:0,oy:0,ready:false};
/* gestos: arrastar move, pinça/roda aproxima, dois toques volta */
const USER={yaw:0,yawT:0,zoom:1,zoomT:1,px:0,pz:0,pxT:0,pzT:0};
// A rua de cada contrato tem um ponto de vista inicial. O arrasto usa o mesmo eixo.
const streetAngles={"passo-fundo":.25,lisboa:-.18,hudson:.32,manaus:-.09,sapporo:.18,dubai:.27};
function streetAngle(){return streetAngles[G.prumoCityArt()]??-.18;}
function clampUser(){USER.yawT=Math.max(-.75-streetAngle(),Math.min(.66-streetAngle(),USER.yawT));USER.zoomT=Math.max(.38,Math.min(1,USER.zoomT));
  const lim=(1-USER.zoomT)*9+.4;USER.pxT=Math.max(-lim,Math.min(lim,USER.pxT));USER.pzT=Math.max(-lim*.6,Math.min(lim*.6,USER.pzT));}
function gestures(){
  const pts=new Map();let last=null,pinch0=null,moved=0,lastTap=0;
  canvas.style.touchAction="none";
  const worldPerPx=()=>2*CAMF.dist*USER.zoom*Math.tan(camera.fov*Math.PI/360)/W.h;
  canvas.addEventListener("pointerdown",e=>{if(S.decisionOpen)return;canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;
    if(pts.size===2){const [a,b]=[...pts.values()];pinch0={d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),z:USER.zoomT,a:Math.atan2(b.y-a.y,b.x-a.x),yaw:USER.yawT};}});
  canvas.addEventListener("pointermove",e=>{if(S.decisionOpen||!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size>=2&&pinch0){const [a,b]=[...pts.values()];const d=Math.hypot(a.x-b.x,a.y-b.y);USER.zoomT=pinch0.z*pinch0.d/Math.max(20,d);
      const delta=Math.atan2(Math.sin(Math.atan2(b.y-a.y,b.x-a.x)-pinch0.a),Math.cos(Math.atan2(b.y-a.y,b.x-a.x)-pinch0.a));
      /* dead-zone de yaw: pinçar reto (<5°) não gira a rua sem querer */
      const dead=.087,turn=Math.abs(delta)<=dead?0:delta-Math.sign(delta)*dead;
      USER.yawT=pinch0.yaw+turn;clampUser();return;}
    if(e.shiftKey||e.buttons===2){USER.yawT-=dx*.006;clampUser();return;}
    const k=worldPerPx(),a=USER.yaw+streetAngle();
    USER.pxT-=k*(dx*Math.cos(a)+dy*1.35*Math.sin(a));
    USER.pzT-=k*(dy*1.35*Math.cos(a)-dx*Math.sin(a));clampUser();});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch0=null;
    if(!S.decisionOpen&&moved<6&&e.type==="pointerup"){const now=performance.now();if(now-lastTap<320){USER.zoomT=1;USER.pxT=USER.pzT=USER.yawT=0;}lastTap=now;}};
  canvas.addEventListener("pointerup",up);canvas.addEventListener("pointercancel",up);
  canvas.addEventListener("contextmenu",e=>e.preventDefault());
  canvas.addEventListener("wheel",e=>{if(S.decisionOpen)return;e.preventDefault();USER.zoomT*=Math.exp(e.deltaY*.0012);clampUser();},{passive:false});
}
const CAM_DIR=new THREE.Vector3(-.18,.81,1).normalize();
const _v=new THREE.Vector3();
function fitCamera(dt){
  if(CAMF.floors!==FLOORS){
    USER.yaw=USER.yawT=USER.px=USER.pxT=USER.pz=USER.pzT=0;
    USER.zoom=USER.zoomT=1;
  }
  USER.yaw=lerp(USER.yaw,USER.yawT,1-Math.exp(-dt*11));
  CAM_DIR.set(0,.8,1).normalize().applyAxisAngle(_up,USER.yaw+streetAngle());
  const dbg=window.PRUMO3D_VIEW;
  if(dbg){camera.clearViewOffset();camera.position.set(...dbg.pos);camera.lookAt(...dbg.at);camera.updateMatrixWorld();return;}
  // Ajusta imediatamente ao trocar de projeto ou visualizar a obra pronta.
  const built=builtFloors();
  if(CAMF.floors!==FLOORS||Math.abs(built-CAMF.built)>1)CAMF.ready=false;
  CAMF.floors=FLOORS;CAMF.built=built;
  const H=craneHeight();
  const pts=[[.4,0,4.6],[15.0,0,4.6],[.4,0,12.3],[15.0,0,12.3],[CRANE.x,H+1.9,CRANE.z],
    [CRANE.x-2.2,H+1.0,CRANE.z],[CRANE.x+2.2,H+1.0,CRANE.z],[BLD.x0,builtFloors()*FH+1,BLD.z1]];
  const target=new THREE.Vector3(7.6,1.6,8.2);
  const top=(HUD_B||110)+(FLOORS>3?38:6),bot=DOCK_T||W.h-150,band=Math.max(120,bot-top);
  camera.clearViewOffset();
  const bbox=d=>{
    camera.position.copy(target).addScaledVector(CAM_DIR,d);camera.lookAt(target);camera.updateMatrixWorld();
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    pts.forEach(p=>{_v.set(p[0],p[1],p[2]).project(camera);x0=Math.min(x0,_v.x);x1=Math.max(x1,_v.x);y0=Math.min(y0,_v.y);y1=Math.max(y1,_v.y);});
    return{x0,x1,y0,y1};
  };
  let lo=8,hi=220;
  for(let i=0;i<12;i++){const m=(lo+hi)/2,b=bbox(m);
    const wpx=(b.x1-b.x0)/2*W.w,hpx=(b.y1-b.y0)/2*W.h;
    if(wpx<=W.w*.90&&hpx<=band*.97)hi=m;else lo=m;}
  const b=bbox(hi);
  const cx=(b.x0+b.x1)/2,cy=(b.y0+b.y1)/2;
  const ox=cx*W.w/2-W.w*(streetAngle()>0 ? .007 : .035),oy=((1-cy)/2*W.h)-(top+band/2);
  if(!CAMF.ready){CAMF.dist=hi;CAMF.ox=ox;CAMF.oy=oy;CAMF.ready=true;}
  else{const k=Math.min(1,dt*1.6);CAMF.dist=lerp(CAMF.dist,hi,k);CAMF.ox=lerp(CAMF.ox,ox,k);CAMF.oy=lerp(CAMF.oy,oy,k);}
  const U=USER;U.zoom=lerp(U.zoom,U.zoomT,Math.min(1,dt*10));U.px=lerp(U.px,U.pxT,Math.min(1,dt*10));U.pz=lerp(U.pz,U.pzT,Math.min(1,dt*10));
  const tg2=target.clone();tg2.x+=U.px;tg2.z+=U.pz;
  camera.position.copy(tg2).addScaledVector(CAM_DIR,CAMF.dist*U.zoom);camera.lookAt(tg2);
  camera.setViewOffset(W.w,W.h,CAMF.ox,CAMF.oy*U.zoom+(1-U.zoom)*0,W.w,W.h);
  scene.fog.near=CAMF.dist+3;scene.fog.far=CAMF.dist+22;camera.far=CAMF.dist+120;camera.updateProjectionMatrix();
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
// Uma única imagem decodificada por cidade. O bairro geométrico cobre falhas de carga.
const winterMaterials=new WeakMap();
const snowCover={value:0};
function winterSurface(base){
  if(winterMaterials.has(base))return winterMaterials.get(base);
  const m=base.clone();
  winterMaterials.set(base,m);
  m.onBeforeCompile=shader=>{
    shader.uniforms.prumoSnow=snowCover;
    shader.fragmentShader="uniform float prumoSnow;\n"+shader.fragmentShader.replace("#include <normal_fragment_maps>",
      `#include <normal_fragment_maps>
       float slope=dot(normal,viewMatrix[1].xyz);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.91,1.),prumoSnow*smoothstep(.05,.58,slope));`);
  };
  return m;
}
// Usa o mesmo céu que aparece atrás da obra. A amostra é feita uma vez por
// cidade, sem renderizar a cena novamente nem manter uma segunda imagem grande.
function reflectCity(img){
  const c=document.createElement("canvas");c.width=256;c.height=256;
  const ctx=c.getContext("2d");
  ctx.drawImage(TEX.skyFallback,0,0);
  if(img){
    ctx.globalAlpha=.57;
    ctx.drawImage(img,img.naturalWidth*.16,img.naturalHeight*.07,img.naturalWidth*.65,img.naturalHeight*.72,0,0,256,256);
    // Imagens file:// podem ser opacas ao WebGL. Preserve o reflexo procedural.
    try{ctx.getImageData(0,0,1,1);}catch{return;}
  }
  TEX.glass.image=c;TEX.glass.needsUpdate=true;
}
const finishes={
  3:["#f4dbba","#b96646","#805237"],
  4:["#fff4d8","#23666a","#b45031"],
  5:["#efd5b8","#884934","#333f48"],
  6:["#fff0c9","#35796e","#498575"],
  7:["#f2ebe2","#795040","#673e35"],
  12:["#f1d8a7","#ccab6c","#2c5866"]
};
// Pontos de referência no panorama original, antes do espelhamento.
// Uma única camada estática, desenhada ao anoitecer. Sem leitura dos pixels
// externos e sem adicionar luzes, malhas ou chamadas ao WebGL.
function nightCity(slug,img){
  const lights=document.createElement("canvas");
  lights.width=920;lights.height=518;lights.setAttribute("aria-hidden","true");
  lights.style.cssText="position:absolute;pointer-events:none;max-width:none;z-index:auto";
  lights.style.transform=img.style.transform;
  const c=lights.getContext("2d");
  c.scale(2,2);
  const glow=(x,y,r,color)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,"rgba(255,158,75,0)");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  };
  const lamp=(x,y,color="#ffe7a8")=>{
    glow(x,y,3,"rgba(255,195,85,.54)");
    c.fillStyle=color;c.fillRect(x-.52,y-.43,1.04,.86);
  };
  // x, y, colunas, andares, distância entre vãos e entre pisos
  const blocks={
    "passo-fundo":[[78,161,3,3,3,4],[94,157,7,7,5.6,5.9],[145,174,6,4,5,6],[182,175,5,5,4,5],[195,156,3,4,3,4],[247,147,6,7,4,4.6],[274,168,5,5,4,5],[303,155,3,4,4,4],[329,142,4,5,4,4],[386,141,4,4,4,4]],
    lisboa:[[161,180,5,3,3,4],[188,185,3,3,4,5],[209,183,5,4,4,6],[240,186,3,4,5,6],[260,174,4,3,4,4],[298,171,7,3,4,6],[318,176,3,3,4,6],[362,182,4,4,5,6],[388,180,7,4,5,7],[405,141,5,3,5,6],[263,211,8,4,6,8],[116,202,3,2,5,6]],
    hudson:[[2,148,5,8],[27,123,3,17],[50,124,3,12],[70,117,3,13],[83,128,3,14],[101,100,6,20],[105,81,3,6],[128,125,2,9],[150,120,4,12],[169,127,3,14],[190,119,2,15],[199,151,4,7],[215,127,2,12],[243,125,3,11],[259,118,2,9],[268,139,2,10],[288,130,2,11],[298,144,2,7]],
    manaus:[[16,153,4,3],[66,140,2,3],[86,158,8,4,4,5],[118,158,3,3,4,5],[147,151,3,2],[195,173,5,3],[222,175,4,3],[268,195,4,3],[322,211,4,3],[106,200,4,3],[163,204,5,3],[224,211,5,3]],
    sapporo:[[11,160,2,6],[36,125,4,14],[61,151,3,7],[120,165,2,4],[152,169,4,5],[184,161,4,6],[213,165,3,5],[236,175,4,3],[257,155,4,8],[283,167,5,5],[319,172,6,4],[354,150,3,9],[399,174,6,4]],
    dubai:[[10,134,3,9],[30,126,2,11],[40,139,4,11],[53,135,2,10],[80,121,3,9],[110,91,3,19],[113,58,1,9],[137,137,3,6],[166,114,2,11],[190,113,2,16],[206,116,2,9],[237,127,3,5],[263,121,2,6],[296,118,2,7],[313,129,2,4],[380,170,5,4],[416,164,5,4]]
  };
  for(const [x,y,cols,rows,dx=3,dy=3] of blocks[slug]||[]){
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=hash(x*31+y*13+j*19+i);
      if(k<.66)continue;
      c.fillStyle=k>.94?"#bde5ff":k>.77?"#ffe4a6":"#ffac50";
      c.globalAlpha=.42+k*.43;c.fillRect(x+i*dx,y+j*dy,dx*.43,dy*.42);
    }
  }
  c.globalAlpha=1;
  if(slug==="hudson"||slug==="dubai"){
    const ny=slug==="hudson";
    lamp(ny?110:113,ny?58:40,"#ff7150");
    for(let i=0;i<42;i++){
      const x=i*8+(ny?3:1),y=ny?179-x*.026:204-x*.18;
      if(!ny&&x>270)break;
      lamp(x,y);
      for(let j=0;j<9;j++){
        c.fillStyle="rgba(255,197,111,"+(.42*(1-j/9))+")";
        c.fillRect(x-1+hash(i*9+j),y+1+j*.83,1+hash(i*j)*2,.43);
      }
    }
    if(ny)for(let x=316;x<460;x+=5)lamp(x,152+(x-316)*.11);
  }
  if(slug==="lisboa")for(let x=0;x<165;x+=6)lamp(x,138-x*.018);
  if(slug==="manaus")for(let x=144;x<236;x+=6)lamp(x,124+(x-144)*.052);
  if(slug==="sapporo")for(const y of [82,105,112,144,171])lamp(96,y,"#ff7454");
  img.after(lights);
  return lights;
}
function cityView(night,warm){
  snowCover.value=S.snowing?1:0;
  const slug=G.prumoCityArt();
  if(!slug){dyn.lights?.remove();dyn.lights=null;dyn.view?.remove();dyn.view=null;dyn.slug=null;dyn.far.visible=true;return;}
  if(dyn.slug!==slug){
    dyn.slug=slug;reflectCity(null);district(slug);
    dyn.far.visible=true;
    dyn.lights?.remove();dyn.lights=null;dyn.view?.remove();
    const img=dyn.view=new Image();
    img.alt="";img.hidden=true;img.className="prumo-horizon";
    img.style.cssText="position:absolute;pointer-events:none;max-width:none;mask-image:linear-gradient(transparent,rgba(0,0,0,.12) 6%,rgba(0,0,0,.87) 21%,#000 28%);";
    img.onload=()=>{
      if(dyn.view!==img)return;
      reflectCity(img);img.hidden=false;dyn.far.visible=false;frame.freeze=null;
    };
    // A coluna esquerda é ocupada pelos comandos da obra.
    if(["dubai","hudson","lisboa","manaus"].includes(slug))img.style.transform="scaleX(-1)";
    canvas.before(img);
    const path="arte/cenario/"+slug+".webp";
    img.src=G.PRUMO_SCENERY?.[path]||path;
  }
  const horizon=project(7.6,0,-6.6)[1];
  const width=Math.round(Math.max(W.w*1.22,W.h*.69)),height=Math.round(width*9/16);
  const bottom=Math.max(height*.62,horizon+height*(slug==="dubai" ? .29 : slug==="hudson" ? .24 : .19));
  const x=Math.round((W.w-width)*(slug==="lisboa" ? .03 : .5)+Math.sin(USER.yaw)*(width-W.w)*.46-USER.px*1.5);
  const el=dyn.view;
  if(night>.08&&!el.hidden&&!dyn.lights)dyn.lights=nightCity(slug,el);
  const left=Math.min(0,Math.max(W.w-width,x)),top=Math.round(bottom-height);
  const bounds=width+"/"+height+"/"+left+"/"+top;
  if(el._bounds!==bounds||dyn.lights&&dyn.lights._bounds!==bounds){
    for(const layer of [el,dyn.lights])if(layer){
      layer._bounds=bounds;
      Object.assign(layer.style,{width:width+"px",height:height+"px",left:left+"px",top:top+"px"});
    }
  }
  if(dyn.lights){
    const power=Math.round(Math.max(0,night-.1)*(S.raining?.69:.97)*40)/40;
    if(dyn.lights._power!==power){dyn.lights._power=power;dyn.lights.style.opacity=String(power);}
  }
  const sig=Math.round(night*25)+"/"+Math.round(warm*20)+"/"+(S.raining?1:0);
  if(el._sig!==sig){el._sig=sig;
    el.style.opacity=String(.95-night*.64-(S.raining ? .12 : 0));
    el.style.filter="sepia("+Math.round(warm*35)+"%) brightness("+Math.round(100-night*48)+"%)";
  }
}
function buildWorld(){

  /* chão: gramado, lote de terra, calçadas e rua */
  dyn.grassMat=mat("#ffffff",{map:TEX.grass,r:.95});
  dyn.dirtMat=mat("#ffffff",{map:TEX.dirt,r:.96});
  dyn.asphaltMat=mat("#ffffff",{map:TEX.asphalt,r:.88});
  dyn.far=new THREE.Group();scene.add(dyn.far);
  dyn.far.add(plane(-60,80,-40,-6.6,dyn.grassMat,-.02,16));
  // A borda do terreno se dissolve no panorama em vez de formar um corte reto.
  plane(-60,80,-1,40,dyn.grassMat,-.02,8);
  dyn.bank=dyn.grassMat.clone();dyn.bank.transparent=true;dyn.bank.depthWrite=false;
  const shore=plane(-60,80,-6.6,-1,dyn.bank,-.02,8);
  const geo=shore.geometry;
  geo.setAttribute("color",new THREE.Float32BufferAttribute([1,1,1,0, 1,1,1,0, 1,1,1,1, 1,1,1,1],4));
  dyn.bank.vertexColors=true;shore.renderOrder=-3;
  plane(-6,26,3.9,10.5,dyn.dirtMat,0,5.5);
  const walkMat=mat("#ffffff",{map:TEX.walk,r:.9});
  for(const [a,b] of [[-60,9.8],[12.04,12.47],[14.6,80]]){
    B(scene,a,b,0,.07,10.5,10.95,walkMat,{cast:false});
    B(scene,a,b,0,.09,10.93,10.99,mat("#c9c3b5"),{cast:false});
  }
  plane(-60,80,10.99,12.25,dyn.asphaltMat,.0,3);
  B(scene,-60,80,0,.09,12.21,12.27,mat("#c9c3b5"),{cast:false});
  B(scene,-60,80,0,.07,12.25,13.3,walkMat,{cast:false});
  plane(-60,80,12.25,13.3,walkMat,.075,2.2);
  /* faixa central tracejada */
  const dash=[];for(let x=-30;x<45;x+=1.0){const g=new THREE.PlaneGeometry(.55,.07);g.rotateX(-Math.PI/2);g.translate(x,.012,11.6);dash.push(g);}
  scene.add(M(mergeGeometries(dash),mat("#f4eedb",{r:.6}),false,true));
  /* rebaixo de guia nos portões */
  [[9.8,12.04],[12.47,14.6]].forEach(([a,b])=>plane(a,b,10.5,10.99,walkMat,0));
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
  dyn.roots=[];backdrop();neighborhood();contactShadows();
  fence();
  lamps();
  props();
  depot();
  crane();
  dyn.building=new THREE.Group();scene.add(dyn.building);
  dyn.floorGroups=[];dyn.floorSig=[];
  for(let i=0;i<Math.max(...PROJECTS.map(p=>p.floors));i++){const g=new THREE.Group();dyn.building.add(g);dyn.floorGroups.push(g);dyn.floorSig.push("");}
  B(dyn.building,BLD.x0-.25,BLD.x1+.25,0,.22,BLD.z0-.2,BLD.z1+.25,mat("#c7bdae",{r:.9,map:TEX.concrete}));
  dyn.roof=new THREE.Group();dyn.building.add(dyn.roof);
  dyn.scaffold=new THREE.Group();scene.add(dyn.scaffold);dyn.scaffoldSig="";
  dyn.highlights=[0,1,2].map(i=>{const g=new THREE.PlaneGeometry(1,1);const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:["#ffc531","#ff8a3d","#37c978"][i],transparent:true,opacity:.1,depthWrite:false}));m.visible=false;scene.add(m);return m;});
  dyn.gourmet=new THREE.Group();scene.add(dyn.gourmet);dyn.gourmetSig="";
  dyn.trucks=new Map();dyn.pool={concreto:[],blocos:[],ferro:[]};dyn.hoist=makeHoist();
  batchRigid(scene,[dyn.siloLevel,...dyn.highlights,...lampLights.map(l=>l.bulb)]);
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
/* O fundo e a praça usam a mesma projeção do canteiro. */
function neighborhood(){
  const white=mat("#e6e0cd"),blue=mat("#526a79");

  for(let i=0;i<15;i++){
    const x=-14+3.4*i,z=-9-hash(i+74)*4,w=1.7+hash(i+33)*1.37,h=2.5+hash(i+51)*6;
    B(dyn.far,x,x+w,0,h,z,z+2.35,dyn.cityMat,{cast:false});
    B(dyn.far,x-.04,x+w+.04,h,h+.14,z-.05,z+2.4,white,{cast:false});
    B(dyn.far,x+.34,x+w*.7,h,h+.45,z+.32,z+1.32,blue,{cast:false});
    for(let y=.8;y<h-.16;y+=1.12)B(dyn.far,x,x+w,y,y+.065,z+2.34,z+2.48,white,{cast:false});
  }
  batchRigid(dyn.far);
  // Faixa de pedestres e ciclovia fora da rota de entrada.
  for(let i=0;i<6;i++)plane(4+i*.21,4.12+i*.21,11.03,12.16,white,.014);

  const badge=canvasTex(512,128,(g,w,h)=>{
    g.fillStyle="#142c42";g.fillRect(0,0,w,h);
    g.fillStyle="#ff792a";g.fillRect(0,0,21,h);
    g.fillStyle="#fff3d5";g.font="900 68px sans-serif";g.textAlign="center";g.fillText("PRUMO",w/2,89);
    for(let x of [52,460]){g.fillStyle="#f9b72f";g.beginPath();g.moveTo(x,32);g.lineTo(x+18,64);g.lineTo(x,98);g.lineTo(x-18,64);g.fill();}
  });
  const plaque=M(new THREE.PlaneGeometry(2.54,.64),mat("#ffffff",{map:badge}),false,true);
  plaque.position.set(3,1,10.55);scene.add(plaque);
  for(let i=0;i<3;i++){
    const stripe=M(new THREE.CylinderGeometry(.631,.631,.085,24,1,true),mat(i===1?"#f8c142":"#f26720"));
    stripe.position.set(DEPOT.silo.x,2.49+i*.09,DEPOT.silo.z);scene.add(stripe);
  }
}
function backdrop(){
  /* morros ao longe */
  const hillM=mat("#7fa673",{flat:true,r:1});
  [[-30,-34,18,6],[-4,-40,24,8],[22,-36,20,6.5],[46,-38,22,7]].forEach(([x,z,r,h],i)=>{
    const g=new THREE.SphereGeometry(r,10,6,0,TAU,0,Math.PI/2);g.scale(1,h/r,.6);jitter(g,i*9,.6);
    const m=M(g,hillM,false,false);m.position.set(x,-.1,z);dyn.far.add(m);});
  /* vizinhança: rua de trás e casas baixas (janelas acendem à noite) */
  dyn.homeWindow=mat("#6998ac",{map:TEX.glass,e:"#ffbf59",ei:0});
  dyn.cityMat=new THREE.MeshStandardMaterial({color:"#ffffff",map:TEX.cityDay,roughness:.85,emissive:"#ffffff",emissiveMap:TEX.cityNight,emissiveIntensity:0});
  /* árvores atrás do lote e nas laterais */
  const treeM=winterSurface(mat("#ffffff",{vc:true,r:.9}));
  const spots=[];
  [[-1.6,6.0],[-2.4,8.2],[-1.2,9.3],[17.4,5.2],[16.6,7.4],[18.2,9.1],[-3.4,13.9],[21.5,13.9]].forEach(([x,z],i)=>spots.push([x,z,i%4===1]));
  spots.forEach(([x,z,con],i)=>{const t=M(treeGeo(i*19+3,con),treeM,true,true);const s=.7+hash(i*7)*.46;t.scale.set(s,s,s);t.position.set(x,0,z);t.rotation.y=hash(i)*TAU;dyn.roots.push([x,z,s]);scene.add(t);});
}
function palm(group,x,z,seed){
  const top=1.98+hash(seed)*.65;
  const bark=mat("#927252");
  group.add(M(rodGeo([x,0,z],[x+.19,top,z],.069,8),bark));
  const fronds=[];
  for(let i=0;i<13;i++){
    const g=new THREE.PlaneGeometry(1,1,2,9),p=g.attributes.position;
    const ang=i*2.4+seed,len=.82+hash(i+seed)*.46;
    for(let j=0;j<p.count;j++){
      const t=.5+p.getY(j),s=p.getX(j)*Math.sin(t*Math.PI)*.34;
      const dist=t*len;
      p.setXYZ(j,x+.19+Math.cos(ang)*dist-Math.sin(ang)*s,
        top+Math.sin(t*Math.PI)*.36-t*(i%3)*.23-Math.abs(s)*.64,z+Math.sin(ang)*dist+Math.cos(ang)*s);
    }
    g.computeVertexNormals();paint(g,i%2?"#74934d":"#558149",.49);fronds.push(g);
  }
  group.add(M(mergeGeometries(fronds),mat("#ffffff",{vc:true,ds:true})));
}
// Coordenadas dos lotes vizinhos em metros: centro X/Z, largura, pisos, rotação.
const lots={
  "passo-fundo":[[-3,-1,2,2,-.2],[2,.45,2.7,1,-.24],[5,-2,2,2,.12],[13.9,-1.55,2.25,1,.28],[17,1,2,1,.1]],
  lisboa:[[-1,-2,2,2,.2],[1.3,-1.55,2.1,3,-.2],[3.6,-1.1,2,2,-.2],[5.8,-.62,2,3,-.2],[8,-.18,1.97,2,-.2],[15.3,-2,2.4,2,.5],[17.6,-3.1,2.3,3,.5]],
  hudson:[[-3,-2,3,5,0],[.3,-2,3.3,3,0],[3.8,-2,3.6,4,0],[12.6,-1,3.4,2,.15],[16.1,-1.5,3.35,4,.15],[19.5,-2,3.2,3,.15]],
  manaus:[[-2,-2,2.3,2,0],[1,-1,2,1,-.3],[14,.2,2.65,2,.24],[17,-.6,2.9,1,.24]],
  sapporo:[[-1,-1,2,2,.24],[1.7,-1.9,2,1,.24],[6.7,-2,2.35,1,-.06],[11,1,2.6,1,-.33],[14.7,-2,2.8,2,.2],[19,-1.6,2,2,.2]],
  dubai:[[-3,-1,3,2,0],[1,-2.6,3.2,3,.2],[16,-1,4,2,-.25],[20,0,3,1,-.25]]
};
function landscape(group,slug){
  const stone=mat("#e8d7bb",{map:TEX.paving}),cream=mat("#f3e2bd"),iron=mat("#475862");
  const wood=mat("#b47b4c"),leaf=winterSurface(mat("#ffffff",{vc:true}));
  function strip(x,z,w,d,m,angle=0,y=.028){
    const geo=new THREE.PlaneGeometry(w,d);geo.rotateX(-Math.PI/2);
    scaleUV(geo,w/2.5,d/2.5);geo.rotateY(angle);geo.translate(x,y,z);
    group.add(M(geo,m,false,true));
  }
  function grove(points,pine=false){
    points.forEach(([x,z,s],i)=>{
      const m=M(treeGeo(23+i*13,pine),leaf);m.scale.setScalar(s);m.position.set(x,0,z);group.add(m);
    });
  }
  function walk(z,w,angle=0,m=stone){strip(7,z,44,w,m,angle);}
  function rail(z){
    const bars=[];
    for(let x=-6;x<=22;x+=1.4)bars.push([[x,0,z],[x,.56,z]]);
    for(const y of [.29,.55])bars.push([[-6,y,z],[22,y,z]]);
    group.add(M(rods(bars,.03,5),iron));
  }
  function water(z,depth,color){
    strip(7,z,52,depth,mat(color,{map:TEX.water,r:.38}),0,.044);
    for(const edge of [z-depth/2,z+depth/2])B(group,-18,32,0,.13,edge-.075,edge+.075,cream);
  }
  function boat(x,z,color){
    const hull=new THREE.SphereGeometry(1,16,6,0,TAU,Math.PI/2,Math.PI/2);
    hull.scale(1.35,.37,.46);hull.translate(x,.32,z);group.add(M(hull,mat(color)));
    B(group,x-.78,x+.78,.29,.36,z-.31,z+.31,cream);
    B(group,x-.52,x+.45,.36,.67,z-.26,z+.26,dyn.homeWindow);
    B(group,x-.58,x+.52,.67,.74,z-.31,z+.31,cream);
  }
  function araucaria(x,z,s){
    const top=s*2.45;
    group.add(cylY(.044*s,.098*s,top,8,wood,x,0,z));
    const branches=[];
    for(let i=0;i<11;i++){
      const a=i*2.4,r=(i<7 ? .86 : .42)*s;
      const end=[x+r*Math.cos(a),top+(i<7?-.34:.04)*s,z+r*Math.sin(a)];
      branches.push([[x,top-s*(i<7 ? .89 : .42),z],end]);
      const g=new THREE.SphereGeometry(.49*s,8,5);g.scale(1,.53,1);
      paint(g,i%2?"#587740":"#45643c",.59);g.translate(...end);group.add(M(g,leaf));
    }
    group.add(M(rods(branches,.043*s,5),wood));
  }
  switch(slug){
    case "passo-fundo":
      walk(1.9,1.12,-.09);
      grove([[-1,2,1],[3.8,3,.8],[6.6,.4,1],[10.4,-1,1.4],[13.1,2,.86],[16,3,1.1]]);
      for(const t of [[.6,-2,1.35],[9,1,1.24],[15.9,-1,1.65],[2.4,17.8,1],[11.4,18,1.13]])araucaria(...t);
      walk(16.9,1.25,.18);walk(18.7,1,-.16);
      grove([[.4,15.5,1.12],[5.1,15,1],[8.9,18,.76],[14,16,.94]]);
      bench(group,6.3,15.8,1.48);bench(group,12.5,15.15,1.48);
      break;
    case "lisboa":
      walk(1.98,1.46,-.14);
      strip(11.65,-.75,3.9,7.2,stone,.36);
      for(let j=0;j<3;j++)grove([[10.3+j*1.55,2.85-j*.7,.72]],true);
      walk(15.4,4.3);rail(16.65);water(20.2,6.45,"#548fa6");
      for(let i=0;i<8;i++)strip(1+i*2,14.9,1.05,1.05,iron,Math.PI/4,.046);
      for(const x of [1,7,13])bench(group,x,15.98,1.36);
      boat(11.5,18.5,"#a84935");boat(3.5,19.2,"#405d76");
      break;
    case "hudson":
      walk(1.4,3.9);strip(7,1.53,44,2.14,dyn.asphaltMat,0,.032);
      strip(8.13,-.9,2.55,6.8,dyn.asphaltMat,0,.035);
      for(let i=0;i<9;i++)strip(6.9+i*.31,.48,.17,.84,cream,0,.053);
      for(const x of [1,4.4,11.3,15.3])grove([[x,3.1,.98]]);
      for(const x of [3.9,16.3]){
        const h=3.1,z=x<5?-2:-1.5;
        for(const a of [-.35,.35])group.add(cylY(.035,.035,.67,6,iron,x+a,h,z));
        group.add(cylY(.57,.57,.88,14,wood,x,h+.64,z));
        group.add(cylY(.03,.66,.38,14,iron,x,h+1.52,z));
      }
      walk(17,7.5);rail(16.08);water(20.3,8,"#547986");
      for(const x of [2.1,11.2]){
        for(let j=0;j<14;j++)B(group,x,x+2.36,.11,.18,16.28+j*.31,16.56+j*.31,wood);
        for(const a of [x,x+2.34])for(const z of [16.6,18.5,20.45])group.add(cylY(.11,.12,.65,8,iron,a,0,z));
      }
      for(let x=-2;x<21;x+=3.6){bench(group,x,15.33,1.36);grove([[x+2.22,14.53,1.05]]);}
      break;
    case "manaus":
      strip(7,-.7,10,6,mat("#799289",{map:TEX.water}),0,.04);
      for(let j=0;j<2;j++)strip(4.2+j*6,1.17,1.25,4.5,wood,0,.078);
      boat(7,-.5,"#226789");
      grove([[.3,1,1.71],[2.1,1.9,1.33],[3.3,3,1],[11.6,2.8,1.4],[12.9,1.4,1.23],[16,3,1.43]]);
      for(const x of [1,4.7,11.6,15.2])palm(group,x,2.62,x);
      walk(15.96,1.24,-.09);
      for(let i=0;i<14;i++){
        const x=-3+i*1.63,z=17.45+hash(i)*1.68;
        if(i%3===0)palm(group,x,z,i);else grove([[x,z,.77+hash(2*i)*.75]]);
      }
      break;
    case "sapporo":
      walk(1.92,1.38,.085);
      for(const x of [-1,3.4,4.57,5.42,8.6,13.36,16.4])grove([[x,hash(x)*2,.84+hash(19*x)*.89]],true);
      walk(16.7,1.4,-.21,mat("#d4dfeb",{map:TEX.paving}));
      for(let i=0;i<15;i++){
        const x=-5+1.79*i;
        grove([[x,15.5+hash(i*4)*3.2,.72+hash(i)*.73]],true);
      }
      for(let x=1;x<=16;x+=4){
        group.add(cylY(.096,.15,.72,6,iron,x,0,14.2));
        B(group,x-.19,x+.19,.72,1.07,14,14.4,dyn.homeWindow);
        group.add(cylY(.04,.37,.22,4,mat("#e1edf0"),x,1.07,14.2));
      }
      break;
    case "dubai":
      walk(.45,6.76);water(.28,2.45,"#54b7bb");
      for(const x of [1.3,12.6]){
        strip(x,.2,1.9,3.75,cream,0,.17);
        for(const d of [-1,1])B(group,x+d-.06,x+d+.06,.15,.41,-1.54,2,cream);
      }
      walk(17.2,7.73);water(18.92,3.78,"#4099b1");
      for(let i=0;i<8;i++){
        const x=-3.1+i*3.13;
        palm(group,x,2.85,2*i);palm(group,x,15.65,i);
        group.add(cylY(.52,.56,.23,16,cream,x,0,15.65));
      }
      break;
  }
}
// O bairro é reconstruído só na troca de contrato. A luz nas janelas é compartilhada.
function district(slug){
  if(dyn.district){
    scene.remove(dyn.district);
    dyn.district.traverse(o=>o.geometry?.dispose());
  }
  const group=dyn.district=new THREE.Group();scene.add(group);
  const metro=slug==="hudson",desert=slug==="dubai",snow=slug==="sapporo";
  const walls={
    "passo-fundo":["#f3d7ab","#d4dcd1","#d8a082","#f6e4c4"],
    lisboa:["#f3cb83","#8bb6c2","#fff3d9","#e9af94"],
    hudson:["#995341","#b16c52","#bca28c","#794b3e"],
    manaus:["#edc579","#bbd7bc","#e5a19b","#f2ddbd"],
    sapporo:["#b1bac1","#c2a894","#e0d2bf","#99aabc"],
    dubai:["#e9c6a0","#f1dfbd","#d4b188","#fff0da"]
  }[slug];
  const trimBy={"passo-fundo":"#8a6a4a",lisboa:"#3f6f9f",manaus:"#4a7a52"};
  const trim=mat(metro?"#ccb7a3":trimBy[slug]||"#f7e7ce"),iron=mat("#46515a"),door=mat("#624537");
  const roofsBy={"passo-fundo":["#7a4a32","#8a5a3a","#6e4230"],lisboa:["#d17850","#c25e38","#e08a52"],manaus:["#4a7a52","#5a8a5e","#3e6a48"]};
  const roofs=snow?["#526273","#576978"]:roofsBy[slug]||["#d17850","#aa5337","#cc6745"];
  landscape(group,slug);
  dyn.shadeDistrict(slug);
  lots[slug].forEach(([x,z,w,levels,angle],i)=>{
    const seed=i+10,first=group.children.length;
    const d=metro ? 2.15 : 1.79,flat=metro||desert;
    const h=levels*.73+.12,front=d/2;
    const box=(a,b,c,e,f,j,m)=>B(group,x+a,x+b,c,e,z+f,z+j,m,{cast:false});
    const wall=mat(metro?"#f2d9c8":walls[i%4],{map:metro?TEX.brick:TEX.plaster});
    B(group,x-w/2,x+w/2,0,h,z-front,z+front,wall,{uv:metro?[.76,.36]:[1,1]});
    box(-w/2,w/2,0,.12,front,front+.04,iron);
    box(-w/2-.04,w/2+.04,h-.09,h+.04,-front-.05,front+.08,trim);
    if(metro){
      for(const side of [-1,1]){
        const edge=side*(w/2-.12);
        box(edge-.08,edge+.08,0,h,front,front+.09,wall);
      }
      for(let j=1;j<levels;j++)box(-w/2,w/2,j*.73,j*.73+.052,front,front+.066,trim);
    }
    if(flat){
      box(-w/2,w/2,h+.04,h+.08,-front,front,iron);
      box(-w/2,w/2,h+.08,h+.18,front-.07,front,trim);
      box(-.62,-.19,h+.08,h+.39,-.4,.04,wall);
      box(-.66,-.15,h+.39,h+.43,-.43,.08,trim);
    }else{
      const roof=winterSurface(mat(roofs[i%roofs.length],{map:TEX.tiles}));
      const rise=snow ? .56 : .39,run=front+.12;
      for(const sign of [-1,1]){
        const panel=new THREE.BoxGeometry(w+.18,.085,Math.hypot(run,rise));
        panel.rotateX(sign*Math.atan2(rise,run));
        panel.translate(x,h+.09+rise/2,z+sign*run/2);
        group.add(M(panel,roof));
      }
      const tri=new THREE.Shape();tri.moveTo(-front,0);tri.lineTo(front,0);tri.lineTo(0,rise);tri.closePath();
      const end=new THREE.ExtrudeGeometry(tri,{depth:w,bevelEnabled:false});
      end.rotateY(Math.PI/2);end.translate(x-w/2,h+.04,z);group.add(M(end,wall));
      if(i%3!==0){
        box(.3,.49,h+.23,h+.7,-.23,-.04,wall);
        box(.26,.53,h+.7,h+.77,-.27,0,trim);
      }
      box(-w/2-.08,w/2+.08,h+.02,h+.09,front+.08,front+.14,door);
    }
    for(let f=0;f<levels;f++){
      const y=f*.73;
      for(let j=-1;j<=1;j++){
        const a=j*w*.315,entry=!f&&!j,b=y+(entry ? .04 : .23);
        box(a-.19,a+.19,b-.04,y+.63,front,front+.035,trim);
        box(a-.15,a+.15,b,y+.59,front+.035,front+.055,entry?door:hash(seed+f*17+j*29)<.37?iron:dyn.homeWindow);
        if(!entry){
          box(a-.014,a+.014,b,y+.59,front+.055,front+.067,trim);
          box(a-.205,a+.205,b-.05,b,front+.03,front+.11,trim);
        }
      }
      if(f>0&&(slug==="lisboa"||desert||i%3===1)){
        box(-.67,.67,y+.04,y+.11,front,front+.26,trim);
        box(-.67,.67,y+.31,y+.35,front+.23,front+.26,iron);
        for(let j=-4;j<=4;j++)box(j*.16-.015,j*.16+.015,y+.11,y+.32,front+.23,front+.26,iron);
      }
    }
    const rotation=new THREE.Quaternion().setFromAxisAngle(_up,angle);
    const pivot=new THREE.Vector3(x,0,z);
    for(const mesh of group.children.slice(first)){
      mesh.position.sub(pivot).applyQuaternion(rotation).add(pivot);
      mesh.quaternion.premultiply(rotation);
    }
  });
  batchRigid(group);
}
function contactShadows(){
  // Sombras de contato em uma única camada, sem uma luz por objeto.
  const shade=canvasTex(1024,1024,(g,w,h)=>{
    g.scale(w/32,h/32);g.translate(8,8);
    const patch=(x,z,a,b,opacity)=>{
      g.save();g.translate(x,z);g.scale(a,b);
      const gradient=g.createRadialGradient(0,0,0,0,0,1);
      gradient.addColorStop(0,"rgba(29,26,20,"+opacity+")");
      gradient.addColorStop(.6,"rgba(41,35,28,"+opacity*.55+")");
      gradient.addColorStop(1,"rgba(41,35,28,0)");
      g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
    };
    for(const [x,z,r] of dyn.roots)patch(x,z,r,r*.96,.52);
    for(let x=BLD.x0;x<=BLD.x1;x+=.7)patch(x,BLD.z1,1,.66,.44);
    for(let x=0;x<16;x+=1.25)patch(x,10.35,1,.38,.37);
    patch(DEPOT.silo.x,DEPOT.silo.z,1.28,1.17,.54);
    // Os lotes ficam ao norte do canteiro. Reaproveite a textura e limpe
    // somente essa faixa ao trocar de cidade, sem uma camada por fachada.
    dyn.shadeDistrict=slug=>{
      g.clearRect(-8,-8,32,12);
      for(const [x,z,w,,angle] of lots[slug]){
        g.save();g.translate(x,z);g.rotate(-angle);
        const front=slug==="hudson"?1.075:.895;
        patch(0,0,w*.84,front*1.69,.5);
        for(let i=-w*.46;i<=w*.46;i+=.46)patch(i,front,.62,.34,.38);
        g.restore();
      }
      shade.needsUpdate=true;
    };
  });
  // O norte do mapa é o topo da textura no plano XZ.
  const layer=plane(-8,24,-8,24,new THREE.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),.009);
  layer.renderOrder=-1;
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
  const steel=mat("#e3e7e2",{r:.39,m:.32}),legM=mat("#6b7480",{r:.5,m:.5});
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
  for(let l=0;l<6;l++)for(let b=0;b<9;b++){mtx.makeTranslation((r.x0+r.x1)/2,.588+l*.056,r.z0+.08+b*((r.z1-r.z0-.16)/8)+(l%2)*.03);dyn.rebar.setMatrixAt(k++,mtx);}
  scene.add(dyn.rebar);
  /* paletes de blocos */
  const p=D.pallets;dyn.pallets=[];
  const palM=mat("#9a7a52",{r:.85}),brickM=mat("#ffffff",{map:TEX.brick,r:.85}),wrapM=mat("#ffffff",{map:TEX.wrap,op:.6,r:.2,depthWrite:false});
  for(let rr=0;rr<p.rows;rr++)for(let c=0;c<p.cols;c++){
    const x=p.x0+c*1.2,z=p.z0-.75+rr*.81;
    pallet(scene,x,x+1.0,z,z+.8,palM);
    const stack=new THREE.Group();scene.add(stack);
    B(stack,x+.06,x+.94,.14,.84,z+.05,z+.75,brickM,{uv:[.68,.34]});
    B(stack,x+.04,x+.96,.14,.86,z+.03,z+.77,wrapM,{cast:false});
    const band=mat("#253f46",{r:.49});
    for(const off of [.24,.75]){
      B(stack,x+off-.018,x+off+.018,.14,.87,z+.019,z+.781,band,{cast:false});
    }
    batchRigid(stack);
    stack.userData={r:rr,c,x:x+.5,z:z+.4};dyn.pallets.push(stack);
  }
  /* pilha de içamento perto do guindaste */
  dyn.pallets.sort((a,b)=>(b.userData.r-a.userData.r)||(a.userData.c-b.userData.c));
  dyn.staging=new THREE.Group();scene.add(dyn.staging);
  const st=STAGING;
  dyn.stagingFerro=new THREE.Group();dyn.staging.add(dyn.stagingFerro);
  for(let i=0;i<2;i++)bundle(dyn.stagingFerro,st.x,.037,st.z-.2+i*.42,1.3,10);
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
  const f=floorState(i);const q=v=>v===0?0:v>=1?1:Math.ceil(v*32)/33;
  return FLOORS+"|"+q(f.struct)+"|"+q(f.mason)+"|"+((f.finish??f.insp)>=1?1:0)+"|"+(td.night>.3?1:0);
}
function clearGroup(g){
  for(let i=g.children.length-1;i>=0;i--){const c=g.children[i];g.remove(c);
    c.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
}
function buildFloor(i,td){
  const g=dyn.floorGroups[i];clearGroup(g);
  const f=floorState(i);if(f.struct<=0)return;
  const {x0,x1,z0,z1}=BLD,y0=i*FH,ySlab=(i+1)*FH-.3,hW=FH-.3;
  const xs=bayXs(),delivered=(f.finish??f.insp)>=1,lit=delivered&&td.night>.3;
  const [stucco,accent,canopy]=finishes[FLOORS]||finishes[3];
  const concM=mat(COL.conc,{r:.88,map:TEX.concrete}),plaster2=mat(FLOORS===3?stucco:accent,{r:.85}),rebarM=mat(COL.rebar,{r:.6,m:.3});
  const brickM=mat("#ffffff",{map:TEX.brick,r:.9}),plasterM=mat(stucco,{map:FLOORS===5?TEX.brick:FLOORS===4?TEX.azulejo:TEX.plaster,r:.88});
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
    B(g,x0-.12,xb,ySlab,ySlab+.3,z0-.05,z1+.12,delivered?mat("#f1f2ec",{r:.8}):mat("#"+col.getHexString(),{r:.85,map:TEX.concrete}));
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
  // A última fiada cresce na horizontal e as esquadrias entram na vistoria.
  const total=f.mason*bays.length;
  bays.forEach((b,bi)=>{
    const fill=clamp01(total-bi);if(fill<=0)return;
    const h=hW*fill;
    if(b==="R"){
      const za=z0+.2,zb=z1-.2;
      B(g,x1-.07,x1+.07,y0,y0+h,za,zb,delivered?plasterM:brickM,{uv:[.68,.34],uvAxis:"z"});
      if(fill>=1&&delivered){
        const mid=(za+zb)/2;
        for(const [a,b] of [[za+.24,mid-.18],[mid+.18,zb-.24]]){
          if(FLOORS===12){
            B(g,x1+.07,x1+.125,y0+.08,y0+FH-.25,a-.11,b+.11,towerGlass(lit));
          }else windowSide(g,x1+.075,a,b,y0+.59,y0+hW-.39,delivered,lit);
        }
        B(g,x1+.07,x1+.17,y0+hW-.09,y0+hW+.02,za-.17,zb+.14,mat(accent));
        if(FLOORS===12)B(g,x1+.07,x1+.15,y0,y0+FH,mid-.14,mid+.14,mat(accent));
      }
      return;
    }
    const xa=b[0]+.17,xb=b[1]-.17,z=z1-.07;
    const courses=fill*12,full=Math.floor(courses),row=hW/12;
    if(full)B(g,xa,xb,y0,y0+row*full,z-.07,z+.07,delivered?plasterM:brickM,{uv:[.68,.34]});
    if(courses>full)B(g,xa,lerp(xa,xb,courses-full),y0+row*full,y0+row*(full+1),z-.07,z+.07,brickM,{uv:[.68,.34]});
    if(fill<1||!delivered)return;
    const w=xb-xa,zf=z1+.005;
    if(delivered&&i===0&&bi===1){
      /* entrada: porta de vidro com toldo */
      glassPane(g,xa+w*.22,xb-w*.22,y0+.2,y0+1.75,zf,lit,true);
      B(g,xa+w*.08,xb-w*.08,y0+1.85,y0+1.95,z1,z1+.62,mat(canopy,{r:.5}),{r:.02});
      B(g,xa+w*.16,xb-w*.16,y0+.02,y0+.12,z1,z1+.45,mat("#d9d4c8",{r:.8}));
    }else windowFront(g,xa+w*.18,xb-w*.18,y0+.7,y0+hW-.4,zf,delivered,lit);
    if(FLOORS===3){
      const wood=mat(accent,{map:TEX.plaster}),lintel=mat("#fff1d7");
      if(bi!==1){
        B(g,xa-.08,xb+.08,y0+hW-.38,y0+hW-.27,z1,z1+.29,lintel);
        const a=bi===0?xa:xb-.27;
        for(let j=0;j<3;j++)B(g,a+j*.105,a+j*.105+.075,y0,y0+hW,z1,z1+.13,wood);
        B(g,xa+.17,xb-.17,y0+.48,y0+.67,z1,z1+.27,wood);
        B(g,xa+.2,xb-.2,y0+.65,y0+.8,z1+.04,z1+.25,mat("#6d8544"),{r:.06});
      }
    }
    if(delivered&&FLOORS===3&&i>0&&bi===1){
      /* sacada com guarda-corpo de vidro */
      B(g,xa-.12,xb+.12,y0+.02,y0+.15,z1,z1+.62,mat("#f4f4f0",{r:.7}),{r:.02});
      B(g,xa-.12,xb+.12,y0+.15,y0+.85,z1+.6,z1+.62,mat("#bfe2f5",{op:.35,r:.05,m:.1}),{cast:false});
      [xa-.11,xb+.11].forEach(x=>B(g,x-.01,x+.01,y0+.15,y0+.85,z1,z1+.62,mat("#bfe2f5",{op:.35,r:.05}),{cast:false}));
      B(g,xa-.12,xb+.12,y0+.84,y0+.88,z1,z1+.63,mat("#e7eaee",{r:.3,m:.6}));
    }
  });
  if(delivered&&FLOORS>3)localFacade(g,i,xs,y0,z1,lit);
}
function towerGlass(lit){
  return lit?mat("#ffc576",{e:"#ffa846",ei:.64}):mat("#b2dfed",{map:TEX.glass,m:.11,r:.25,e:"#628b99",ei:.36});
}
function localFacade(g,i,xs,y,z,lit){
  if(FLOORS>=6){
    const a=xs[0],b=xs[3],rain=FLOORS===6,snow=FLOORS===7;
    const trim=mat(rain?"#168477":snow?"#62372b":"#e1b76a",{m:.32});
    const deck=mat(snow?"#f3fcff":rain?"#faf0d5":"#153440");
    const depth=rain?.98:snow?.52:.28;
    B(g,a-.18,b+.18,y+FH-.19,y+FH,z-.05,z+depth,deck);
    B(g,a-.18,b+.18,y+FH-.24,y+FH-.16,z+depth-.06,z+depth+.02,trim);
    if(rain&&i){
      for(let n=0;n<23;n++){
        const x=a+n*(b-a)/22;
        B(g,x,x+.04,y,y+.73,z+.87,z+.93,trim);
      }
      B(g,a,b,y+.7,y+.77,z+.85,z+.95,trim);
    }
    if(snow){
      for(const x of xs)for(const t of [-.11,.11])B(g,x+t-.06,x+t+.06,y,y+FH-.22,z,z+.16,trim);
    }
    if(FLOORS>7){
      const glass=towerGlass(lit);
      for(let k=0;k<3;k++){
        const x=xs[k];
        if(i||k!==1){
          B(g,x+.09,xs[k+1]-.09,y+.08,y+FH-.25,z+.03,z+.1,glass);
          const mid=(x+xs[k+1])/2;
          B(g,mid-.022,mid+.022,y+.08,y+FH-.25,z+.1,z+.135,trim,{cast:false});
        }
        B(g,x-.07,x+.07,y,y+FH,z+.12,z+.32,trim);
      }
      B(g,b-.07,b+.07,y,y+FH,z+.12,z+.32,trim);
    }
    return;
  }
  const lis=FLOORS===4;
  const iron=mat(lis?"#15485a":"#28313a",{m:.4}),stone=mat(lis?"#fff4dc":"#593632"),clay=mat("#cd5938");
  const left=xs[0],right=xs[3];
  B(g,left-.14,right+.14,y+FH-.21,y+FH,z-.03,z+.19,stone);
  for(let j=0;j<3;j++){
    const mid=(xs[j]+xs[j+1])/2;
    if(!i&&j===1){
      B(g,mid-.83,mid+.83,y+1.83,y+2,z+.01,z+.77,lis?clay:iron);
      continue;
    }
    if(lis){
      for(const side of [-1,1]){
        const a=mid+side*.62;
        B(g,a-.13,a+.13,y+.57,y+1.95,z+.02,z+.12,iron);
        for(let k=0;k<6;k++)B(g,a-.13,a+.13,y+.64+k*.2,y+.68+k*.2,z+.12,z+.15,mat("#398686"));
      }
      B(g,mid-.59,mid+.59,y+1.93,y+2.04,z,z+.16,stone);
      B(g,mid-.57,mid+.57,y+.48,y+.63,z,z+.36,clay);
      B(g,mid-.54,mid+.54,y+.63,y+.78,z+.08,z+.32,mat("#48773a"),{r:.07});
      for(let k=0;k<4;k++)B(g,mid-.45+.24*k,mid-.35+.24*k,y+.72,y+.82,z+.26,z+.36,mat("#ef4e55"),{r:.04});
    }else{
      glassPane(g,mid-.56,mid+.56,y+.35,y+2.03,z+.105,lit);
      for(const d of [.85,1.46])B(g,mid-.57,mid+.57,y+d,y+d+.045,z+.11,z+.16,iron);
      B(g,mid-.68,mid+.68,y+2.06,y+2.19,z,z+.16,stone);
    }
  }
  if(lis&&i){
    B(g,left-.18,right+.18,y+.05,y+.19,z,z+.76,stone);
    B(g,left-.18,right+.18,y+.88,y+.94,z+.68,z+.75,iron);
    for(let a=left-.15;a<right+.2;a+=.19)B(g,a,a+.03,y+.18,y+.9,z+.69,z+.73,iron);
  }
  if(!lis&&i){
    const x=left+.19;
    B(g,x,x+3.22,y+.14,y+.23,z,z+.78,iron);
    B(g,x,x+3.22,y+.92,y+.97,z+.69,z+.75,iron);
    for(let n=0;n<17;n++)B(g,x+n*.2,x+.03+n*.2,y+.18,y+.96,z+.7,z+.73,iron);
    const a=i%2?x+.2:x+3,b=i%2?x+3:x+.2;
    for(let n=0;n<13;n++){
      const step=a+(b-a)*n/13;
      B(g,step-.12,step+.12,y+.15-n*.2,y+.2-n*.2,z+.82,z+1.32,iron);
    }
    g.add(M(rods([.82,1.32].flatMap(d=>[0,.65].map(h=>[[a,y+.13+h,z+d],[b,y+.13+h-FH,z+d]])),.035,5),iron));
    for(const p of [0,.5,1])B(g,lerp(a,b,p)-.02,lerp(a,b,p)+.02,y+.13-p*FH,y+.8-p*FH,z+1.3,z+1.34,iron);
  }
}
function localRoof(g,x0,x1,z0,z1,y){
  const mid=(z0+z1)/2;
  if(FLOORS>=6){
    const x=(x0+x1)/2;
    if(FLOORS===7){
      const dz=(z1-z0)/4+.19;
      for(const d of [-1,1]){
        const z=mid+d*dz;
        B(g,x0-.4,x1+.4,y+.35,y+.56,z-dz*1.12,z+dz*1.12,mat("#edfaff")).rotation.x=d*.43;
      }
      B(g,x0+.5,x0+.92,y,y+1.45,mid-.42,mid,mat("#873f32"));
    }else if(FLOORS===6){
      for(const xx of [x0,x1])for(const z of [z0,z1])B(g,xx,xx+.13,y,y+1.27,z,z+.13,mat("#146153"));
      for(let xx=x0-.2;xx<x1+.25;xx+=.32)B(g,xx,xx+.2,y+1.23,y+1.36,z0-.2,z1+.2,mat("#b77440"));
    }else{
      for(let n=0;n<3;n++){
        const w=2.4-n*.7;
        B(g,x-w,x+w,y+n*.65,y+(n+1)*.65,mid-w*.6,mid+w*.6,mat(n===1?"#e1b76a":"#163c54"));
      }
      B(g,x-.06,x+.06,y+1.9,y+4.2,mid-.06,mid+.06,mat("#ffcd74"));
    }
    return;
  }
  if(FLOORS===4){
    const tile=mat("#d17850",{map:TEX.tiles}),crest=mat("#f08b54");
    for(const d of [-1,1]){
      const z=mid+d*.94;
      B(g,x0-.26,x1+.26,y+.29,y+.44,z-1.03,z+1.03,tile).rotation.x=d*.4;
      for(let x=x0-.19;x<x1+.25;x+=.21)B(g,x,x+.045,y+.43,y+.49,z-1.03,z+1.03,crest).rotation.x=d*.4;
    }
    B(g,x0-.3,x1+.3,y+.73,y+.86,mid-.1,mid+.1,tile);
    for(const x of [x0+.6,x1-.8]){
      B(g,x,x+.32,y,y+1.24,mid-.36,mid+.06,mat("#fff8df"));
      B(g,x-.05,x+.37,y+1.24,y+1.34,mid-.4,mid+.1,tile);
    }
  }else{
    const steel=mat("#2d373f"),wood=mat("#ab7040");
    B(g,x0-.3,x1+.3,y,y+.26,z0-.22,z1+.25,steel);
    const x=x0+1.4;
    for(const a of [-.48,.48])for(const d of [-.48,.48])B(g,x+a,x+a+.08,y,y+1.25,mid+d,mid+d+.08,steel);
    g.add(cylY(.87,.87,1.34,20,wood,x,y+1.2,mid));
    for(const h of [1.2,1.6,2.1,2.49])g.add(cylY(.89,.89,.06,20,steel,x,y+h,mid));
    g.add(cylY(.05,1,.55,20,steel,x,y+2.54,mid));
    B(g,x1-1.8,x1-.4,y,y+1.1,z0+.35,z0+1.55,mat("#944833"));
  }
}

const frameM=()=>mat(FLOORS===5?"#232e37":"#f8f9fa",{r:.45});
function glassPane(g,xa,xb,ya,yb,z,lit,door){
  const glass=lit?mat("#ffd98a",{e:"#ffb84d",ei:.9,r:.4}):mat(door?"#9aaeb4":"#e6f1ee",{map:TEX.glass,r:.28,m:.08,e:"#819399",ei:.21});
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
  const glass=lit?mat("#ffd98a",{e:"#ffb84d",ei:.9,r:.4}):mat("#c8e2ff",{map:TEX.glass,r:.19,m:.15});
  B(g,x-.02,x,ya,yb,za,zb,glass,{cast:false});
  const F=frameM(),t=.04;
  B(g,x-.02,x+.025,ya-t,ya,za-t,zb+t,F);B(g,x-.02,x+.025,yb,yb+t,za-t,zb+t,F);
  B(g,x-.02,x+.025,ya,yb,za-t,za,F);B(g,x-.02,x+.025,ya,yb,zb,zb+t,F);
  B(g,x-.01,x+.02,ya,yb,(za+zb)/2-.015,(za+zb)/2+.015,F);
}
function buildRoof(){
  clearGroup(dyn.roof);
  if(!S.floors.every(floorReady))return;
  const {x0,x1,z0,z1}=BLD,y=FLOORS*FH,w=mat("#ecede6",{r:.8});
  if(FLOORS>3)return localRoof(dyn.roof,x0,x1,z0,z1,y);
  B(dyn.roof,x0-.12,x1+.12,y,y+.42,z1-.02,z1+.12,w);B(dyn.roof,x0-.12,x1+.12,y,y+.42,z0-.05,z0+.08,w);
  B(dyn.roof,x0-.12,x0+.02,y,y+.42,z0,z1,w);B(dyn.roof,x1-.02,x1+.12,y,y+.42,z0,z1,w);
  B(dyn.roof,x0+.6,x0+1.9,y,y+1.15,z0+.4,z0+1.5,mat("#d8dde2",{r:.8}));
  dyn.roof.add(cylY(.42,.42,.55,20,mat("#2f7fc4",{r:.35,m:.1}),x0+1.25,y+1.15,z0+.95));
  dyn.roof.add(cylY(.44,.44,.06,20,mat("#2668a3"),x0+1.25,y+1.7,z0+.95));
  for(let i=0;i<3;i++)B(dyn.roof,x0+2.5+i*.9,x0+3.2+i*.9,y,y+.35,z0+.6,z0+1.1,mat("#c5cbd1",{r:.5,m:.4}),{r:.03});
}
function buildScaffold(){
  clearGroup(dyn.scaffold);
  if(!builtFloors()||S.floors.every(floorReady)||!S.started)return;
  const {x0,x1,z1}=BLD,top=Math.max(1,builtFloors()),zf=z1+.62,zb=z1+.18,H=top*FH+.9;
  const first=S.floors.findIndex(f=>!floorReady(f));
  const base=Math.max(0,Math.min(first,top-1));
  const tube=[],step=1.3;
  for(let x=x0-.25;x<=x1+.31;x+=step)[zb,zf].forEach(z=>tube.push([[x,base*FH,z],[x,H,z]]));
  for(let i=base;i<=top;i++){
    const y=i*FH+1.0;tube.push([[x0-.25,y,zf],[x1+.3,y,zf]],[[x0-.25,y-.45,zf],[x1+.3,y-.45,zf]]);
    if(i<top)for(let x=x0-.25;x<x1+.3-step+.01;x+=step)tube.push([[x,i*FH+.05,zf],[x+step,i*FH+FH,zf]]);
  }
  dyn.scaffold.add(M(rods(tube,.026,5),mat("#a3adb8",{r:.4,m:.6})));
  const plank=mat("#c8995b",{r:.85});
  for(let i=Math.max(1,base);i<=top;i++)B(dyn.scaffold,x0-.3,x1+.35,i*FH+.02,i*FH+.08,zb-.02,zf+.02,plank);
  const ft=builtFloors()-1;
  if(ft>=0){const g=new THREE.PlaneGeometry(x1-x0+.55,FH);scaleUV(g,(x1-x0+.55)/.3,FH/.3);
    const n=M(g,mat("#ffffff",{map:TEX.net,op:.18,ds:true,at:.05}),false,false);n.position.set((x0+x1)/2+.03,ft*FH+.1+FH/2,zf+.04);dyn.scaffold.add(n);}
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
// Pneu, aro e parafusos compartilham uma malha por lado da frota.
const wheelMeshes=new Map();
function wheel(parent,x,z,r){
  const side=Math.sign(z)||1,key=side+":"+r;
  if(!wheelMeshes.has(key)){
    const parts=[];
    function disc(radius,depth,offset,color){
      const geo=new THREE.CylinderGeometry(radius,radius,depth,20);
      geo.rotateX(Math.PI/2);geo.translate(0,0,side*offset);
      paint(geo,color);parts.push(geo);
    }
    disc(r,.166,0,"#28282a");
    disc(.83*r,.008,.083,"#39393b");
    disc(.64*r,.018,.087,"#c7cbcc");
    disc(.53*r,.02,.089,"#626b71");
    disc(.24*r,.036,.099,"#c2c7cc");
    for(let i=0;i<6;i++){
      const a=i/6*TAU,n=new THREE.BoxGeometry(.028,.028,.018);
      n.translate(Math.cos(a)*r*.38,Math.sin(a)*r*.38,side*.103);
      paint(n,"#e3e0cf");parts.push(n);
    }
    wheelMeshes.set(key,mergeGeometries(parts));
  }
  const tire=M(wheelMeshes.get(key),mat("#ffffff",{vc:true,r:.59,m:.18}));
  tire.position.set(x,r,z);parent.add(tire);return tire;
}
function makeTruck(matKey){
  const root=new THREE.Group(),body=new THREE.Group();root.add(body);
  const cabCol=TRUCK_COL[matKey]||"#d8432a";
  const cabM=mat(cabCol,{r:.32,m:.15}),chrome=mat("#e1e7e9",{r:.27,m:.48}),dark=mat("#2b3036",{r:.6,m:.3}),glass=mat("#859fae",{map:TEX.glass,r:.21,m:.24,e:"#365263",ei:.38});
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
  ws.position.set(1.354,1.35,0);ws.rotation.z=Math.atan2(.16,.5);body.add(ws);
  B(body,.61,1.15,1.645,1.706,-.425,.425,mat("#f1e7d0"),{r:.028});
  B(body,1.205,1.332,1.585,1.63,-.468,.468,dark,{cast:false});
  for(const z of [-.22,.22]){
    B(body,1.446,1.472,1.117,1.14,z-.164,z+.164,dark,{cast:false});
    B(body,1.28,1.305,1.628,1.675,z-.04,z+.04,chrome,{cast:false});
  }
  [-1,1].forEach(sd=>{
    // Faixas refletivas da frota e soleira da porta.
    for(let i=0;i<4;i++)B(body,-1.27+i*.25,-1.1+i*.25,.445,.5,sd*.483-.008,sd*.483+.008,i%2?chrome:cabM,{cast:false});
    B(body,.64,1.28,.705,.762,sd*.501-.005,sd*.501+.005,dark,{cast:false});
    B(body,.65,1.12,1.575,1.622,sd*.4-.055,sd*.4+.055,chrome,{cast:false});
    const shine=mat("#6991aa",{r:.29,e:"#31516b",ei:.4});
    B(body,.701,1.15,1.477,1.515,sd*.499-.002,sd*.499+.002,shine,{cast:false});
    B(body,.795,.817,1.08,1.55,sd*.502-.003,sd*.502+.003,dark,{cast:false});
    B(body,.65,1.29,.576,.604,sd*.502-.005,sd*.502+.005,dark,{cast:false});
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
      parts.straps=new THREE.Group();body.add(parts.straps);const straps=[];[-1.1,-.5,.1].forEach(x=>straps.push([[x,.6,-.52],[x,.86,-.3],[x,.86,.3],[x,.6,.52]]));
      straps.forEach(s=>{for(let k=0;k<s.length-1;k++)parts.straps.add(M(rodGeo(s[k],s[k+1],.012,3),mat("#f26b1d",{r:.6}),false,false));});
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
  batchRigid(body,[...parts.wheels,_cabGeo&&body.children.find(m=>m.geometry===_cabGeo),parts.beacon,...parts.head,...parts.tail]);
  const patch=new THREE.PlaneGeometry(3.74,1.46);patch.rotateX(-Math.PI/2);
  const shade=M(patch,new THREE.MeshBasicMaterial({map:TEX.contact,transparent:true,depthWrite:false}),false,false);
  shade.position.y=.022;root.add(shade);
  // Um único facho sobre o chão, sem luzes adicionais no renderizador.
  const beams=new THREE.PlaneGeometry(2.55,2.08);beams.rotateX(-Math.PI/2);
  parts.beams=M(beams,new THREE.MeshBasicMaterial({map:TEX.beams,transparent:true,
    depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}),false,false);
  parts.beams.position.set(2.72,.031,0);root.add(parts.beams);
  return{root,body,parts,mat:matKey,lastX:null,lastZ:null,roll:0};
}

/* ------------------------------------------------------------------ */
/* equipe                                                              */
/* ------------------------------------------------------------------ */
/* Esqueleto simples com dois segmentos por membro. As instâncias
   compartilham geometria, inclusive quando a equipe cresce. */
const people=new Map(),walkState=new Map();
const pupil=new THREE.Object3D(),pRig=new THREE.Object3D(),view=new THREE.Matrix4();
const _pieceColors=new Map();
function pieceColor(color){let c=_pieceColors.get(color);
  if(!c){c=new THREE.Color(color);_pieceColors.set(color,c);}return c;}
function piece(key,geo,color,pos,scale,rot=0){
  let batch=people.get(key);
  if(!batch){
    batch=new THREE.InstancedMesh(geo(),mat("#ffffff",{r:.72}),key==="limbs"?512:128);
    batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    batch.castShadow=true;batch.receiveShadow=true;batch.frustumCulled=false;
    dyn.workers.add(batch);people.set(key,batch);batch.count=0;
  }
  pupil.position.set(...pos);pupil.rotation.set(0,0,rot);pupil.scale.set(...scale);
  pupil.updateMatrix();view.multiplyMatrices(pRig.matrix,pupil.matrix);
  batch.setMatrixAt(batch.count,view);batch.setColorAt(batch.count,pieceColor(color));batch.count++;
}
const detail=()=>new THREE.SphereGeometry(.5,6,4);
const cube=()=>new THREE.BoxGeometry(),round=()=>new THREE.SphereGeometry(.5,10,7);
function limb(a,b,z,width,color){
  piece("limbs",cube,color,[(a[0]+b[0])/2,(a[1]+b[1])/2,z],
    [Math.hypot(b[0]-a[0],b[1]-a[1])+.016,width,width],Math.atan2(b[1]-a[1],b[0]-a[0]));
}
const crewLooks={
  jorge:["#aa6847","#fff9ea","#7a4fd0"],lara:["#80492f","#fff9ef","#158c85"],caio:["#aa643e","#f9f5e7","#348753"],
  luiz:["#ba724d","#ffffff","#0e8f8a"],kenji:["#d49a72","#2464c8","#29416c"],celia:["#ba7456","#fcfaf3","#9b5292"],
  pedro:["#b87853","#ffb21f","#c93a6e"],rita:["#e8a575","#f46b12","#ffcc28"],davi:["#79442d","#ffbd14","#f26116"]
};
function workersInit(){dyn.workers=new THREE.Group();scene.add(dyn.workers);}
function updateWorkers(now,dt){
  people.forEach(b=>b.count=0);
  const specs=workerSpecs(now),roles={},alive=new Set();
  for(const sp of specs){
    const role=sp.clipboard?(sp.helmet==="#ffc531"?"master":"eng"):sp.helmet,idx=roles[role]||0;
    roles[role]=idx+1;
    const key=role+":"+idx;alive.add(key);
    let x=sp.x,z=sp.z,y=sp.y;
    const mason=role==="#f26b1d",helper=role==="#ffc531";
    if(helper&&!sp.idle){
      // Corredor reservado entre a pilha e a grua, fora da curva dos veículos.
      const p=pingPong(now,.185,idx*.37);
      x=lerp(10.82-.12*(idx%3),8.28+.29*(idx%3),p.t);
      z=lerp(7.17+.33*(idx%3),8.42+.12*(idx%3),p.t);
      sp.carry=p.dir>0?(idx%2&&S.stock.blocos>.01?"bloco":S.stock.ferro>.01?"ferro":null):null;
    }
    if(mason&&!sp.idle)y=y>.1?Math.round(y/FH)*FH+.08:.018;
    const prev=walkState.get(key);
    const dist=prev?Math.hypot(x-prev.x,z-prev.z):0;
    const moving=dist>.0001&&dist<.55;
    const facing=mason&&!sp.idle?Math.PI/2:sp.idle?-Math.PI/2+sp.dir*.32:sp.dir>0?.2:Math.PI-.2;
    const target=moving?Math.atan2(prev.z-z,x-prev.x):facing;
    const angle=prev&&dist<.55?lerpAngle(prev.angle,target,1-Math.exp(-dt*12)):target;
    const phase=(prev?.phase||0)+(moving?dist*TAU/.69:0);
    const stride=lerp(prev?.stride||0,moving?1:0,1-Math.exp(-dt*17));
    walkState.set(key,{x,z,phase,angle,stride});
    pRig.position.set(x,y,z);pRig.rotation.y=angle;pRig.updateMatrix();
    const lead=sp.clipboard?CHARACTERS[sp.helmet==="#ffc531"?"pedro":engineer()]?.id:null;
    const uniform=crewLooks[lead];
    if(uniform)sp.helmet=uniform[1];
    const skin=uniform?.[0]||["#b76d46","#d48e5f","#935236"][idx%3],navy="#25354b";
    const work=sp.working&&!sp.idle,effort=work?.5-.5*Math.cos(sp.phase):0;
    const hip=.405-.024*stride*Math.abs(Math.sin(phase))-.053*effort;
    const nod=.015*effort+.007*stride*Math.cos(phase*2);
    const lean=(work ? .065+.075*effort : sp.clipboard ? .046 : .012*Math.sin(sp.phase))+stride*(sp.carry ? .045 : .021);
    const shirt=uniform?.[2]||sp.vest;
    piece("torso",()=>new RoundedBoxGeometry(1,1,1,1,.14),shirt,[lean*.5,hip+.16,0],[.217,.355,.316],-lean*2);
    piece("trim",cube,"#ffeb89",[lean*.36,hip+.115,0],[.229,.041,.33],-lean*2);
    piece("belt",cube,"#423831",[lean*.23,hip+.02,0],[.234,.052,.327],-lean*2);
    piece("crest",cube,sp.helmet,[lean,hip+.61-nod,0],[.205,.041,.067]);
    piece("head",round,skin,[lean,hip+.441-nod,0],[.244,.281,.245]);
    piece("hat",()=>new THREE.SphereGeometry(.5,12,6,0,TAU,0,Math.PI/2),sp.helmet,[lean,hip+.493-nod,0],[.324,.27,.325]);
    piece("brim",()=>new THREE.CylinderGeometry(.5,.5,1,12),sp.helmet,[lean+.025,hip+.495-nod,0],[.393,.031,.352]);
    const cargo=sp.carry,tool=work&&mason;
    const handX=lean+(cargo?.247:sp.clipboard?.225:.226+.083*effort);
    const handY=hip+(cargo?.162:sp.clipboard?.225:.047-.096*effort);
    for(const sign of [-1,1]){
      piece("strap",cube,"#ffe690",[lean*.7+.106,hip+.22,sign*.089],[.016,.184,.033],-lean*2);
      const swing=sign*Math.sin(phase)*stride;
      const foot=[swing*.166,.045+Math.max(0,sign*Math.cos(phase))*.084*stride];
      const knee=[foot[0]*.5+.036+.065*effort+(foot[1]-.045),hip*.5+.023];
      limb([0,hip],knee,.081*sign,.119,navy);
      limb(knee,foot,.081*sign,.102,"#344766");
      piece("boot",()=>new THREE.CylinderGeometry(.43,.52,1,8),"#332e2a",[foot[0]+.028,foot[1],.081*sign],[.175,.09,.117]);
      const shoulder=[lean,hip+.283-.009*sign*Math.sin(phase)*stride];
      const hand=cargo||work||sp.clipboard?[handX,handY+(sign===1&&work?.083*Math.sin(sp.phase*2):0)]:[lean-.14*swing,hip-.014+.046*Math.abs(swing)];
      const elbow=[(hand[0]+lean)/2-.07,(shoulder[1]+hand[1])/2-.043];
      limb(shoulder,elbow,.187*sign,.086,shirt);limb(elbow,hand,.187*sign,.067,skin);
      piece("glove",round,"#e8c999",[...hand,.187*sign],[.095,.1,.091]);
      piece("ear",detail,skin,[lean-.012,hip+.43-nod,sign*.119],[.042,.062,.032]);
      piece("eyes",cube,"#27313a",[lean+.109,hip+.449-nod,sign*.054],[.029,.053,.106]);
    }
    piece("nose",detail,skin,[lean+.115,hip+.418-nod,0],[.045,.044,.05]);
    if(cargo==="bloco"){
      piece("block",cube,"#da7547",[handX,handY,0],[.189,.154,.32]);
      for(const z of [-.091,0,.091])piece("hollow",cube,"#85391e",[handX,handY+.078,z],[.112,.006,.056]);
    }
    if(cargo==="ferro")piece("bar",cube,"#874324",[handX,handY,0],[.05,.057,.94]);
    if(tool)piece("tool",cube,"#94a5ae",[handX+.08,handY+.083*Math.sin(sp.phase*2),.187],[.21,.023,.095],-.23);
    if(sp.clipboard)piece("board",cube,"#fff5d8",[handX,handY,0],[.028,.25,.337],-.56);
  }
  walkState.forEach((v,k)=>{if(!alive.has(k))walkState.delete(k);});
  people.forEach(b=>{b.instanceMatrix.needsUpdate=true;if(b.instanceColor)b.instanceColor.needsUpdate=true;});
}
function lerpAngle(a,b,t){let d=((b-a+Math.PI*3)%TAU)-Math.PI;return a+d*t;}

/* ------------------------------------------------------------------ */
/* chuva e confete                                                     */
/* ------------------------------------------------------------------ */
function rainInit(){
  // Stable per-drop phases. A long frame never resets an entire band at once.
  const n=980, pos=new THREE.BufferAttribute(new Float32Array(n*3),3);
  pos.setUsage(THREE.DynamicDrawUsage);
  const g=new THREE.BufferGeometry();g.setAttribute("position",pos);
  /* chuva é gota, nunca risco: sprite de gota em Points, teto de 980 */
  const dropCanvas=document.createElement("canvas");dropCanvas.width=32;dropCanvas.height=48;
  const dg=dropCanvas.getContext("2d");
  const dropGrad=dg.createRadialGradient(16,32,2,16,28,20);
  dropGrad.addColorStop(0,"rgba(255,255,255,.95)");dropGrad.addColorStop(.55,"rgba(209,237,255,.75)");
  dropGrad.addColorStop(1,"rgba(209,237,255,0)");
  dg.fillStyle=dropGrad;dg.beginPath();
  dg.moveTo(16,2);dg.quadraticCurveTo(27,24,24,34);dg.quadraticCurveTo(16,46,8,34);
  dg.quadraticCurveTo(5,24,16,2);dg.fill();
  dyn.rain=new THREE.Points(g,new THREE.PointsMaterial({size:.34,map:new THREE.CanvasTexture(dropCanvas),
    color:"#d1edff",transparent:true,depthWrite:false,opacity:.8}));
  dyn.rain.frustumCulled=false;dyn.rain.visible=false;scene.add(dyn.rain);
  const rand=i=>{const t=Math.sin(i*91.63+2.7)*43758.54;return t-Math.floor(t)};
  dyn.drops=Array.from({length:n},(_,i)=>({x:-5+rand(i*4)*27,z:-2+rand(i*4+1)*24,offset:rand(i*4+2),speed:.76+rand(i*4+3)*.36}));
  dyn.rainTime=0;
  const flakes=new THREE.BufferGeometry();
  flakes.setAttribute("position",new THREE.BufferAttribute(new Float32Array(n*3),3));
  const canvas=document.createElement("canvas");canvas.width=canvas.height=32;
  const ctx=canvas.getContext("2d");
  const glow=ctx.createRadialGradient(16,16,0,16,16,16);
  glow.addColorStop(0,"white");glow.addColorStop(.52,"white");glow.addColorStop(1,"transparent");
  ctx.fillStyle=glow;ctx.fillRect(0,0,32,32);
  dyn.snow=new THREE.Points(flakes,new THREE.PointsMaterial({size:.37,map:new THREE.CanvasTexture(canvas),color:0xffffff,transparent:true,opacity:.9,depthWrite:false}));
  dyn.snow.visible=false;dyn.snow.frustumCulled=false;scene.add(dyn.snow);
  const ring=new THREE.RingGeometry(.76,1,10);ring.rotateX(-Math.PI/2);
  dyn.ripples=new THREE.InstancedMesh(ring,new THREE.MeshBasicMaterial({color:"#c1e4f5",transparent:true,opacity:.55,depthWrite:false}),110);
  dyn.ripples.frustumCulled=false;dyn.ripples.visible=false;scene.add(dyn.ripples);
  dyn.pools=new THREE.Group();scene.add(dyn.pools);
  const water=new THREE.MeshStandardMaterial({color:"#597488",transparent:true,opacity:.49,roughness:.16,depthWrite:false});
  for(const [x,z,rx,rz] of [[3.8,11.27,1.25,.12],[8.8,11.92,.96,.14],[7.3,8.7,.62,.21],[9.8,9.77,.62,.17],[14.73,7.8,.71,.28],[2.42,9.64,.47,.18],[11,6.42,.64,.21]]){
    const geo=new THREE.CircleGeometry(1,19);geo.rotateX(-Math.PI/2);
    const p=geo.attributes.position;
    for(let j=1;j<p.count;j++){const s=.75+rand(j%19)*.35;p.setXYZ(j,p.getX(j)*s,0,p.getZ(j)*s)}
    const puddle=M(geo,water,false,true);puddle.scale.set(rx,1,rz);puddle.position.set(x,.018,z);dyn.pools.add(puddle);
  }
  batchRigid(dyn.pools);dyn.pools.visible=false;
}
const waveMatrix=new THREE.Matrix4();
function updateRain(dt){
  dyn.snow.visible=S.snowing;
  if(S.snowing){
    dyn.rainTime+=dt;
    const pos=dyn.snow.geometry.attributes.position,t=dyn.rainTime;
    const snowRoof=builtFloors()*FH;
    dyn.drops.forEach((d,i)=>{
      const x=d.x+.65*Math.sin(t*.85+i),z=d.z+.35*Math.cos(t+i);
      const y=24*(1-(d.offset+t*.068*d.speed)%1);
      pos.setXYZ(i,x,x>BLD.x0&&x<BLD.x1&&z>BLD.z0&&z<BLD.z1&&y<snowRoof?-1:y,z);
    });
    pos.needsUpdate=true;
  }
  const on=!!S.raining&&!S.snowing;dyn.rain.visible=dyn.ripples.visible=dyn.pools.visible=on;if(!on)return;
  dyn.rainTime+=dt;
  const p=dyn.rain.geometry.attributes.position,a=p.array;
  const roof=S.floors.reduce((h,f,i)=>f.struct>=.99?(i+1)*FH:h,0);
  let hits=0;
  for(let i=0;i<dyn.drops.length;i++){
    const d=dyn.drops[i],j=i*3;
    const ground=d.x>BLD.x0&&d.x<BLD.x1&&d.z>BLD.z0&&d.z<BLD.z1?roof:0;
    const phase=(d.offset+dyn.rainTime*d.speed)%1;
    const y=(1-phase)*(Math.max(13,roof+5)-ground);
    a[j]=d.x+.13*y;a[j+1]=ground+y;a[j+2]=d.z-.038*y;
    if(phase<.19&&hits<110&&d.x>0&&d.x<16&&d.z>4&&d.z<12.2){
      const r=.025+.59*phase;
      waveMatrix.makeScale(r,1,r);waveMatrix.setPosition(d.x,ground+.027,d.z);
      dyn.ripples.setMatrixAt(hits++,waveMatrix);
    }
  }
  dyn.ripples.count=hits;dyn.ripples.instanceMatrix.needsUpdate=true;p.needsUpdate=true;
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
  const on=deliveryApproved();dyn.conf.visible=on;if(!on)return;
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
const _sunWarmA=new THREE.Color("#ffc58a"),_sunWarmB=new THREE.Color("#ff9f63");
const SKY_DAY=["#6fb0e3","#cfe8f4"];
function frame(now,realNow){
  if(realNow===undefined)realNow=now;
  const dt=_last?Math.min(.1,Math.max(0,realNow-_last)):.016;_last=realNow;
  const td=timeOfDay();
  // Mesmo quadro pausado, sem gestos ou mudança de estado.
  const stopped=S.paused&&S.started&&!S.finished;
  const key=stopped?freezeSignature([now,W.w,W.h,USER.yawT,USER.zoomT,USER.pxT,USER.pzT].join(",")):null;
  if(stopped&&frame.freeze===key&&CAMF.ready&&Math.abs(USER.yawT-USER.yaw)+Math.abs(USER.zoomT-USER.zoom)+Math.abs(USER.pxT-USER.px)+Math.abs(USER.pzT-USER.pz)<.001)return;
  frame.freeze=key;
  if(measureChrome&&(!frame._mc||realNow-frame._mc>1)){measureChrome();frame._mc=realNow;}
  const step=frame.lastGame===undefined?0:Math.max(0,now-frame.lastGame);
  frame.lastGame=now;
  fitCamera(dt);
  /* céu e luz */
  let [top,bot]=skyColors(td);
  // A névoa de precipitação se ajusta à noite junto com a luz do bairro.
  if(td.night>0&&(S.raining||S.snowing)){
    top=mix(top,"#102039",td.night*.75);
    bot=mix(bot,S.snowing?"#354868":"#233449",td.night*.83);
  }
  if(frame._sky!==top+bot){stage.style.background=`linear-gradient(180deg,${top} 0%,${bot} 62%)`;frame._sky=top+bot;}
  scene.fog.color.set(bot);
  scene.fog.near=camera.position.distanceTo(_v.set(7.6,1.6,8.2))-1.3;
  scene.fog.far=scene.fog.near+(S.raining?17:21);
  const t=td.t??.3,night=td.night||0;
  const sx=lerp(-17,6,t),sy=lerp(15,22,Math.sin(t*Math.PI))*(1-night*.4);
  sun.position.set(7.5+sx,sy,8+7);sun.target.position.set(7.5,0,7.5);
  const warm=td.warm||0;
  cityView(night,warm);
  sun.color.set("#fff4e2").lerp(td.morning?_sunWarmA:_sunWarmB,warm*.8);
  sun.intensity=(S.raining?.9:2.7)*(1-night*.92);
  hemi.intensity=(S.raining?1.14:1.15)*(1-night*.22);
  hemi.color.set(night>.5?"#96b5e4":"#dcecff");hemi.groundColor.set(night>.5?"#3a3550":"#8a7356");
  renderer.toneMappingExposure=1.04-night*.04;
  dyn.cityMat.emissiveIntensity=night*1.2;dyn.homeWindow.emissiveIntensity=night*2.3;
  lampLights.forEach(l=>{l.L.intensity=night*8;l.bulb.material.emissiveIntensity=night*3;});
  dyn.asphaltMat.color.set(S.raining?"#9daec2":"#ffffff");dyn.grassMat.color.set(S.raining?"#c7d3c2":"#ffffff");dyn.dirtMat.color.set(S.raining?"#b59f85":"#ffffff");
  dyn.dirtMat.roughness=S.raining?.6:.96;dyn.asphaltMat.roughness=S.raining?.35:.88;
  for(const ground of [dyn.grassMat,dyn.dirtMat]){
    ground.emissive.set(S.snowing?"#bed3e1":"#000000");
    ground.emissiveIntensity=S.snowing?.58*(1-night*.85):0;
  }
  if(S.snowing){
    dyn.grassMat.color.set("#deefff");dyn.dirtMat.color.set("#e2ebff");dyn.asphaltMat.color.set("#c6dcf5");
    sun.intensity=1.5*(1-night*.92);
  }
  /* prédio */
  dyn.floorGroups.forEach((g,i)=>g.visible=i<FLOORS);
  for(let i=0;i<FLOORS;i++){const sg=floorSig(i,td);if(sg!==dyn.floorSig[i]){dyn.floorSig[i]=sg;buildFloor(i,td);batchRigid(dyn.floorGroups[i]);}}
  const roofSig=S.floors.every(floorReady)?String(FLOORS):"0";if(roofSig!==dyn.roofSig){dyn.roofSig=roofSig;buildRoof();batchRigid(dyn.roof);}
  const scSig=(S.started?1:0)+"|"+builtFloors()+"|"+S.floors.findIndex(f=>!floorReady(f))+"|"+roofSig;if(scSig!==dyn.scaffoldSig){dyn.scaffoldSig=scSig;buildScaffold();}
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
  dyn.bank.color.copy(dyn.grassMat.color);
  dyn.bank.emissive.copy(dyn.grassMat.emissive);dyn.bank.emissiveIntensity=dyn.grassMat.emissiveIntensity;
  /* guindaste */
  const H=craneHeight();rebuildMast(H);
  const tg=liftPose(now);const CS=CRANE_STATE;CS.ang=tg.ang;CS.r=tg.r;CS.hook=tg.y;
  dyn.slew.rotation.y=-tg.ang;
  dyn.trolley.position.x=tg.r;
  const hookY=tg.y+.75-H;            /* relativo ao topo do mastro */
  const cableTop=dyn.slewY0-.12,len=Math.max(.05,cableTop-(hookY+.16));
  [dyn.cable,dyn.cable2].forEach((c,k)=>{c.scale.y=len;c.position.set(0,cableTop-len/2,k?.06:-.06);});
  dyn.hook.position.y=hookY;
  dyn.load.visible=!!(tg.loaded&&tg.kind);
  dyn.loadFerro.visible=tg.kind==="ferro";dyn.loadBlocos.visible=tg.kind==="blocos";
  dyn.craneLight.material.emissiveIntensity=Math.sin(now*3)>0?2.2:.1;
  dyn.staging.visible=!!tg.staged;dyn.stagingFerro.visible=tg.kind==="ferro";dyn.stagingBlocos.visible=tg.kind==="blocos";
  /* depósito */
  const cf=clamp01(S.stock.concreto/MATERIALS.concreto.cap);
  const [a,b]=dyn.siloRange;dyn.siloLevel.visible=cf>0;dyn.siloLevel.scale.y=Math.max(.01,(b-a)*cf/.01);dyn.siloLevel.position.y=a+(b-a)*cf/2;
  dyn.siloLevel.material.color.set(cf<.12?"#ff6b5a":"#9fb0c0");dyn.siloLevel.material.emissive.set(cf<.12?"#ff2a1a":"#4a6a8a");
  // Keep partial pallets seated on their timber bases.
  const unloadingTruck=S.trucks.find(t=>t.state==="baia"&&t.mat!=="concreto");
  const displayed=k=>{
    const t=unloadingTruck;
    if(!t||t.mat!==k)return S.stock[k];
    const accepted=t.qty-(t.rejected||0),delivered=accepted-t.unloadLeft;
    return S.stock[k]-delivered*(1-smooth((delivered/Math.max(accepted,.01)-.82)/.08));
  };
  dyn.rebar.count=Math.ceil(clamp01(displayed("ferro")/MATERIALS.ferro.cap)*54);
  const stacks=clamp01(displayed("blocos")/MATERIALS.blocos.cap)*dyn.pallets.length;
  dyn.pallets.forEach((st,k)=>{
    const fraction=clamp01(stacks-k);st.visible=fraction>0;
    st.scale.y=Math.ceil(fraction*5)/5;st.position.y=.14*(1-st.scale.y);
  });
  const seen=new Set(),used=new Set();
  S.trucks.forEach(tk=>{
    if(tk.spawnIn>0||tk.wx< -3||tk.wx>20)return;seen.add(tk);
    let T=dyn.trucks.get(tk);
    if(!T){
      T=dyn.pool[tk.mat].pop()||makeTruck(tk.mat);
      T.lastX=null;T.roll=0;dyn.trucks.set(tk,T);scene.add(T.root);
    }
    const pose=drivePose(tk);
    T.root.position.set(pose.x,0,pose.z);T.root.rotation.y=-pose.ang;
    if(T.lastX!==null){const d=Math.hypot(pose.x-T.lastX,pose.z-T.lastZ);T.roll+=d/T.parts.wheels[0].position.y;}
    T.lastX=pose.x;T.lastZ=pose.z;
    T.parts.wheels.forEach(w=>{
      w.rotation.order="YXZ";w.rotation.z=-T.roll;
      w.rotation.y=w.position.x>0?-pose.steer:0;
    });
    if(T.parts.items){
      const accepted=tk.qty-(tk.rejected||0);
      const progress=accepted>0?1-tk.unloadLeft/accepted:0;
      const keep=Math.ceil((tk.rejected||0)/tk.qty*T.parts.items.length);
      const lifted=tk.state==="saindo"||tk.state==="baia"&&progress>=.12;
      T.parts.items.forEach((it,i)=>it.visible=!lifted||i<keep);
      if(T.parts.straps)T.parts.straps.visible=!lifted||keep>0;
    }
    const unloading=tk.state==="baia"&&tk.unloadLeft>.01&&S.stock[tk.mat]<MATERIALS[tk.mat].cap-.01;
    if(T.parts.spin)T.parts.spin.rotation.y+=step*(unloading?4:-1.2);
    T.parts.beacon.material.emissiveIntensity=tk.state!=="baia"&&Math.sin(now*7+tk.id)>.2?3:.15;
    const lamps=Math.max(night,S.raining ? .27 : 0);
    T.parts.beams.visible=lamps>.05;T.parts.beams.material.opacity=lamps*.68;
    T.parts.head.forEach(h=>h.material.emissiveIntensity=.15+lamps*2.85);
    T.parts.tail.forEach(h=>h.material.emissiveIntensity=night>.4||tk.state==="entrando"?1.6:.25);
    /* etiquetas: barra de descarga e "cheio" */
    if(tk.state==="baia"){
      const frac=1-tk.unloadLeft/Math.max(1,tk.qty-(tk.rejected||0));
      const [x,y]=project(pose.x,.06,pose.z+1.2);
      const el=tag("bar"+tk.id,"s3bar");used.add("bar"+tk.id);
      placeEl(el,x,y,'<i style="width:'+Math.round(clamp01(frac)*100)+'%"></i>');
    }
    if(tk.rejected&&(tk.state==="baia"||tk.state==="saindo")){
      const [x,y]=project(pose.x,2.05,pose.z);const el=tag("full"+tk.id,"s3full");used.add("full"+tk.id);
      placeEl(el,x,y,"CHEIO · volta "+tk.rejected+" "+MATERIALS[tk.mat].unit);
    }
    if(unloading)unload(tk,pose,now,used);
  });
  dyn.trucks.forEach((T,tk)=>{
    if(seen.has(tk))return;
    scene.remove(T.root);dyn.trucks.delete(tk);dyn.pool[T.mat].push(T);
  });
  if(dyn.hose&&!used.has("hose")){dyn.hose.visible=false;}
  if(!used.has("hoist"))dyn.hoist(null,null);
  /* equipe */
  updateWorkers(now,step);
  /* parados */
  const info=idleInfo();
  if(S.started&&!S.finished&&!S.freePlay&&S.phase==="dia"&&info.people>0){
    const R=REST,[x,y]=project((R.x0+R.x1)/2,1.45,(R.z0+R.z1)/2);
    placeEl(tag("rest","s3rest"),x,y,"☕ "+info.people+" parado"+(info.people>1?"s":""));used.add("rest");
  }
  hideTags(used);
  updateRain(S.paused?0:dt);
  updateConfetti(realNow);
  renderer.render(scene,camera);
  placeTags();
}
/* Trajeto tangente à rua e à baia. O estado lógico usa o para-choque
   dianteiro; aqui o pivô é o centro do chassi. A parametrização por
   distância conserva a ordem, o tempo e os pagamentos da simulação. */
const point=(x,z)=>new THREE.Vector3(x,0,z);
function lane(points){
  const curve=new THREE.CatmullRomCurve3(points.map(p=>point(...p)),false,"centripetal");
  curve.arcLengthDivisions=160;
  return curve;
}
const inbound=lane([[8.38,11.55],[9.52,11.55],[10.44,11.28],[10.97,10.5],
  [11.03,9.45],[11.34,8.7],[11.78,8.38],[12.05,8.35]]);
const outbound=lane([[12.05,8.35],[12.49,8.36],[13.16,8.68],[13.43,9.38],
  [13.45,10.48],[13.8,11.19],[14.55,11.55],[15.55,11.55],[17.4,11.55],[20.18,11.55]]);
function mileage(t,path,start){
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  let total=0,run=0,prev=start;
  for(let i=0;i<path.length;i++){
    const d=dist(prev,path[i]);total+=d;
    if(i<t.wp)run+=d;
    if(i===t.wp)run+=dist(prev,{x:t.wx,y:t.wy});
    prev=path[i];
  }
  return clamp01(run/total);
}
function drivePose(t){
  if(t.state==="rua"||t.state==="entrando"&&t.wx<ROAD.queueHead&&t.wp===0)
    return {x:t.wx-.82,z:11.55,ang:0,steer:0};
  if(t.state==="baia")return {x:12.05,z:8.35,ang:0,steer:0};
  const entering=t.state==="entrando",curve=entering?inbound:outbound;
  const u=entering?mileage(t,BAY_WP,{x:ROAD.queueHead,y:11.55}):mileage(t,EXIT_WP,BAY_WP[2]);
  const p=curve.getPointAt(u),v=curve.getTangentAt(u);
  const v2=curve.getTangentAt(Math.min(1,u+.09));
  const steer=Math.max(-.54,Math.min(.54,Math.atan2(v.x*v2.z-v.z*v2.x,v.dot(v2))));
  return {x:p.x,z:p.z,ang:Math.atan2(v.z,v.x),steer};
}
// Uma única carga sai do caminhão, presa às lingas do braço hidráulico.
// O progresso é o volume aceito pelo depósito, nunca o tempo de parede.
function makeHoist(){
  const g=new THREE.Group();scene.add(g);
  const pivot=new THREE.Vector3(11.72,.42,7.29);
  const dark=mat("#263344"),yellow=mat("#ffb315",{m:.24,r:.44});
  g.add(cylY(.32,.36,.42,12,dark,pivot.x,0,pivot.z));
  function link(radius,m){
    const mesh=M(new THREE.CylinderGeometry(radius,radius,1,8),m);
    g.add(mesh);
    const dir=new THREE.Vector3();
    return (a,b)=>{
      dir.subVectors(b,a);mesh.scale.y=Math.max(.001,dir.length());
      mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(_up,dir.normalize());
    };
  }
  const arm=link(.092,yellow),outer=link(.074,yellow),piston=link(.038,mat("#cfd7da",{m:.65}));
  const rope=link(.018,dark),slings=[link(.014,dark),link(.014,dark)];
  const block=new THREE.Group(),steel=new THREE.Group();g.add(block,steel);
  pallet(block,-.32,.32,-.27,.27,mat("#a67945"));
  B(block,-.3,.3,.14,.56,-.25,.25,mat("#ffffff",{map:TEX.brick}),{uv:[.48,.28]});
  bundle(steel,0,.04,0,1.68,10);
  const hook=M(new THREE.BoxGeometry(.14,.14,.14),dark);g.add(hook);
  let current=null,destination;
  const rest=new THREE.Vector3(11.42,1.04,7.31);
  return (truck,pose)=>{
    const metal=truck?.mat==="ferro";
    const t=truck?clamp01(1-truck.unloadLeft/Math.max(1,truck.qty-(truck.rejected||0))):0;
    const f=smooth((t-.27)/.44),reach=smooth(t/.12)-smooth((t-.89)/.11);
    const cargo=new THREE.Vector3((pose?.x||12.05)-(metal?.5:.95),.61,8.35);
    if(truck&&current!==truck){
      const slot=dyn.pallets.find(p=>!p.visible||p.scale.y<1)||dyn.pallets.at(-1);
      destination=metal?new THREE.Vector3(11.075,.56+Math.ceil(dyn.rebar.count/9)*.056,5.35):new THREE.Vector3(slot.userData.x,.14+.73*slot.scale.y,slot.userData.z);
    }
    current=truck;
    if(truck)cargo.lerp(destination,f);
    cargo.y+=(metal?1.17:1.52)*(smooth((t-.12)/.15)-smooth((t-.71)/.17));
    const attached=t>=.12&&t<.88;
    block.visible=attached&&!metal;steel.visible=attached&&metal;
    (metal?steel:block).position.copy(cargo);
    const pin=cargo.clone();pin.y+=metal?.68:.91;
    const tip=pin.clone();tip.y+=.38;tip.lerp(rest,1-reach);
    const elbow=new THREE.Vector3(11.77,lerp(1.55,3.28,reach),7.14);
    arm(pivot,elbow);outer(elbow,tip);
    piston(pivot.clone().lerp(elbow,.59),elbow.clone().lerp(tip,.28));
    hook.position.copy(pin);hook.visible=attached;rope(tip,attached?pin:tip);
    slings.forEach((set,i)=>{
      const end=cargo.clone();end.x+=(i?1:-1)*(metal?.52:.26);end.y+=metal?.12:.56;
      set(attached?pin:tip,attached?end:tip);
    });
  };
}
function unload(tk,pose,now,used){
  if(tk.mat!=="concreto"){
    dyn.hoist(tk,pose);used.add("hoist");return;
  }
  if(!dyn.hose){
    const s=DEPOT.silo;
    const path=new THREE.CatmullRomCurve3([[10.79,.91,8.35],[10.39,.55,8.35],[10.02,.09,8.07],
      [9.18,.09,7.62],[8.98,.09,6.4],[s.x,.28,s.z+.44],[s.x,1.07,s.z+.37]].map(p=>new THREE.Vector3(...p)));
    const tex=TEX.flow.clone();tex.wrapS=THREE.RepeatWrapping;tex.repeat.set(14,1);tex.needsUpdate=true;
    dyn.hose=M(new THREE.TubeGeometry(path,40,.064,8,false),new THREE.MeshStandardMaterial({map:tex,roughness:.72}));
    scene.add(dyn.hose);
  }
  dyn.hose.visible=true;dyn.hose.material.map.offset.x=-now*1.6;used.add("hose");
}
// Consolidar só malhas rígidas. Peças animadas mantêm os próprios pivôs.
function batchRigid(group,ignore=[]){
  const bins=new Map();
  for(const m of group.children){
    if(!m.isMesh||m.isInstancedMesh||Array.isArray(m.material)||m.material.transparent||ignore.includes(m))continue;
    const key=[m.material.id,m.castShadow,m.receiveShadow,Object.keys(m.geometry.attributes).sort().join()].join("/");
    if(!bins.has(key))bins.set(key,[]);
    bins.get(key).push(m);
  }
  for(const list of bins.values()){
    if(list.length<2)continue;
    const geometry=mergeGeometries(list.map(m=>{
      m.updateMatrix();
      const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
      return g.applyMatrix4(m.matrix);
    }));
    if(!geometry)continue;
    const first=list[0];
    group.add(M(geometry,first.material,first.castShadow,first.receiveShadow));
    for(const m of list){group.remove(m);if(m.geometry!==_cabGeo)m.geometry.dispose();}
  }
}
const hoisting={};
function liftPose(now){
  const q=hoisting;
  if(q.game!==S||q.day!==S.day||now<q.last){
    Object.assign(q,{game:S,day:S.day,last:now,age:0,job:null,seq:0});
    walkState.clear();
  }
  if(S.started&&S.phase==="dia"&&!S.paused&&!S.finished){
    if(q.job)q.age+=now-q.last;
    if(q.age>=13){q.job=null;q.seq++;q.age=0;}
    if(!q.job){
      const choices=["estrutura","alvenaria"].map(stage=>({stage,...frontRate(stage)})).filter(o=>o.rate>0&&o.floor!==null);
      if(choices.length)q.job=choices[q.seq%choices.length];
    }
  }
  q.last=now;
  const start=point(STAGING.x,STAGING.z),origin=point(CRANE.x,CRANE.z);
  const a=start.sub(origin),angle=Math.atan2(a.z,a.x);
  if(!q.job)return {ang:angle,r:a.length(),loaded:false,y:.04};
  const iron=q.job.stage==="estrutura",t=q.age/13;
  // A alvenaria recebe o palete pela fachada, sem atravessar a laje superior.
  const end=point(iron?4.28:5.08,iron?6.58:8.4).sub(origin);
  const ramp=(l,h)=>smooth((t-l)/(h-l));
  const f=ramp(.23,.45)-ramp(.7,.89);
  const floor=q.job.floor*FH+(iron&&q.job.floor===0?.22:.08);
  const reach=Math.max(floor+1.55,(q.job.floor+1)*FH+.46);
  const y=.04+(reach-.04)*(ramp(.07,.23)-ramp(.89,1))-(reach-floor)*(ramp(.45,.55)-ramp(.61,.7));
  return {ang:lerp(angle,Math.atan2(end.z,end.x),f),r:lerp(a.length(),end.length(),f),
    y,loaded:t<.59,kind:iron?"ferro":"blocos",staged:t>=.89};
}
/* ligação com o jogo                                                  */
/* ------------------------------------------------------------------ */
try{
  init();
  G.drawScene=frame;
  G.P3=(x,y,z)=>project(x,y,z);
  try{if(buildCards)buildCards();if(refreshAll)refreshAll();
    if(renderPlan&&document.getElementById("planBg")?.classList.contains("show"))renderPlan();}catch(e){console.warn("miniaturas 3D",e);}
  document.documentElement.classList.add("s3d");
  window.PRUMO3D={scene,camera,renderer,THREE};
}catch(e){
  console.warn("Prumo: WebGL indisponível.",e);
  if(tagLayer)tagLayer.remove();if(canvas)canvas.remove();const old=document.getElementById("scene");if(old)old.style.display="";
}
