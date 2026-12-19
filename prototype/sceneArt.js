/* Prumo · cena com a arte ilustrada (sprites)
   Desenha o canteiro com as peças de assets/arte (otimizadas em prototype/arte).
   Lê o mesmo estado do jogo e não muda regra nenhuma: só ajusta o caminho
   dos caminhões ao portão de entrada e ao de saída do cenário ilustrado.
   ?3d usa a cena 3D, ?2d a cena desenhada em código. */
const G=window;
const Q=location.search;
const ART="arte/";
const TAU=Math.PI*2;
const cl01=t=>Math.max(0,Math.min(1,t));
const lp=(a,b,t)=>a+(b-a)*t;
const sm=t=>{t=cl01(t);return t*t*(3-2*t);};
const hsh=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};

/* ------------------------------------------------------------------ */
/* peças                                                              */
/* ------------------------------------------------------------------ */
const TRUCK_TYPE={concreto:"betoneira",ferro:"ferro",blocos:"munck"};
const ROLES=["servente","pedreiro","armador"];
const ANIMS={andando:8,carregando:8,trabalhando:6,parado:4};
const names=[];
Object.values(TRUCK_TYPE).forEach(t=>{for(let k=0;k<8;k++){const kk=String(k).padStart(2,"0");names.push(`caminhoes/caminhao-${t}-${kk}`,`caminhoes/caminhao-${t}-vazio-${kk}`);}});
["predio-fundacao","andar-pilares-ferro","andar-pilares-concreto","andar-laje-forma","andar-laje-concreto",
 "andar-alvenaria-25","andar-alvenaria-50","andar-alvenaria-75","andar-alvenaria-100","andar-pronto","andar-pronto-noite",
 "terreo-pronto","terreo-pronto-noite","cobertura","andaime","tela-protecao"].forEach(n=>names.push("predio/"+n));
for(let k=0;k<8;k++)names.push("guindaste/guindaste-topo-0"+k);
["guindaste-base","guindaste-mastro","guindaste-moitao","carga-ferro","carga-blocos"].forEach(n=>names.push("guindaste/"+n));
for(let k=0;k<=6;k++)names.push("deposito/cavalete-ferro-"+k);
["silo","palete-blocos","palete-vazio"].forEach(n=>names.push("deposito/"+n));
ROLES.forEach(r=>Object.keys(ANIMS).forEach(a=>{names.push(`equipe/${r}-${a}`,`equipe/${r}-${a}-tras-direita`);}));
names.push("equipe/engenheiro-prancheta","equipe/engenheiro-prancheta-tras-direita");
["banheiro-quimico","gerador","tabuas","monte-areia","carrinho-de-mao","cone","banco-e-galao","placa-obra",
 "area-gourmet-25","area-gourmet-50","area-gourmet-100"].forEach(n=>names.push("objetos/"+n));
names.push("cenario/cenario-dia","cenario/cenario-noite","cenario/baia-descarga");

const IMG={};
function loadAll(){
  return Promise.all(names.map(n=>new Promise(res=>{
    const im=new Image();im.decoding="async";
    im.onload=()=>{IMG[n]=im;res();};im.onerror=()=>{console.warn("arte faltando",n);res();};
    im.src=ART+n+".webp";
  })));
}
/* Os arquivos otimizados têm metade do tamanho original; as âncoras
   abaixo estão em pixels do original. SC_OBJ = escala do original na cena. */
const HALF=2,SC_OBJ=.75;
/* desenha a peça com a âncora (em px do original) no ponto x,y da cena */
function spr(c,name,ax,ay,x,y,sc=SC_OBJ,flip=false,frame=null){
  const im=IMG[name];if(!im)return;
  const f=frame?frame:{sx:0,sy:0,sw:im.width,sh:im.height};
  const k=HALF*sc,w=f.sw*k,h=f.sh*k;
  if(flip){c.save();c.translate(x,y);c.scale(-1,1);c.drawImage(im,f.sx,f.sy,f.sw,f.sh,-ax*sc,-ay*sc,w,h);c.restore();}
  else c.drawImage(im,f.sx,f.sy,f.sw,f.sh,x-ax*sc,y-ay*sc,w,h);
}
/* caixa útil (pixels opacos) de cada quadro de caminhão, para ancorar no chão */
const BBOX={};
function measure(name){
  const im=IMG[name];if(!im)return null;
  const c=document.createElement("canvas");c.width=im.width;c.height=im.height;
  const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(im,0,0);
  const d=g.getImageData(0,0,im.width,im.height).data;let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let y=0;y<im.height;y+=2)for(let x=0;x<im.width;x+=2)if(d[(y*im.width+x)*4+3]>40){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  return BBOX[name]={x0:x0*HALF,y0:y0*HALF,x1:x1*HALF,y1:y1*HALF};
}

/* ------------------------------------------------------------------ */
/* layout do cenário ilustrado (px do cenário original, 2160 × 2340)   */
/* ------------------------------------------------------------------ */
const BG={w:2160,h:2340};
/* mundo do jogo → cenário: x ao longo da rua, z em profundidade, altura em px */
const X=xw=>60+xw*128.75;
const Y=zw=>zw<=10.5?470+(zw-3.9)*215.15:1890+(zw-10.5)*(2275-1890)/1.05;
const KH=95;                                   /* px por unidade de altura */
const BUILD={x:520,y:1300};                    /* quina da frente do térreo */
const FLOOR_STEP=330*SC_OBJ;
const CR={x:1060,y:1120};                      /* base do guindaste */
const PICK={x:1190,y:1320};                    /* área de içamento */
const BAYC={x:1000,y:1482};
const SILO={x:1390,y:1070,s:.55},RACK={x:1715,y:1050,s:.6};
const PAL={x:1555,y:1135,dx:205,dy:84,s:.6};
const RESV={x0:1790,x1:2030,y0:1570,y1:1830};
const RESTA={x0:175,x1:455,y0:1660,y1:1810};
const GATES=[515,1620];
const TIPS=[[724,-128],[530,180],[-26,296],[-532,180],[-724,-134],[-532,-366],[-30,-480],[530,-366]];

/* caminho dos caminhões: entram pelo portão da esquerda, descarregam
   no meio do lote e saem pelo da direita */
const XW=px=>(px-60)/128.75,ZW=py=>3.9+(py-470)/215.15;
function adaptRoute(){
  const gx=XW(GATES[0]),ex=XW(GATES[1]),bx=XW(BAYC.x)+.78,bz=ZW(BAYC.y);
  BAY_WP.length=0;BAY_WP.push({x:gx,y:11.55},{x:gx,y:ZW(1640)},{x:bx,y:bz});
  EXIT_WP.length=0;EXIT_WP.push({x:ex,y:bz},{x:ex,y:11.55},{x:21,y:11.55});
  if(ROAD){ROAD.queueHead=gx-1.05;ROAD.gateTrigger=gx-1.9;}
}

/* ------------------------------------------------------------------ */
/* tela                                                               */
/* ------------------------------------------------------------------ */
let stage,cv,ctx,layer,lctx,tagLayer,DPR=1;
const V={w:1,h:1};
const CAM={sc:.2,cx:1090,cy:1150,ready:false};
const USER={zoom:1,zoomT:1,px:0,py:0,pxT:0,pyT:0};
function resize(){
  const r=stage.getBoundingClientRect();V.w=Math.max(1,r.width);V.h=Math.max(1,r.height);
  DPR=Math.min(3,window.devicePixelRatio||1);
  [cv,layer].forEach(c=>{c.width=Math.round(V.w*DPR);c.height=Math.round(V.h*DPR);});
  cv.style.width=V.w+"px";cv.style.height=V.h+"px";
  CAM.ready=false;if(measureChrome)measureChrome();
}
function fit(dt,pivotY){
  const top=HUD_B||110,bot=DOCK_T||V.h-150,band=Math.max(140,bot-top);
  const cTop=Math.min(pivotY-60,330),cBot=2330;
  /* cobre sempre a largura; se não couber na altura, a rua fica rente ao dock e o topo passa por trás do HUD */
  let sc=Math.max(V.w/2160,Math.min(V.w/1950,band/(cBot-cTop)));
  let cy=(cTop+cBot)/2;const cx=1090;
  if((cBot-cTop)*sc>band)cy=cBot-(bot-(top+bot)/2)/sc;
  if(!CAM.ready){CAM.sc=sc;CAM.cy=cy;CAM.ready=true;}
  else{const k=Math.min(1,dt*1.5);CAM.sc=lp(CAM.sc,sc,k);CAM.cy=lp(CAM.cy,cy,k);}
  CAM.cx=cx;CAM.band=(top+bot)/2;
  const k2=Math.min(1,dt*10);USER.zoom=lp(USER.zoom,USER.zoomT,k2);USER.px=lp(USER.px,USER.pxT,k2);USER.py=lp(USER.py,USER.pyT,k2);
}
function T(x,y){const s=CAM.sc*USER.zoom;return[(x-CAM.cx-USER.px)*s+V.w/2,(y-CAM.cy-USER.py)*s+CAM.band];}
function clampUser(){USER.zoomT=Math.max(1,Math.min(2.8,USER.zoomT));
  const lim=x=>x*(1-1/USER.zoomT);USER.pxT=Math.max(-lim(900),Math.min(lim(900),USER.pxT));USER.pyT=Math.max(-lim(900),Math.min(lim(900),USER.pyT));}
function gestures(){
  const pts=new Map();let pinch0=null,moved=0,lastTap=0;
  cv.style.touchAction="none";
  cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;
    if(pts.size===2){const [a,b]=[...pts.values()];pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),z:USER.zoomT};}});
  cv.addEventListener("pointermove",e=>{if(!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size>=2&&pinch0){const [a,b]=[...pts.values()];USER.zoomT=pinch0.z*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(20,pinch0.d);clampUser();return;}
    const s=CAM.sc*USER.zoom;USER.pxT-=dx/s;USER.pyT-=dy/s;clampUser();});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch0=null;
    if(moved<6&&e.type==="pointerup"){const n=performance.now();if(n-lastTap<320){USER.zoomT=1;USER.pxT=USER.pyT=0;}lastTap=n;}};
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
  cv.addEventListener("wheel",e=>{e.preventDefault();USER.zoomT*=Math.exp(-e.deltaY*.0012);clampUser();},{passive:false});
}

/* ------------------------------------------------------------------ */
/* etiquetas DOM                                                      */
/* ------------------------------------------------------------------ */
const TAGS={};
function tag(id,cls){if(TAGS[id])return TAGS[id];const el=document.createElement("div");el.className="s3tag "+cls;tagLayer.appendChild(el);return TAGS[id]=el;}
function place(el,x,y,text,html){
  if(html!==undefined){if(el._h!==html){el.innerHTML=html;el._h=html;}}
  else if(el._t!==text){el.textContent=text;el._t=text;}
  el.style.display="";el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
}
function placeTagsArt(){
  const set=(id,x,y)=>{const el=document.getElementById(id);if(!el)return;const [sx,sy]=T(x,y);
    const key=Math.round(sx)+","+Math.round(sy);if(el._k===key)return;el._k=key;el.style.left=sx+"px";el.style.top=sy+"px";};
  set("tag-concreto",SILO.x,SILO.y-930*SILO.s-6);
  set("tag-ferro",RACK.x,RACK.y-345*RACK.s-6);
  set("tag-blocos",PAL.x+PAL.dx/2+90,PAL.y+150);
  for(let i=0;i<FLOORS;i++){
    const el=document.getElementById("floor-"+i);if(!el)continue;el.style.display=S.started?"":"none";
    const [sx,sy]=T(BUILD.x-390,BUILD.y-192-i*FLOOR_STEP-110);
    const x=Math.max(el.offsetWidth+3,sx),key=Math.round(x)+","+Math.round(sy);if(el._k===key)continue;el._k=key;el.style.left=x+"px";el.style.top=sy+"px";
  }
}

/* ------------------------------------------------------------------ */
/* desenho                                                            */
/* ------------------------------------------------------------------ */
let _last=0;
const items=[];
function add(y,f){items.push({y,f});}
function shadow(c,x,y,rx,ry,a=.22){c.save();c.fillStyle=`rgba(20,16,10,${a})`;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();c.restore();}

function floorLayers(i,td){
  const f=floorState(i),out=[];
  if(f.struct<=0)return out;
  const delivered=f.insp>=1,night=td.night>.35;
  if(delivered){out.push((i===0?"terreo-pronto":"andar-pronto")+(night?"-noite":""));return out;}
  out.push(f.struct<.42?"andar-pilares-ferro":"andar-pilares-concreto");
  if(f.mason>0)out.push("andar-alvenaria-"+(f.mason<.3?25:f.mason<.55?50:f.mason<.8?75:100));
  if(f.struct>=.62)out.push(f.struct<.86?"andar-laje-forma":"andar-laje-concreto");
  return out;
}
function drawBuilding(c,td,specsOnFloor){
  spr(c,"predio/predio-fundacao",600,850,BUILD.x,BUILD.y);
  const built=builtFloors(),done=S.floors.every(f=>f.insp>=1);
  for(let i=0;i<FLOORS;i++){
    const y=BUILD.y-i*FLOOR_STEP;
    const ls=floorLayers(i,td);
    ls.forEach(n=>spr(c,"predio/"+n,600,850,BUILD.x,y));
    (specsOnFloor[i]||[]).forEach(w=>drawWorker(c,w));
    if(S.started&&!done&&i<built){
      spr(c,"predio/andaime",600,850,BUILD.x,y);
      if(i===built-1)spr(c,"predio/tela-protecao",600,850,BUILD.x,y);
    }
  }
  if(done)spr(c,"predio/cobertura",600,850,BUILD.x,BUILD.y-FLOORS*FLOOR_STEP);
}
/* ciclo do guindaste: pega na área de içamento, gira, desce no andar, volta */
function craneState(now){
  const fr=fronts();
  const tf=S.started&&S.phase==="dia"?(fr.struct!==null?fr.struct:fr.mason):null;
  const ang=(x,y)=>Math.atan2(y-CR.y,x-CR.x),dist=(x,y)=>Math.hypot(x-CR.x,y-CR.y);
  if(tf===null){const a=ang(PICK.x,PICK.y)+Math.sin(now*.15)*.4;return{a,r:220,ground:PICK.y,lift:420,loaded:false,kind:null};}
  const drop={x:BUILD.x+((Math.floor(now/15))%3-1)*120,y:BUILD.y-192};
  const dropLift=tf*FLOOR_STEP;
  const pa=ang(PICK.x,PICK.y),pr=dist(PICK.x,PICK.y),da=ang(drop.x,drop.y),dr=dist(drop.x,drop.y);
  const dA=((da-pa+Math.PI*3)%TAU)-Math.PI,cyc=(now%15)/15,carry=dropLift+150;
  let a=pa,r=pr,lift=0,loaded=true,ground=PICK.y;
  if(cyc<.14)lift=lp(0,carry,sm(cyc/.14));
  else if(cyc<.40){const t=sm((cyc-.14)/.26);a=pa+dA*t;r=lp(pr,dr,t);lift=carry;ground=lp(PICK.y,drop.y,t);}
  else if(cyc<.52){a=da;r=dr;ground=drop.y;lift=lp(carry,dropLift,sm((cyc-.40)/.12));}
  else if(cyc<.6){a=da;r=dr;ground=drop.y;lift=dropLift;loaded=cyc<.56;}
  else if(cyc<.7){a=da;r=dr;ground=drop.y;lift=lp(dropLift,carry,sm((cyc-.6)/.1));loaded=false;}
  else if(cyc<.92){const t=sm((cyc-.7)/.22);a=da-dA*t;r=lp(dr,pr,t);lift=carry;ground=lp(drop.y,PICK.y,t);loaded=false;}
  else{lift=lp(carry,0,sm((cyc-.92)/.08));loaded=false;}
  return{a,r,ground,lift,loaded,kind:fr.struct!==null?"ferro":"blocos"};
}
function craneTop(){return BUILD.y-628-Math.max(1,builtFloors()+1)*FLOOR_STEP+90;}
function drawCrane(c,now,st){
  const py=craneTop();
  spr(c,"guindaste/guindaste-base",200,292,CR.x,CR.y);
  const step=314*SC_OBJ;
  for(let y=CR.y-176*SC_OBJ;y>py-step*.2;y-=step)spr(c,"guindaste/guindaste-mastro",80,392,CR.x,y);
  let k=Math.round(st.a/(Math.PI/4));k=((k%8)+8)%8;
  spr(c,"guindaste/guindaste-topo-0"+k,800,514,CR.x,py);
  /* carrinho, cabo e moitão */
  const tip=TIPS[k],j0=[0,-118*SC_OBJ],L=Math.hypot(tip[0],tip[1]+118)*SC_OBJ;
  const f=Math.max(.14,Math.min(1,st.r/Math.max(120,L*1.05)));
  const tx=CR.x+lp(j0[0],tip[0]*SC_OBJ,f),ty=py+lp(j0[1],tip[1]*SC_OBJ,f)+10;
  const hy=st.ground-st.lift-140;
  c.strokeStyle="rgba(28,32,40,.9)";c.lineWidth=3;c.beginPath();c.moveTo(tx-5,ty);c.lineTo(tx-5,hy);c.moveTo(tx+5,ty);c.lineTo(tx+5,hy);c.stroke();
  spr(c,"guindaste/guindaste-moitao",60,40,tx,hy,.55);
  if(st.loaded&&st.kind)spr(c,"guindaste/carga-"+st.kind,200,40,tx,hy+50,.55);
  return{tx,ty};
}
function truckFrame(tk,pose){
  const dx=Math.cos(pose.ang)*128.75,dy=Math.sin(pose.ang)*(Y(pose.z+.01)-Y(pose.z))*100;
  let k=Math.round(Math.atan2(dy,dx)/(Math.PI/4));k=((k%8)+8)%8;
  const load=tk.state==="baia"||tk.state==="saindo"?tk.unloadLeft/Math.max(1,tk.qty):1;
  const n=`caminhoes/caminhao-${TRUCK_TYPE[tk.mat]}-${load>.35?"":"vazio-"}${String(k).padStart(2,"0")}`;
  return n;
}
function drawTruck(c,tk,pose,x,y){
  const n=truckFrame(tk,pose);const b=BBOX[n]||measure(n);if(!b)return;
  const ax=(b.x0+b.x1)/2,ay=b.y1-(b.y1-b.y0)*.16;
  shadow(c,x,y+(b.y1-ay)*SC_OBJ*.55,(b.x1-b.x0)*SC_OBJ*.5,(b.y1-b.y0)*SC_OBJ*.16,.25);
  spr(c,n,ax,ay,x,y);
  return{top:y-(ay-b.y0)*SC_OBJ};
}
/* equipe */
function workerList(now){
  if(!S.started||S.phase==="noite")return[];
  const fr=fronts(),cs=crewSplit(),out=[],working=S.phase==="dia"&&!S.paused&&!S.finished,CAP=9;
  const dia=(f,a,b)=>({x:BUILD.x+(a-b)*384/2,y:BUILD.y-192-f*FLOOR_STEP+(a+b)*192/2});
  if(fr.struct!==null){const n=Math.min(cs.work.armador,CAP);
    for(let i=0;i<n;i++){const p=dia(fr.struct,-.55+(i%3)*.5,-.45+Math.floor(i/3)*.42);
      out.push({...p,role:"armador",anim:working?"trabalhando":"parado",dir:i%2?1:-1,ph:now*7+i*1.3,floor:fr.struct});}}
  if(fr.mason!==null){const n=Math.min(cs.work.pedreiro,CAP);
    for(let i=0;i<n;i++){const t=(i+.5)/Math.max(1,n);
      const x=lp(BUILD.x-384+40,BUILD.x-30,t),y=lp(BUILD.y-192+20,BUILD.y-12,t)-fr.mason*FLOOR_STEP+18;
      const carry=working&&i%3===1;
      out.push({x,y,role:"pedreiro",anim:carry?"carregando":(working?"trabalhando":"parado"),dir:i%2?1:-1,ph:now*7+i*1.7,floor:fr.mason});}}
  if(fr.insp!==null&&engineer())out.push({x:BUILD.x+40,y:BUILD.y+90,role:"engenheiro",anim:"prancheta",dir:-1,ph:now*5});
  const paths=[[1560,1300,PICK.x+40,PICK.y+30],[1700,1390,PICK.x-30,PICK.y+60],[1500,1260,780,1360],[1650,1300,760,1420],
               [1600,1370,PICK.x,PICK.y-10],[1450,1330,700,1400],[1520,1420,820,1450],[1680,1260,860,1330],[1470,1400,740,1470]];
  const nS=Math.min(cs.work.servente,CAP);
  for(let i=0;i<nS;i++){const p=paths[i%paths.length];
    if(working){const q=pingPong(now,.05,i*.37);const goingBack=q.dir<0;
      const x=lp(p[0],p[2],q.t),y=lp(p[1],p[3],q.t);const vx=(p[2]-p[0])*q.dir,vy=(p[3]-p[1])*q.dir;
      out.push({x,y,role:"servente",anim:goingBack?"andando":"carregando",dir:vx>=0?1:-1,back:vy<-Math.abs(vx)*.35,ph:now*9+i*1.6});
    }else out.push({x:p[0],y:p[1],role:"servente",anim:"parado",dir:-1,ph:now*3+i});}
  const idle=[];["armador","pedreiro","servente"].forEach(k=>{for(let i=0;i<Math.min(cs.idle[k],CAP);i++)idle.push(k);});
  idle.forEach((k,i)=>{const row=Math.floor(i/6),col=i%6;
    out.push({x:RESTA.x0+40+col*48+(row%2)*22,y:RESTA.y0+60+row*42,role:k,anim:"parado",dir:col%2?1:-1,ph:now*2.5+i*.7});});
  if(S.chars.pedro.active&&S.phase==="dia")out.push({x:760,y:1590,role:"pedreiro",anim:"parado",dir:-1,ph:now*2.4});
  return out;
}
function drawWorker(c,w){
  const nm=w.role==="engenheiro"?"equipe/engenheiro-prancheta":`equipe/${w.role}-${w.anim}`;
  const name=nm+(w.back?"-tras-direita":"");
  const im=IMG[name]||IMG[nm];if(!im)return;
  const n=w.role==="engenheiro"?6:ANIMS[w.anim]||4;
  const fi=Math.floor(Math.abs(w.ph))%n,fw=im.width/n;
  shadow(c,w.x,w.y,22,8,.2);
  spr(c,IMG[name]?name:nm,96,248,w.x,w.y,SC_OBJ,w.dir<0,{sx:fi*fw,sy:0,sw:fw,sh:im.height});
}

function frame(now,realNow){
  if(realNow===undefined)realNow=now;
  const dt=_last?Math.min(.1,Math.max(0,realNow-_last)):.016;_last=realNow;
  const td=timeOfDay(),night=td.night||0;
  if(!frame._mc||realNow-frame._mc>1){if(measureChrome)measureChrome();frame._mc=realNow;}
  const st=craneState(now);
  const pivotY=craneTop()-(480*SC_OBJ);
  fit(dt,pivotY);
  /* céu atrás do cenário */
  const [skyT,skyB]=skyColors(td);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  const g=ctx.createLinearGradient(0,0,0,V.h);g.addColorStop(0,skyT);g.addColorStop(.5,skyB);g.addColorStop(1,"#3b4048");
  ctx.fillStyle=g;ctx.fillRect(0,0,V.w,V.h);
  const s=CAM.sc*USER.zoom,[ox,oy]=T(0,0);
  const world=(c)=>{c.setTransform(DPR*s,0,0,DPR*s,DPR*ox,DPR*oy);c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";};
  world(ctx);
  /* cenário de dia e de noite, com transição */
  if(IMG["cenario/cenario-dia"])ctx.drawImage(IMG["cenario/cenario-dia"],0,0,BG.w,BG.h);
  if(night>0&&IMG["cenario/cenario-noite"]){ctx.globalAlpha=cl01(night*1.15);ctx.drawImage(IMG["cenario/cenario-noite"],0,0,BG.w,BG.h);ctx.globalAlpha=1;}
  if(S.raining){ctx.fillStyle="rgba(70,90,110,.28)";ctx.fillRect(0,0,BG.w,BG.h);}
  /* emenda suave entre o céu e o topo do cenário */
  const fg=ctx.createLinearGradient(0,-2,0,90);fg.addColorStop(0,skyB);fg.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=fg;ctx.fillRect(0,-2,BG.w,92);
  /* marcações no chão */
  spr(ctx,"cenario/baia-descarga",300,245,BAYC.x,BAYC.y,.9);
  ctx.save();ctx.strokeStyle="rgba(242,107,29,.7)";ctx.lineWidth=5;ctx.setLineDash([18,12]);ctx.strokeRect(PICK.x-110,PICK.y-55,220,110);
  if(!S.additive.accepted){ctx.strokeStyle="rgba(62,166,255,.85)";ctx.fillStyle="rgba(62,166,255,.10)";ctx.fillRect(RESV.x0,RESV.y0,RESV.x1-RESV.x0,RESV.y1-RESV.y0);ctx.strokeRect(RESV.x0,RESV.y0,RESV.x1-RESV.x0,RESV.y1-RESV.y0);}
  if(S.started){ctx.strokeStyle="rgba(242,107,29,.55)";ctx.fillStyle="rgba(242,107,29,.08)";ctx.fillRect(RESTA.x0,RESTA.y0,RESTA.x1-RESTA.x0,RESTA.y1-RESTA.y0);ctx.strokeRect(RESTA.x0,RESTA.y0,RESTA.x1-RESTA.x0,RESTA.y1-RESTA.y0);}
  ctx.restore();
  /* objetos ordenados pela base (de trás pra frente) */
  items.length=0;
  const lc=lctx;lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,layer.width,layer.height);world(lc);
  add(BUILD.y,c=>drawBuilding(c,td,byFloor));
  const workers=workerList(now),byFloor={};
  workers.forEach(w=>{if(w.floor!==undefined)(byFloor[w.floor]=byFloor[w.floor]||[]).push(w);else add(w.y,c=>drawWorker(c,w));});
  add(CR.y,c=>{frame._trolley=drawCrane(c,now,st);});
  add(SILO.y,c=>{spr(c,"deposito/silo",300,992,SILO.x,SILO.y,SILO.s);
    const cf=cl01(S.stock.concreto/MATERIALS.concreto.cap),x=SILO.x+70,y0=SILO.y-300,y1=SILO.y-760;
    c.fillStyle="rgba(20,30,45,.75)";c.fillRect(x-9,y1-4,18,y0-y1+8);c.fillStyle=cf<.12?"#ff5a4a":"#9fd0ff";c.fillRect(x-6,y0-(y0-y1)*cf,12,(y0-y1)*cf);});
  add(RACK.y,c=>spr(c,"deposito/cavalete-ferro-"+Math.ceil(cl01(S.stock.ferro/MATERIALS.ferro.cap)*6),350,341,RACK.x,RACK.y,RACK.s));
  const P=DEPOT.pallets,per=MATERIALS.blocos.cap/(P.cols*P.rows),nb=Math.ceil(S.stock.blocos/per-.05);
  for(let r=0;r<4;r++)for(let col=0;col<2;col++){
    const idx=(3-r)*2+col,full=idx<nb,x=PAL.x+col*PAL.dx+r*24,y=PAL.y+r*PAL.dy;
    add(y,c=>spr(c,full?"deposito/palete-blocos":"deposito/palete-vazio",150,252,x,y,PAL.s));}
  if(S.started&&st.kind)add(PICK.y+30,c=>spr(c,"guindaste/carga-"+st.kind,200,242,PICK.x,PICK.y+30,.6));
  /* objetos do canteiro */
  [["banheiro-quimico",215,1560,.6],["gerador",905,1395,.5],["tabuas",700,1475,.55],["monte-areia",330,1470,.6],["carrinho-de-mao",430,1560,.45]]
    .forEach(([n,x,y,sc])=>add(y,c=>spr(c,"objetos/"+n,200,392,x,y,sc)));
  if(S.started)add(RESTA.y0+20,c=>spr(c,"objetos/banco-e-galao",200,392,RESTA.x1-70,RESTA.y0+30,.5));
  add(1975,c=>{spr(c,"objetos/placa-obra",200,392,250,1975,.62);
    c.save();c.fillStyle="#17304d";c.font="900 44px 'Barlow Condensed',Barlow,sans-serif";c.textAlign="center";c.fillText("OBRA",252,1810);c.fillText("PRUMO",252,1855);
    c.fillStyle="#f26b1d";c.fillRect(185,1870,135,10);c.restore();});
  [GATES[0]-150,GATES[0]+150,GATES[1]-150,GATES[1]+150].forEach(x=>add(1925,c=>spr(c,"objetos/cone",200,392,x,1925,.22)));
  if(S.additive.accepted){const t=S.additive.done?1:cl01(1-(S.additive.dueDay-S.day-(S.hour-DAY_START)/11)/2);
    const n=S.additive.done?"area-gourmet-100":t<.45?"area-gourmet-25":t<.8?"area-gourmet-50":"area-gourmet-100";
    add(RESV.y1-40,c=>spr(c,"objetos/"+n,200,392,(RESV.x0+RESV.x1)/2,RESV.y1-40,.65));}
  /* caminhões */
  const used=new Set();
  S.trucks.forEach(tk=>{if(tk.spawnIn>0)return;const pose=truckPose(tk);const x=X(pose.x),y=Y(pose.z);
    add(y,c=>{const r=drawTruck(c,tk,pose,x,y);if(!r)return;
      const unloading=tk.state==="baia"&&tk.unloadLeft>.01&&S.stock[tk.mat]<MATERIALS[tk.mat].cap-.01;
      if(unloading)unloadFx(c,tk,x,y,realNow);
      if(tk.state==="baia"){const frac=1-tk.unloadLeft/Math.max(1,tk.qty-(tk.rejected||0));const [sx,sy]=T(x,r.top-10);
        place(tag("bar"+tk.id,"s3bar"),sx,sy,null,'<i style="width:'+Math.round(cl01(frac)*100)+'%"></i>');used.add("bar"+tk.id);}
      if(tk.rejected&&(tk.state==="baia"||tk.state==="saindo")){const [sx,sy]=T(x,r.top-40);
        place(tag("full"+tk.id,"s3full"),sx,sy,"CHEIO · volta "+tk.rejected+" "+MATERIALS[tk.mat].unit);used.add("full"+tk.id);}
    });});
  items.sort((a,b)=>a.y-b.y).forEach(it=>it.f(lc));
  /* noite: escurece só os objetos (o cenário noturno já vem pintado) */
  if(night>0){lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation="source-atop";lc.fillStyle=`rgba(14,24,56,${.5*night})`;lc.fillRect(0,0,layer.width,layer.height);lc.globalCompositeOperation="source-over";}
  if(td.warm>0&&night<.5){lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation="source-atop";lc.fillStyle=`rgba(255,${td.morning?160:120},70,${.13*td.warm})`;lc.fillRect(0,0,layer.width,layer.height);lc.globalCompositeOperation="source-over";}
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(layer,0,0);
  /* luz quente do fim de tarde sobre o cenário */
  if(td.warm>0&&night<.5){ctx.fillStyle=`rgba(255,${td.morning?150:110},70,${.1*td.warm})`;ctx.fillRect(0,0,cv.width,cv.height);}
  if(S.raining)rain(realNow);
  if(S.floors.every(f=>f.insp>=1))confetti(realNow);
  /* parados */
  const info=idleInfo();
  if(S.started&&!S.finished&&!S.freePlay&&S.phase==="dia"&&info.people>0){const [sx,sy]=T((RESTA.x0+RESTA.x1)/2,RESTA.y0-10);
    place(tag("rest","s3rest"),sx,sy,"☕ "+info.people+" parado"+(info.people>1?"s":""));used.add("rest");}
  Object.keys(TAGS).forEach(k=>{if(!used.has(k))TAGS[k].style.display="none";});
  placeTagsArt();
}
function unloadFx(c,tk,x,y,realNow){
  if(tk.mat==="concreto"){
    const a=[x-150,y-120],b=[SILO.x-60,SILO.y-930*SILO.s+30],m=[(a[0]+b[0])/2,Math.min(a[1],b[1])-160];
    c.save();c.lineCap="round";c.strokeStyle="#3d444e";c.lineWidth=16;c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...m,...b);c.stroke();
    c.strokeStyle="#aab2bb";c.lineWidth=7;c.setLineDash([22,26]);c.lineDashOffset=-realNow*120;c.beginPath();c.moveTo(...a);c.quadraticCurveTo(...m,...b);c.stroke();c.restore();
  }else{
    const to=tk.mat==="ferro"?[RACK.x,RACK.y-120]:[PAL.x+110,PAL.y+40];
    for(let i=0;i<3;i++){const ph=(realNow*.8+i/3)%1;
      const px=lp(x,to[0],ph),py=lp(y-120,to[1],ph)-Math.sin(ph*Math.PI)*220;
      spr(c,"guindaste/carga-"+(tk.mat==="ferro"?"ferro":"blocos"),200,140,px,py,.32);}
  }
}
const DROPS=Array.from({length:140},(_,i)=>({x:hsh(i)*1,y:hsh(i*3),s:.7+hsh(i*7)*.6}));
function rain(t){ctx.save();ctx.strokeStyle="rgba(210,228,245,.55)";ctx.lineWidth=1.2*DPR;ctx.beginPath();
  DROPS.forEach(d=>{const x=d.x*cv.width,y=((d.y+t*1.6*d.s)%1)*cv.height;ctx.moveTo(x,y);ctx.lineTo(x-4*DPR,y+16*DPR);});ctx.stroke();ctx.restore();}
function confetti(t){const cols=["#ffc531","#f26b1d","#37c978","#3ea6ff","#ff5a8a","#ffffff"];
  const [cx,cy]=T(BUILD.x,BUILD.y-FLOORS*FLOOR_STEP-300);
  for(let i=0;i<46;i++){const ph=(t*.35+i*.137)%1;const x=cx+Math.sin(i*12.9)*V.w*.3+Math.sin(t*2+i)*8,y=cy+ph*V.h*.45;
    ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.translate(x,y);ctx.rotate(t*3+i);ctx.globalAlpha=1-ph;ctx.fillStyle=cols[i%6];ctx.fillRect(-4,-2,8,4);ctx.restore();}}

/* ------------------------------------------------------------------ */
/* interface: retratos, caminhões dos cartões e ícones                 */
/* ------------------------------------------------------------------ */
function uiArt(){
  const IU=ART+"interface/";
  Object.keys(CHARACTERS).forEach(k=>{CHAR_IMG[k]=IU+"retrato-"+k+".webp";});
  Object.keys(MATERIALS).forEach(k=>{TRUCK_IMG[k]=ART+"caminhoes/caminhao-"+TRUCK_TYPE[k]+"-01.webp";});
  const ico=(sel,n)=>document.querySelectorAll(sel).forEach(el=>{const svg=el.querySelector("svg");if(svg){const im=document.createElement("img");im.src=IU+n+".svg";im.alt="";im.className="art-ico";svg.replaceWith(im);}});
  ico('[data-dock="equipe"]',"icone-equipe");ico('[data-dock="entregas"]',"icone-materiais");ico('[data-dock="contratos"]',"icone-contratos");
  ico(".cal","icone-calendario");ico(".gear-btn","icone-config");
  const coin=document.querySelector(".coin");if(coin)coin.innerHTML='<img class="art-ico" src="'+IU+'icone-dinheiro.svg" alt="R$">';
  if(G.crewIcon){const old=G.crewIcon;G.crewIcon=k=>ROLES.includes(k)?'<img class="art-ico" src="'+IU+'icone-'+k+'.svg" alt="">':old(k);}
  /* abertura ilustrada e logo */
  const tb=document.getElementById("titleBg");
  if(tb){tb.classList.add("art");tb.style.setProperty("--abertura",`url("${IU}abertura.webp")`);
    const lg=tb.querySelector(".title-logo");if(lg)lg.innerHTML='<img src="'+IU+'logo-prumo.svg" alt="PRUMO" class="art-logo">';}
}

/* ------------------------------------------------------------------ */
/* ligação com o jogo                                                  */
/* ------------------------------------------------------------------ */
async function start(){
  if(/[?&](2d|3d)\b/.test(Q))return;
  stage=document.getElementById("stage");const old=document.getElementById("scene");
  cv=document.createElement("canvas");cv.id="sceneArt";cv.setAttribute("aria-label",old.getAttribute("aria-label")||"");
  cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
  layer=document.createElement("canvas");lctx=layer.getContext("2d");
  uiArt();
  try{buildCards&&buildCards();refreshAll&&refreshAll();}catch(e){console.warn(e);}
  await loadAll();
  if(!IMG["cenario/cenario-dia"]){console.warn("Prumo: arte não carregou, seguindo com a cena 2D.");return;}
  Object.keys(IMG).filter(n=>n.startsWith("caminhoes/")).forEach(measure);
  adaptRoute();
  old.style.display="none";old.after(cv);ctx=cv.getContext("2d");
  tagLayer=document.createElement("div");tagLayer.id="s3tags";tagLayer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:11;overflow:hidden";cv.after(tagLayer);
  window.addEventListener("resize",resize);resize();gestures();
  G.drawScene=frame;G.placeTags=placeTagsArt;
  document.documentElement.classList.add("art-scene");
  try{if(document.getElementById("planBg")?.classList.contains("show"))renderPlan&&renderPlan();}catch(e){}
  window.PRUMO_ART={IMG,CAM,USER};
}
start().catch(e=>console.warn("Prumo: cena ilustrada indisponível.",e));
