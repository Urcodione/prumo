/* Prumo · cena com a arte ilustrada (sprites)
   Desenha o canteiro com as peças de assets/arte (otimizadas em prototype/arte).
   Lê o mesmo estado do jogo e não muda regra nenhuma: só ajusta o caminho
   dos caminhões ao portão de entrada e ao de saída do cenário ilustrado.
   3D por padrão, ?arte para sprites, ?2d para o desenho em código. */
const G=window;
const Q=location.search;
const ART="arte/";
G.prumoCityArt=()=>({"Passo Fundo":"passo-fundo",Lisboa:"lisboa","Nova York":"hudson",Manaus:"manaus",Sapporo:"sapporo",Dubai:"dubai"})[project.city];
// No pacote offline o mapa de imagens é injetado neste módulo.
if(typeof assets!=="undefined") G.PRUMO_SCENERY=Object.fromEntries(
  Object.entries(assets).filter(([path])=>path.startsWith("arte/cenario/"))
);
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
 "arbusto-1","arbusto-2","area-gourmet-25","area-gourmet-50","area-gourmet-100"].forEach(n=>names.push("objetos/"+n));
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


const BUILD={x:520,y:1300};                    /* quina da frente do térreo */
const FLOOR_STEP=330*SC_OBJ;
const CR={x:1060,y:1120};                      /* base do guindaste */
const PICK={x:1190,y:1320};                    /* área de içamento */
const BAYC={x:1040,y:1565};
const SILO={x:1390,y:1070,s:.55},RACK={x:1715,y:1050,s:.6};
const PAL={x:1555,y:1135,dx:205,dy:84,s:.6};
const RESV={x0:1790,x1:2030,y0:1570,y1:1830};
const RESTA={x0:95,x1:360,y0:1590,y1:1760};
const GATES=[515,1620];

/* caminho dos caminhões: entram pelo portão da esquerda, descarregam
   no meio do lote e saem pelo da direita */
const XW=px=>(px-60)/128.75,ZW=py=>3.9+(py-470)/215.15;
function adaptRoute(){
  // Coordenadas lógicas da v8. A baia ilustrada é projetada por routePose.
  const gx=XW(GATES[0]),ex=XW(GATES[1]),bx=XW(1000)+.78,bz=ZW(1482);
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
  DPR=Math.min(2,window.devicePixelRatio||1);
  [cv,layer].forEach(c=>{c.width=Math.round(V.w*DPR);c.height=Math.round(V.h*DPR);});
  cv.style.width=V.w+"px";cv.style.height=V.h+"px";
  frame.frozen=null;CAM.ready=false;if(measureChrome)measureChrome();
}
function fit(dt,pivotY,gestureDt){
  const top=(HUD_B||110)+(builtFloors()>3?50:-22),bot=DOCK_T||V.h-150,band=Math.max(140,bot-top);
  const cTop=Math.min(pivotY-20,-370),cBot=2330;
  const sc=Math.min(V.w/1950,band/(cBot-cTop+60));
  let cy=Math.max((cTop+cBot)/2,cBot-band/(2*sc)+15);const cx=1080;
  if((cBot-cTop)*sc>band)cy=cBot-(bot-(top+bot)/2)/sc;
  if(!CAM.ready){CAM.sc=sc;CAM.cy=cy;CAM.ready=true;}
  else{const k=Math.min(1,dt*1.5);CAM.sc=lp(CAM.sc,sc,k);CAM.cy=lp(CAM.cy,cy,k);}
  CAM.cy=Math.max(CAM.cy,2340-(bot-(top+bot)/2)/CAM.sc);CAM.cx=cx;CAM.band=(top+bot)/2;
  const k2=Math.min(1,gestureDt*10);USER.zoom=lp(USER.zoom,USER.zoomT,k2);USER.px=lp(USER.px,USER.pxT,k2);USER.py=lp(USER.py,USER.pyT,k2);
}
function T(x,y){const s=CAM.sc*USER.zoom;return[(x-CAM.cx-USER.px)*s+V.w/2,(y-CAM.cy-USER.py)*s+CAM.band];}
function clampUser(){USER.zoomT=Math.max(1,Math.min(2.8,USER.zoomT));
  const lim=x=>x*(1-1/USER.zoomT);USER.pxT=Math.max(-lim(900),Math.min(lim(900),USER.pxT));USER.pyT=Math.max(-lim(900),Math.min(lim(900),USER.pyT));}
function gestures(){
  const pts=new Map();let pinch0=null,moved=0,lastTap=0;
  cv.style.touchAction="none";
  cv.addEventListener("pointerdown",e=>{if(S.decisionOpen)return;cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=0;
    if(pts.size===2){const [a,b]=[...pts.values()];pinch0={d:Math.hypot(a.x-b.x,a.y-b.y),z:USER.zoomT};}});
  cv.addEventListener("pointermove",e=>{if(S.decisionOpen||!pts.has(e.pointerId))return;const p=pts.get(e.pointerId);
    const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(pts.size>=2&&pinch0){const [a,b]=[...pts.values()];USER.zoomT=pinch0.z*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(20,pinch0.d);clampUser();return;}
    const s=CAM.sc*USER.zoom;USER.pxT-=dx/s;USER.pyT-=dy/s;clampUser();});
  const up=e=>{pts.delete(e.pointerId);if(pts.size<2)pinch0=null;
    if(!S.decisionOpen&&moved<6&&e.type==="pointerup"){const n=performance.now();if(n-lastTap<320){USER.zoomT=1;USER.pxT=USER.pyT=0;}lastTap=n;}};
  cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
  cv.addEventListener("wheel",e=>{if(S.decisionOpen)return;e.preventDefault();USER.zoomT*=Math.exp(-e.deltaY*.0012);clampUser();},{passive:false});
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
  const set=(id,x,y)=>{const el=document.getElementById(id);if(!el)return;let [sx,sy]=T(x,y);
    // Mesmo recuando para mostrar as torres, os três estoques continuam separados e tocáveis.
    const half=el.offsetWidth/2+4;
    sx=Math.max(half,Math.min(V.w-half,sx));
    if(id==="tag-ferro")sy=Math.max(sy,T(SILO.x,SILO.y-930*SILO.s-6)[1]+29);
    const key=Math.round(sx)+","+Math.round(sy);if(el._k===key)return;el._k=key;el.style.left=sx+"px";el.style.top=sy+"px";};
  set("tag-concreto",SILO.x,SILO.y-930*SILO.s-6);
  set("tag-ferro",RACK.x+22,RACK.y-274);
  set("tag-blocos",PAL.x+PAL.dx/2+70,PAL.y+306);
  // Ao afastar a câmera, dê preferência às frentes ativas. O zoom restaura as etiquetas intermediárias.
  const occupied=[],front=new Set(Object.values(fronts()));
  const placeFloor=i=>{
    const el=document.getElementById("floor-"+i);if(!el||el.hidden)return;
    const [sx,sy]=T(BUILD.x-390,BUILD.y-192-i*FLOOR_STEP-110);
    if(!S.started||occupied.some(y=>Math.abs(y-sy)<26)){el.style.display="none";return;}
    el.style.display="";occupied.push(sy);
    const x=Math.min(V.w-9,Math.max(el.offsetWidth+9,sx)),key=Math.round(x)+","+Math.round(sy);if(el._k===key)return;el._k=key;el.style.left=x+"px";el.style.top=sy+"px";
  };
  for(let i=FLOORS-1;i>=0;i--)if(front.has(i))placeFloor(i);
  for(let i=FLOORS-1;i>=0;i--)if(!front.has(i))placeFloor(i);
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
  const delivered=(f.finish??f.insp)>=1,night=td.night>.35;
  if(delivered){out.push((i===0?"terreo-pronto":"andar-pronto")+(night?"-noite":""));return out;}
  out.push(f.struct<.42?"andar-pilares-ferro":"andar-pilares-concreto");
  if(f.mason>0)out.push("andar-alvenaria-"+(f.mason<.3?25:f.mason<.55?50:f.mason<.8?75:100));
  if(f.struct>=.62)out.push(f.struct<.86?"andar-laje-forma":"andar-laje-concreto");
  return out;
}
function drawBuilding(c,td,specsOnFloor){
  spr(c,"predio/predio-fundacao",600,850,BUILD.x,BUILD.y);
  const built=builtFloors(),done=S.floors.every(floorReady);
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
/* O giro e o cabo usam o mesmo ponto 3D. Um ciclo mantém seu destino
   mesmo quando outra frente fica disponível durante o içamento. */
const turn={};
function craneState(now){
  if(turn.game!==S || now<turn.last || turn.day!==S.day){
    Object.assign(turn,{game:S,last:now,day:S.day,elapsed:0,job:null,count:0,top:craneTop()});
  }
  const dt=Math.max(0,now-turn.last);
  turn.last=now;
  turn.top=lp(turn.top??craneTop(),craneTop(),1-Math.exp(-dt*2));
  const active=S.started&&S.phase==="dia"&&!S.finished;
  if(active && turn.job && !S.paused){
    turn.elapsed+=dt;
    if(turn.elapsed>=13){turn.job=null;turn.elapsed=0;turn.count++;}
  }
  if(active && !turn.job && !S.paused){
    const choices=["estrutura","alvenaria"].map(id=>frontRate(id)).filter(f=>f.floor!=null&&f.rate>0);
    if(choices.length){
      const f=choices[turn.count%choices.length];
      const iron=f.floor===fronts().struct;
      turn.job={floor:f.floor,kind:iron?"ferro":"blocos"};
    }
  }
  const job=turn.job,t=turn.elapsed/13;
  const phase=(a,b)=>sm((t-a)/(b-a));
  const angle=(x,y)=>Math.atan2((y-CR.y)*2,x-CR.x);
  const radius=(x,y)=>Math.hypot(x-CR.x,(y-CR.y)*2);
  const a0=angle(PICK.x,PICK.y),x1=BUILD.x+90,y1=BUILD.y-164;
  const travel=phase(.23,.46)-phase(.71,.9);
  const a=lp(a0,angle(x1,y1),travel);
  const r=lp(radius(PICK.x,PICK.y),radius(x1,y1),travel);
  const z=(job?.floor||0)*FLOOR_STEP;
  const lift=(z+194)*(phase(.07,.23)-phase(.46,.56)+phase(.61,.71)-phase(.9,1))
             +z*(phase(.46,.56)-phase(.61,.71));
  const x=CR.x+r*Math.cos(a),ground=CR.y+r*Math.sin(a)*.5;
  return {top:turn.top,a,r,x,ground,y:Math.max(ground-lift,turn.top+r*Math.sin(a)*.5+194),kind:job?.kind,loaded:!!job&&t<.59,
    release:job&&t>=.59?1-phase(.62,.70):0};
}
function craneTop(){
  return 295-Math.max(0,builtFloors()-1)*FLOOR_STEP;
}
function line(c,color,w,...pts){
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.stroke();
}
function craneTower(c,py){
  shadow(c,CR.x+14,CR.y-29,115,44,.23);
  spr(c,"guindaste/guindaste-base",200,292,CR.x,CR.y);
  const bottom=CR.y-80,step=314*SC_OBJ;
  c.save();c.beginPath();c.rect(CR.x-80,py,160,bottom-py+45);c.clip();
  for(let y=bottom+32;y>py;y-=step)spr(c,"guindaste/guindaste-mastro",80,392,CR.x,y);
  c.restore();
}
function drawCrane(c,st,py){
  const u=Math.cos(st.a),v=Math.sin(st.a)*.5;
  const pt=(d,h=0)=>[CR.x+d*u,py+d*v-h];
  const gold="#ffb923",edge="#995018";
  c.save();c.lineJoin="round";c.lineCap="round";
  // Duas longarinas e diagonais de treliça com projeção contínua.
  for(const h of [0,43]){
    line(c,edge,12,pt(-236,h),pt(628,h));
    line(c,gold,7,pt(-236,h+2),pt(628,h+2));
  }
  for(let i=-5;i<13;i++){
    const a=pt(i*48,(i&1)*43),b=pt((i+1)*48,43-(i&1)*43);
    line(c,edge,7,a,b);line(c,gold,4,a,b);
  }
  line(c,"#46505a",4,pt(-228,43),pt(0,150),pt(582,43));
  line(c,"#46505a",3,pt(0,150),pt(290,43));
  line(c,edge,17,[CR.x-29,py],pt(0,150),[CR.x+29,py]);
  line(c,gold,11,[CR.x-29,py],pt(0,150),[CR.x+29,py]);
  const [bx,by]=pt(-219);
  c.fillStyle="#55616e";c.fillRect(bx-37,by-52,74,74);
  for(let i=0;i<3;i++){c.fillStyle="#a8b1b5";c.fillRect(bx-36+i*24,by-52,20,57);}
  c.fillStyle=edge;c.fillRect(CR.x-52,py-39,104,73);
  c.fillStyle=gold;c.fillRect(CR.x-52,py-44,104,67);
  c.fillStyle="#224452";c.fillRect(CR.x-44,py-36,53,39);
  c.fillStyle="#8bcedc";c.fillRect(CR.x-40,py-33,39,9);
  const tx=st.x,ty=pt(st.r)[1],hy=st.y-168;
  c.fillStyle="#263645";c.fillRect(tx-22,ty-4,44,20);
  for(const dx of [-5,5])line(c,"#273744",3,[tx+dx,ty+8],[tx+dx,hy]);
  spr(c,"guindaste/guindaste-moitao",60,40,tx,hy,.55);
  if(st.loaded||st.release){
    c.globalAlpha=st.loaded?1:st.release;
    const y=st.loaded?st.y:BUILD.y-164-turn.job.floor*FLOOR_STEP;
    spr(c,"guindaste/carga-"+st.kind,200,242,tx,y,.55);
  }
  c.restore();
}
/* Cotas em pixels do cenário. Os waypoints continuam governando o tempo
   da entrega. A curva arredonda cada quina sem alterar a simulação. */
const roadY=2218;
function routePose(t){
  const [a,b]=GATES,h=BAYC.y,road=roadY;
  const x=X(t.wx),z=t.wy;
  const inside=t.state==="entrando",out=t.state==="saindo";
  // Percorrer a mesma distância lógica da v8, mesmo nas curvas.
  const path=inside?BAY_WP:EXIT_WP;
  const start=inside?BAY_WP[0]:BAY_WP[2];
  const corner=inside?1:0;
  const mid=path[corner],finish=path[corner+1];
  const length=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
  const progress=()=>{
    const here={x:t.wx,y:z};
    const d=length(start,mid),total=d+length(mid,finish);
    return cl01((t.wp===corner?length(start,here):d+length(mid,here))/total);
  };
  function bend(cx,cy,dx,dy,progress){
    const r=172;
    if(progress<=-r)return {x:cx+dx*progress,y:cy+dy*progress,ang:Math.atan2(dy,dx)};
    if(progress>=r)return {x:cx-dy*progress,y:cy+dx*progress,ang:Math.atan2(dx,-dy)};
    const f=(progress+r)/(2*r);
    return {x:cx-r*(dx*(1-f)**2+dy*f*f),y:cy-r*(dy*(1-f)**2-dx*f*f),
      ang:Math.atan2(dy*(1-f)+dx*f,dx*(1-f)-dy*f)};
  }
  // Curva para a esquerda, refletida no eixo da pista.
  function left(cx,cy,progress){
    const p=bend(cx,cy,1,0,progress);
    return {x:p.x,y:2*cy-p.y,ang:-p.ang};
  }
  if(t.state==="rua"||(inside&&t.wp===0))return left(a,road,x-a);
  if(inside){
    const d=progress()*(road-h+BAYC.x-a);
    return d<(road-h)/2?left(a,road,d):bend(a,h,0,-1,d-(road-h));
  }
  if(!out)return {x:BAYC.x,y:h,ang:0};
  if(t.wp<2){
    const d=progress()*(b-BAYC.x+road-h)-(b-BAYC.x);
    if(d<(road-h)/2)return bend(b,h,1,0,d);
    const p=bend(b,road,0,-1,d-(road-h));
    return {x:p.x,y:2*road-p.y,ang:-p.ang};
  }
  return exitTurn(x);
}
function exitTurn(x){
  const r=172,d=x-GATES[1];
  if(d>=r)return {x,y:roadY,ang:0};
  const f=(d+r)/(2*r);
  return {x:GATES[1]+r*f*f,y:roadY-r*(1-f)**2,ang:Math.atan2(1-f,f)};
}
const TRUCK_SCALE=.62;
function drawTruck(c,tk,pose,x,y,now,night){
  const theta=Math.atan2(2*Math.sin(pose.ang),Math.cos(pose.ang));
  const k=(Math.round(theta/(Math.PI/4))+8)%8;
  const partial=(tk.rejected||0)>0;
  const empty=!partial&&(tk.state==="saindo"||(tk.state==="baia"&&tk.unloadLeft<.91*tk.qty));
  const name="caminhoes/caminhao-"+TRUCK_TYPE[tk.mat]+(empty?"-vazio-":"-")+"0"+k;
  const b=BBOX[name];if(!b)return;
  // Projeção ortográfica do modelo: eixo dianteiro +2,83 m,
  // traseiro -2,89 m. A altura da carga não participa da âncora.
  const a=k*Math.PI/4,co=Math.cos(a),si=Math.sin(a),m=67.5*TRUCK_SCALE;
  const anchor=angle=>504-67.5*(.5*(2.86*Math.abs(Math.sin(angle))+1.27*Math.abs(Math.cos(angle)))+.075);
  const ay=anchor(a);
  const ground=(u,v)=>[x+m*(co*u-si*v),y+m*.5*(si*u+co*v)];
  c.save();
  const corners=[[-4,-1.2],[4,-1.2],[4,1.2],[-4,1.2]].map(([u,v])=>ground(u,v));
  for(const d of [14,0]){
    c.beginPath();
    corners.forEach(([px,py],i)=>c[i?"lineTo":"moveTo"](px+d,py-d*.25));
    c.closePath();c.fillStyle=d?"#31221830":"#241f1c59";c.fill();
  }
  for(const u of [-2.89,-1.62,2.83])for(const v of [-1.05,1.05]){
    const [px,py]=ground(u,v);shadow(c,px,py,20,7,.57);
  }
  if(night>.18){
    const [hx,hy]=ground(4,0);
    const beam=c.createRadialGradient(hx,hy,2,hx,hy,215);
    beam.addColorStop(0,"rgba(255,238,169,"+night*.8+")");beam.addColorStop(1,"#ffe4a000");
    c.fillStyle=beam;c.beginPath();c.moveTo(hx,hy);
    for(const z of [-2.6,2.6])c.lineTo(...ground(10,z));c.fill();
  }
  // Transição curta entre as oito vistas, centrada na mesma pegada.
  const residual=theta/(Math.PI/4)-Math.round(theta/(Math.PI/4));
  const blend=.5*sm((Math.abs(residual)-.27)/.23);
  if(blend>0){
    const next=(k+Math.sign(residual)+8)%8;
    c.globalAlpha=1-blend;
    spr(c,name,384,ay,x,y,TRUCK_SCALE);
    c.globalAlpha=blend;
    spr(c,name.slice(0,-1)+next,384,anchor(next*Math.PI/4),x,y,TRUCK_SCALE);
    c.globalAlpha=1;
  }else spr(c,name,384,ay,x,y,TRUCK_SCALE);
  // O giro do cubo acompanha a distância real, inclusive ao acelerar o jogo.
  const hub=motion.get(tk)||{x,y,spin:0};
  hub.spin+=Math.hypot(x-hub.x,2*(y-hub.y))/(m*.56);
  hub.x=x;hub.y=y;motion.set(tk,hub);
  if(tk.moving&&!S.raining&&y<1850){
    for(let i=0;i<5;i++){
      const f=(now*1.8+i*.2)%1;
      const [dx,dy]=ground(-3.9-f*1.4,i%2?.94:-.94);
      c.fillStyle="rgba(222,182,124,"+(.24*(1-f))+")";
      c.beginPath();c.ellipse(dx,dy-9-f*18,10+23*f,7+12*f,0,0,TAU);c.fill();
    }
  }
  if(!blend&&Math.abs(co)>.45)for(const u of [-2.89,-1.62,2.83]){
    const [px,py]=ground(u,Math.sign(co)*1.34);
    c.fillStyle="#e4eff6";c.beginPath();
    c.arc(px+co*7*Math.cos(hub.spin),py-20+6*Math.sin(hub.spin),2.5,0,TAU);c.fill();
  }
  c.restore();
  return {top:y-(ay-b.y0)*TRUCK_SCALE};
}
const motion=new WeakMap();
function unloadFx(c,tk,x,y){
  const qty=tk.qty-(tk.rejected||0);
  if(qty<=0)return;
  const t=cl01(1-tk.unloadLeft/qty);
  c.save();c.lineCap="round";c.lineJoin="round";
  if(tk.mat==="concreto"){
    // Mangueira apoiada no piso, ligada à entrada inferior do silo.
    const hose=new Path2D();
    hose.moveTo(x-153,y-78);hose.bezierCurveTo(x-265,y+45,x-316,y-155,x-190,y-180);
    hose.bezierCurveTo(x+60,y-230,SILO.x-92,SILO.y+140,SILO.x-46,SILO.y-78);
    c.strokeStyle="#273642";c.lineWidth=18;c.stroke(hose);
    c.strokeStyle="#94a9b6";c.lineWidth=6;c.setLineDash([18,24]);c.lineDashOffset=-t*900;c.stroke(hose);
  }else{
    // Um pórtico de descarga independente da grua da obra.
    const steel=tk.mat==="ferro",pick=[x-50,y-(steel?80:110)];
    const dest=steel?[RACK.x,RACK.y-69]:[PAL.x+52,PAL.y+202];
    const f=sm((t-.23)/.48),lift=sm((t-.1)/.13)-sm((t-.71)/.18);
    const px=lp(pick[0],dest[0],f),py=lp(pick[1],dest[1],f)-lift*135;
    const fold=1-sm(t/.1)+sm((t-.89)/.11);
    const base=[1342,1324],joint=[1295,lp(Math.min(py-180,1020),1180,fold)],end=[lp(px,1390,fold),lp(py-129,1230,fold)];
    shadow(c,...base,58,23,.32);
    c.fillStyle="#243445";c.fillRect(base[0]-52,base[1]-34,104,36);
    for(const [color,w] of [["#5a3619",36],["#ffae17",26],["#ffdb72",6]]){
      line(c,color,w,[base[0],base[1]-27],joint,end);
    }
    for(const p of [joint,end]){c.fillStyle="#31404e";c.beginPath();c.arc(...p,13,0,TAU);c.fill();}
    if(t>=.09&&t<.89){
      shadow(c,px,lp(y,dest[1]+48,f),64,14,.19);
      line(c,"#283344",5,end,[px,py-74]);
      spr(c,"guindaste/carga-"+tk.mat,200,242,px,py,.37);
    }
  }
  c.restore();
}
/* equipe */
function workerList(now){
  if(!S.started||S.phase==="noite")return[];
  const fr=fronts(),cs=crewSplit(),out=[],working=S.phase==="dia"&&!S.finished,CAP=9;
  const dia=(f,a,b)=>({x:BUILD.x+(a-b)*384/2,y:BUILD.y-192-f*FLOOR_STEP+(a+b)*192/2});
  if(fr.struct!==null){const n=Math.min(cs.work.armador,CAP);
    for(let i=0;i<n;i++){const p=dia(fr.struct,-.55+(i%3)*.5,-.45+Math.floor(i/3)*.42);
      out.push({...p,role:"armador",anim:working?"trabalhando":"parado",dir:i%2?1:-1,ph:now*7+i*1.3,floor:fr.struct});}}
  if(fr.mason!==null){const n=Math.min(cs.work.pedreiro,CAP);
    for(let i=0;i<n;i++){const t=(i+.5)/Math.max(1,n);
      const x=lp(BUILD.x-384+40,BUILD.x-30,t),y=lp(BUILD.y-192+20,BUILD.y-12,t)-fr.mason*FLOOR_STEP+18;
      const carry=working&&i%3===1;
      out.push({x,y,role:"pedreiro",anim:carry?"carregando":(working?"trabalhando":"parado"),dir:i%2?1:-1,ph:now*7+i*1.7,floor:fr.mason});}}
  if(fr.insp!==null&&engineer())out.push({x:BUILD.x+52,y:BUILD.y+36,role:"engenheiro",anim:"prancheta",dir:-1,ph:now*5});
  const paths=Array.from({length:CAP},(_,i)=>[1510+i%3*40,1270+i%3*35,
    PICK.x-42+(i%3)*46,PICK.y+63+(i%2)*31]);
  const nS=Math.min(cs.work.servente,CAP);
  for(let i=0;i<nS;i++){const p=paths[i%paths.length];
    if(working){const q=pingPong(now,.145,i*.37);const goingBack=q.dir<0;
      const x=lp(p[0],p[2],q.t),y=lp(p[1],p[3],q.t);const vx=(p[2]-p[0])*q.dir,vy=(p[3]-p[1])*q.dir;
      out.push({x,y,role:"servente",anim:goingBack?"andando":"carregando",dir:vx>=0?1:-1,back:vy<-Math.abs(vx)*.35,ph:Math.abs(p[0]-p[2])*(goingBack?1-q.t:q.t)/10+i*1.6});
    }else out.push({x:p[0],y:p[1],role:"servente",anim:"parado",dir:-1,ph:now*3+i});}
  const idle=[];["armador","pedreiro","servente"].forEach(k=>{for(let i=0;i<Math.min(cs.idle[k],CAP);i++)idle.push(k);});
  idle.forEach((k,i)=>{const row=Math.floor(i/6),col=i%6;
    out.push({x:RESTA.x0+40+col*48+(row%2)*22,y:RESTA.y0+60+row*42,role:k,anim:"parado",dir:col%2?1:-1,ph:now*2.5+i*.7});});
  if(S.chars.pedro.active&&S.phase==="dia")out.push({x:810,y:1390,role:"pedreiro",anim:"parado",dir:-1,ph:now*2.4});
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

// Uma única panorâmica ativa. O pacote local e a versão web compartilham os mesmos fundos do 3D.
let cityKey="",panorama=null;
function backdrop(){
  const key=G.prumoCityArt();
  if(key!==cityKey){
    cityKey=key;panorama=null;
    if(key){
      const image=new Image(),path=ART+"cenario/"+key+".webp";
      image.decoding="async";
      image.onload=()=>{if(cityKey===key){panorama=image;frame.frozen=null;}};
      image.src=G.PRUMO_SCENERY?.[path]||path;
    }
  }
  return panorama;
}
function neighborhood(c,night,skyT,s){
  const image=backdrop();
  if(!image)return;
  const width=Math.max(BG.w,V.w/s+2),x=(BG.w-width)/2,end=322,
    height=width*image.height/image.width,y=end-height;
  c.save();
  c.fillStyle=skyT;c.fillRect(x,y-5000,width,5001);
  c.drawImage(image,x,y,width,height);
  if(night){
    c.fillStyle="rgba(5,16,46,"+night*.81+")";
    c.fillRect(x,y,width,height);
  }
  // A rua existente vira a separação entre o canteiro e o bairro.
  const curb=c.createLinearGradient(0,end-55,0,end+42);
  curb.addColorStop(0,"#15203500");curb.addColorStop(.6,"#18253488");curb.addColorStop(1,"#15203500");
  c.fillStyle=curb;c.fillRect(x,end-55,width,97);
  c.fillStyle=night>.5?"#4d596a":"#b3ad9e";c.fillRect(x,end-2,width,6);
  c.fillStyle="#17253880";c.fillRect(x,end+4,width,7);
  const fade=c.createLinearGradient(0,y,0,y+height*.36);
  fade.addColorStop(0,skyT);fade.addColorStop(1,skyT+"00");
  c.fillStyle=fade;c.fillRect(x,y-2,width,height*.36+2);
  c.restore();
}
function siteWeather(c,night){
  c.save();
  if(S.snowing){
    c.fillStyle="rgba(211,232,255,"+(.42-night*.26)+")";c.fillRect(-2400,315,6960,2800);
    // A neve se acumula junto às cercas e fora da pista, preservando os portões.
    c.fillStyle=night>.5?"#73849d":"#e7f1fa";
    for(let i=0;i<52;i++){
      const x=44+i*41;
      c.beginPath();c.ellipse(x,478,60,10+25*hsh(i),0,0,TAU);c.fill();
      if(Math.abs(x-GATES[0])>180&&Math.abs(x-GATES[1])>180){
        c.beginPath();c.ellipse(x,1994,56,22+13*hsh(i+22),0,0,TAU);c.fill();
      }
    }
  }else if(S.raining){
    c.fillStyle="rgba(45,70,98,.36)";c.fillRect(-2400,-2000,6960,5400);
    for(const [x,y,r] of [[880,2040,82],[1070,1515,92],[1680,1760,50],[230,2160,100],[1490,2300,180]]){
      c.fillStyle="#2b415c44";c.beginPath();c.ellipse(x,y,r,r*.19,-.03,0,TAU);c.fill();
      c.fillStyle="#adc9e950";c.beginPath();c.ellipse(x,y-4,r*.91,r*.13,-.03,0,TAU);c.fill();
    }
  }
  c.restore();
}
function frame(now,realNow){
  if(realNow===undefined)realNow=now;
  const dt=_last?Math.min(.1,Math.max(0,realNow-_last)):.016;_last=realNow;
  const td=timeOfDay(),night=td.night||0;
  if(!frame._mc||realNow-frame._mc>1){if(measureChrome)measureChrome();frame._mc=realNow;}
  // Não redesenhar duas telas inteiras enquanto uma decisão pausa o jogo.
  // Zoom e mudanças feitas no menu ainda invalidam a imagem.
  const frozen=S.started&&S.paused&&!S.finished;
  const signature=frozen?freezeSignature([now,project.city,USER.zoomT,USER.pxT,USER.pyT,
    Object.values(S.sentHome||{}).join(",")].join(",")):null;
  if(frozen&&signature===frame.frozen&&Math.abs(USER.zoomT-USER.zoom)<.001&&
      Math.abs(USER.pxT-USER.px)+Math.abs(USER.pyT-USER.py)<.25)return;
  frame.frozen=signature;
  const st=craneState(now);
  const py=st.top,pivotY=py-170;
  fit(frozen&&CAM.ready?0:dt,pivotY,dt);
  /* céu atrás do cenário */
  const [skyT,skyB]=skyColors(td);
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high";
  const g=ctx.createLinearGradient(0,0,0,V.h);g.addColorStop(0,skyT);g.addColorStop(.5,skyB);g.addColorStop(1,"#3b4048");
  ctx.fillStyle=g;ctx.fillRect(0,0,V.w,V.h);
  const s=CAM.sc*USER.zoom,[ox,oy]=T(0,0);
  const world=(c)=>{c.setTransform(DPR*s,0,0,DPR*s,DPR*ox,DPR*oy);c.imageSmoothingEnabled=true;c.imageSmoothingQuality="high";};
  world(ctx);
  // Nas torres a câmera recua para caber a cobertura. Complete as laterais com as vias do quarteirão.
  const side=Math.max(0,(V.w/s-BG.w)/2);
  if(side>0){
    ctx.save();
    for(let i=0;i<2;i++){
      ctx.save();if(i){ctx.translate(BG.w,0);ctx.scale(-1,1);}
      ctx.fillStyle="#778c53";ctx.fillRect(-side,320,side+1,3600);ctx.beginPath();ctx.rect(-side,320,side+1,3600);ctx.clip();
      ctx.fillStyle="#bdb29d";ctx.fillRect(-side,320,side+1,1800);
      ctx.fillStyle="#585658";ctx.fillRect(-460,320,330,1830);ctx.fillRect(-side,2120,side+1,320);
      ctx.fillStyle="#e9dec6";ctx.fillRect(-side,2440,side+1,130);
      for(let j=0;j<10;j++){
        ctx.fillRect(-295,350+j*180,9,80);ctx.fillRect(-130-j*180,2230,87,9);
        spr(ctx,"objetos/arbusto-"+(1+j%2),200,392,-66,466+j*175,.36);
      }
      if(night>0){ctx.fillStyle="rgba(9,19,51,"+night*.79+")";ctx.fillRect(-side,320,side+1,3600);}
      ctx.restore();
    }
    ctx.restore();
  }
  /* cenário de dia e de noite, com transição */
  if(IMG["cenario/cenario-dia"])ctx.drawImage(IMG["cenario/cenario-dia"],0,0,BG.w,BG.h);

  if(night>0&&IMG["cenario/cenario-noite"]){ctx.globalAlpha=cl01(night*1.15);ctx.drawImage(IMG["cenario/cenario-noite"],0,0,BG.w,BG.h);ctx.globalAlpha=1;}
  // Prolonga a rua até a calçada nas telas altas, sem esticar o lote.
  ctx.save();
  ctx.fillStyle="#514d4b";ctx.fillRect(0,2339,BG.w,122);
  ctx.fillStyle="#829955";ctx.fillRect(0,2460,BG.w,950);
  ctx.fillStyle="#918771";ctx.fillRect(0,2440,BG.w,130);
  ctx.fillStyle="#dbccb2";
  for(let i=0;i<23;i++)ctx.fillRect(i*98,2447,95,116);
  ctx.fillStyle="#fff3df";
  for(let i=0;i<11;i++)ctx.fillRect(775+i*56,2366,30,65);
  for(let i=0;i<20;i++){
    const x=i*116,y=2685+hsh(i)*90;
    spr(ctx,"objetos/arbusto-"+(1+i%2),200,392,x,y,.64);
  }
  if(night>0){ctx.fillStyle="rgba(9,19,51,"+night*.79+")";ctx.fillRect(0,2339,BG.w,1100);}
  ctx.restore();
  neighborhood(ctx,night,skyT,s);
  siteWeather(ctx,night);
  /* marcações no chão */
  // Faixas de rodagem, limite da baia e orientação do tráfego.
  ctx.save();ctx.lineJoin="round";ctx.lineCap="round";
  for(const off of [-42,42]){
    ctx.beginPath();ctx.moveTo(GATES[0]+off,2010);ctx.lineTo(GATES[0]+off,BAYC.y+180);
    ctx.quadraticCurveTo(GATES[0]+off,BAYC.y+off,GATES[0]+200,BAYC.y+off);
    ctx.lineTo(GATES[1]-200,BAYC.y+off);
    ctx.quadraticCurveTo(GATES[1]-off,BAYC.y+off,GATES[1]-off,BAYC.y+180);
    ctx.lineTo(GATES[1]-off,2010);
    ctx.strokeStyle="rgba(108,71,40,.13)";ctx.lineWidth=31;ctx.stroke();
    ctx.strokeStyle="rgba(86,55,32,.14)";ctx.setLineDash([4,10]);ctx.stroke();ctx.setLineDash([]);
  }
  for(const [x,dir] of [[GATES[0],-1],[GATES[1],1]]){
    for(let i=0;i<2;i++)line(ctx,"#fff1c9",11,[x-40,1730+i*43],[x,1730+i*43+dir*22],[x+40,1730+i*43]);
  }
  ctx.translate(BAYC.x,BAYC.y);
  ctx.fillStyle="#45383245";ctx.fillRect(-230,-94,460,188);
  for(let i=-220;i<220;i+=40)for(const y of [-95,75]){
    line(ctx,"#ffce43",16,[i,y+18],[i+18,y]);
  }
  ctx.fillStyle="#fff3d1";ctx.font="900 43px system-ui";ctx.textAlign="center";ctx.fillText(tr("scene.sign_descarga"),0,16);
  ctx.restore();
  ctx.save();ctx.strokeStyle="rgba(242,107,29,.7)";ctx.lineWidth=5;ctx.setLineDash([18,12]);ctx.strokeRect(PICK.x-110,PICK.y-55,220,110);
  if(!S.additive.accepted){ctx.strokeStyle="rgba(62,166,255,.85)";ctx.fillStyle="rgba(62,166,255,.10)";ctx.fillRect(RESV.x0,RESV.y0,RESV.x1-RESV.x0,RESV.y1-RESV.y0);ctx.strokeRect(RESV.x0,RESV.y0,RESV.x1-RESV.x0,RESV.y1-RESV.y0);}
  if(S.started){ctx.strokeStyle="rgba(242,107,29,.55)";ctx.fillStyle="rgba(242,107,29,.08)";ctx.fillRect(RESTA.x0,RESTA.y0,RESTA.x1-RESTA.x0,RESTA.y1-RESTA.y0);ctx.strokeRect(RESTA.x0,RESTA.y0,RESTA.x1-RESTA.x0,RESTA.y1-RESTA.y0);}
  ctx.restore();
  /* objetos ordenados pela base (de trás pra frente) */
  items.length=0;
  const lc=lctx;lc.setTransform(1,0,0,1,0,0);lc.clearRect(0,0,layer.width,layer.height);world(lc);
  add(BUILD.y,c=>{shadow(c,BUILD.x+18,BUILD.y-137,363,142,.18);drawBuilding(c,td,byFloor);});
  const workers=workerList(now),byFloor={};
  workers.forEach(w=>{if(w.floor!==undefined)(byFloor[w.floor]=byFloor[w.floor]||[]).push(w);else add(w.y,c=>drawWorker(c,w));});
  add(CR.y,c=>craneTower(c,py));
  add(SILO.y,c=>{shadow(c,SILO.x+18,SILO.y-48,113,52,.20);spr(c,"deposito/silo",300,992,SILO.x,SILO.y,SILO.s);
    const cf=cl01(S.stock.concreto/MATERIALS.concreto.cap),x=SILO.x+70,y0=SILO.y-105,y1=SILO.y-475;
    c.fillStyle="rgba(20,30,45,.75)";c.fillRect(x-9,y1-4,18,y0-y1+8);c.fillStyle=cf<.12?"#ff5a4a":"#9fd0ff";c.fillRect(x-6,y0-(y0-y1)*cf,12,(y0-y1)*cf);});
  add(RACK.y,c=>spr(c,"deposito/cavalete-ferro-"+Math.ceil(cl01(S.stock.ferro/MATERIALS.ferro.cap)*6),350,392,RACK.x,RACK.y,RACK.s));
  const P=DEPOT.pallets,per=MATERIALS.blocos.cap/(P.cols*P.rows),nb=Math.ceil(S.stock.blocos/per-.05);
  for(let r=0;r<4;r++)for(let col=0;col<2;col++){
    const idx=(3-r)*2+col,full=idx<nb,x=PAL.x+col*PAL.dx+r*24,y=PAL.y+r*PAL.dy;
    add(y,c=>spr(c,full?"deposito/palete-blocos":"deposito/palete-vazio",150,252,x,y,PAL.s));}
  if(st.loaded)add(st.ground,c=>shadow(c,st.x,st.ground,75,19,.18));
  /* objetos do canteiro */
  [["banheiro-quimico",215,1560,.6],["gerador",915,1340,.5],["tabuas",749,1370,.55],["monte-areia",235,1420,.6],["carrinho-de-mao",323,1530,.45]]
    .forEach(([n,x,y,sc])=>add(y,c=>spr(c,"objetos/"+n,200,392,x,y,sc)));
  if(S.started)add(RESTA.y0+20,c=>spr(c,"objetos/banco-e-galao",200,392,RESTA.x1-70,RESTA.y0+30,.5));
  add(1975,c=>{spr(c,"objetos/placa-obra",200,392,250,1975,.62);
    c.save();c.fillStyle="#17304d";c.font="900 44px system-ui,sans-serif";c.textAlign="center";c.fillText(tr("scene.sign_obra"),252,1810);c.fillText("PRUMO",252,1855);
    c.fillStyle="#f26b1d";c.fillRect(185,1870,135,10);c.restore();});
  [GATES[0]-150,GATES[0]+150,GATES[1]-150,GATES[1]+150].forEach(x=>add(1925,c=>spr(c,"objetos/cone",200,392,x,1925,.22)));
  if(S.additive.accepted){const t=S.additive.done?1:cl01(1-(S.additive.dueDay-S.day-(S.hour-DAY_START)/11)/2);
    const n=S.additive.done?"area-gourmet-100":t<.45?"area-gourmet-25":t<.8?"area-gourmet-50":"area-gourmet-100";
    add(RESV.y1-40,c=>spr(c,"objetos/"+n,200,392,(RESV.x0+RESV.x1)/2,RESV.y1-40,.65));}
  const dock=S.trucks.find(t=>t.state==="baia"&&t.mat!=="concreto"&&t.unloadLeft>.01&&S.stock[t.mat]<MATERIALS[t.mat].cap-.01);
  if(!dock)add(1324,c=>{shadow(c,1342,1324,58,23,.32);c.fillStyle="#243445";c.fillRect(1290,1290,104,36);for(const [col,w] of [["#5a3619",36],["#ffae17",26]])line(c,col,w,[1342,1297],[1295,1180],[1390,1230]);});
  /* caminhões */
  const used=new Set();
  S.trucks.forEach(tk=>{if(tk.spawnIn>0)return;const pose=routePose(tk),{x,y}=pose;
    add(y,c=>{const r=drawTruck(c,tk,pose,x,y,now,night);if(!r)return;
      const unloading=tk.state==="baia"&&tk.unloadLeft>.01&&S.stock[tk.mat]<MATERIALS[tk.mat].cap-.01;
      if(unloading)unloadFx(c,tk,x,y);
      if(tk.state==="baia"){const frac=1-tk.unloadLeft/Math.max(1,tk.qty-(tk.rejected||0));const [sx,sy]=T(x,y+163);
        place(tag("bar"+tk.id,"s3bar"),sx,sy,null,'<i style="width:'+Math.round(cl01(frac)*100)+'%"></i>');used.add("bar"+tk.id);}
      if(tk.rejected&&(tk.state==="baia"||tk.state==="saindo")){const [sx,sy]=T(x,r.top-40);
        place(tag("full"+tk.id,"s3full"),sx,sy,tr("scene.cheio_volta",{n:tk.rejected,unit:MATERIALS[tk.mat].unit}));used.add("full"+tk.id);}
    });});
  items.sort((a,b)=>a.y-b.y).forEach(it=>it.f(lc));
  drawCrane(lc,st,py);
  /* noite: escurece só os objetos (o cenário noturno já vem pintado) */
  if(night>0){lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation="source-atop";lc.fillStyle=`rgba(14,24,56,${.5*night})`;lc.fillRect(0,0,layer.width,layer.height);lc.globalCompositeOperation="source-over";}
  if(td.warm>0&&night<.5){lc.setTransform(1,0,0,1,0,0);lc.globalCompositeOperation="source-atop";lc.fillStyle=`rgba(255,${td.morning?160:120},70,${.13*td.warm})`;lc.fillRect(0,0,layer.width,layer.height);lc.globalCompositeOperation="source-over";}
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(layer,0,0);
  /* luz quente do fim de tarde sobre o cenário */
  if(td.warm>0&&night<.5){ctx.fillStyle=`rgba(255,${td.morning?150:110},70,${.1*td.warm})`;ctx.fillRect(0,0,cv.width,cv.height);}
  if(S.snowing)drawSnow(ctx,now);else if(S.raining)rain(now);
  if(deliveryApproved())confetti(realNow);
  /* parados */
  const info=idleInfo();
  if(S.started&&!S.finished&&!S.freePlay&&S.phase==="dia"&&info.people>0){const [sx,sy]=T((RESTA.x0+RESTA.x1)/2,RESTA.y0-10);
    place(tag("rest","s3rest"),Math.max(46,sx),sy,tr(info.people>1?"scene.parados_plural":"scene.parados",{n:info.people}));used.add("rest");}
  Object.keys(TAGS).forEach(k=>{if(!used.has(k))TAGS[k].style.display="none";});
  placeTagsArt();
}
const DROPS=Array.from({length:140},(_,i)=>({x:hsh(i)*1,y:hsh(i*3),s:.7+hsh(i*7)*.6}));
function rain(t){ctx.save();
  /* chuva é gota com respingo, nunca risco: 140 gotas (teto fixo) */
  ctx.fillStyle="rgba(210,228,245,.72)";
  DROPS.forEach(d=>{const x=d.x*cv.width,y=((d.y+t*1.6*d.s)%1)*cv.height,r=2.4*DPR*d.s;
    ctx.beginPath();ctx.moveTo(x,y-r*2.1);
    ctx.quadraticCurveTo(x+r,y-r*.2,x+r*.72,y+r*.55);
    ctx.quadraticCurveTo(x,y+r*1.25,x-r*.72,y+r*.55);
    ctx.quadraticCurveTo(x-r,y-r*.2,x,y-r*2.1);ctx.fill();});
  ctx.strokeStyle="rgba(195,222,248,.48)";ctx.lineWidth=DPR;
  for(let i=0;i<36;i++){
    const f=(t*2+hsh(i))%1,[x,y]=T(140+hsh(i+20)*1840,1450+hsh(i+64)*820);
    ctx.globalAlpha=1-f;ctx.beginPath();ctx.ellipse(x*DPR,y*DPR,(1+6*f)*DPR,(1+2*f)*DPR,0,0,TAU);ctx.stroke();
  }
  ctx.restore();}
function confetti(t){const cols=["#ffc531","#f26b1d","#37c978","#3ea6ff","#ff5a8a","#ffffff"];
  const [cx,cy]=T(BUILD.x,BUILD.y-FLOORS*FLOOR_STEP-300);
  for(let i=0;i<46;i++){const ph=(t*.35+i*.137)%1;const x=cx+Math.sin(i*12.9)*V.w*.3+Math.sin(t*2+i)*8,y=cy+ph*V.h*.45;
    ctx.save();ctx.setTransform(DPR,0,0,DPR,0,0);ctx.translate(x,y);ctx.rotate(t*3+i);ctx.globalAlpha=1-ph;ctx.fillStyle=cols[i%6];ctx.fillRect(-4,-2,8,4);ctx.restore();}}

/* ------------------------------------------------------------------ */
/* interface: retratos, caminhões dos cartões e ícones                 */
/* ------------------------------------------------------------------ */
function uiArt(){
  const IU=ART+"interface/";
  Object.values(candidates).flat().forEach(([id])=>{portraits[id]=IU+"retrato-"+id+".webp";});Object.keys(CHARACTERS).forEach(k=>CHAR_IMG[k]=portraits[CHARACTERS[k].id]);renderPlan();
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
/* Aviso na tela ao cair para arte/2D (escolha explícita ?arte/?2d não avisa).
   Fica até tocar para fechar: toast some atrás da abertura. */
function fallbackNotice(msg){
  if(document.getElementById("sceneFallbackNotice"))return;
  const el=document.createElement("button");el.id="sceneFallbackNotice";el.type="button";
  el.textContent=tr("scene.toque_para_fechar",{msg:msg});
  el.style.cssText="position:fixed;left:50%;transform:translateX(-50%);z-index:95;"+
    "top:calc(8px + env(safe-area-inset-top,0px));min-height:44px;max-width:94vw;"+
    "background:#102838f2;color:#ffe3a6;border:1px solid #ffcf73;border-radius:12px;"+
    "padding:8px 14px;font:700 13px system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45)";
  el.onclick=()=>el.remove();
  document.body.appendChild(el);
}
async function start(){
  if(/[?&]2d\b/.test(Q))return;
  stage=document.getElementById("stage");const old=document.getElementById("scene");
  cv=document.createElement("canvas");cv.id="sceneArt";cv.setAttribute("aria-label",old.getAttribute("aria-label")||"");
  cv.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block";
  layer=document.createElement("canvas");lctx=layer.getContext("2d");
  const style=document.createElement("style");
  style.textContent=`
    .art-scene #hudClock{color:#fff4d8;font-variant-numeric:tabular-nums}
    .art-scene .clock-pill .time{font-size:15px}
    .art-scene .clock-pill{min-width:70px;padding:4px 2px}
    .art-scene .char-card{grid-template-columns:32px 1fr;column-gap:5px;padding:5px 4px 5px 7px;border-radius:12px}
    .art-scene .char-card .portrait{width:32px;height:32px}
    .art-scene .char-card .cname{font-size:14px}
    .art-scene .char-card .cbonus{font-size:11px;white-space:normal;line-height:1.1}
    .art-scene .char-card.off .cbonus::before{content:var(--prumo-contratar,"+ contratar · ");font-size:11px}
    .art-scene .dock-btn,.art-scene .pill-hud{border-radius:13px}
    /* Aço pintado, esmalte âmbar e marfim, mantendo as áreas de toque. */
    .art-scene .hud-pills .pill-hud,.art-scene #idleHud,.art-scene #boardOpen,
    .art-scene #shiftLink,.art-scene #siteDock .char-card,.art-scene #siteDock .dock-btn,
    .art-scene #btnSpeed{
      background:linear-gradient(165deg,#304958,#172f40 75%);
      border:1px solid #78909a;border-radius:10px;
      box-shadow:inset 0 1px #ffffff28,0 2px 0 #0e2534,0 4px 8px #101f2a35;
      text-shadow:0 1px 1px #00162680
    }
    .art-scene #siteDock .char-card{border-left:4px solid var(--c)}
    .art-scene #siteDock .char-card .portrait{box-shadow:0 0 0 1px #ffdd9c}
    .art-scene #siteDock .char-card .cbonus{font-size:11px;color:#b9efdc}
    .art-scene #siteDock .dock-btn svg,.art-scene #siteDock .dock-btn img.art-ico{
      background:#ffffff0f;border-radius:8px;color:#ffdc93;box-shadow:inset 0 0 0 1px #f9d99f46
    }
    .art-scene #idleHud,.art-scene #boardOpen,.art-scene #shiftLink{
      border-radius:7px;font-weight:700;box-shadow:0 2px 4px #1826354d
    }
    .art-scene #shiftLink{border-left:4px solid #fbb247;color:#ffdc93}
    .art-scene #boardOpen{border-left:4px solid #80ced1}
    .art-scene .objective-chip{border-radius:10px;background:linear-gradient(#fff8e4,#fae8c4);box-shadow:0 2px 0 #ac6b25,0 4px 10px #44342530}
    .art-scene #siteDock .dock-btn:active,.art-scene #siteDock .char-card:active{background:#345567;box-shadow:inset 0 2px 5px #08182180}
    .art-scene #siteDock{background:linear-gradient(transparent,#1a2c38a6 27%,#112736 98%)}
    .art-scene #btnPause.on{background:linear-gradient(#329972,#18634f);border:2px solid #9edbc4;box-shadow:0 3px 0 #103f37}

    .art-scene .clock-pill .time.paused #hudClock{animation:none;color:#ffbe45}
    .art-scene .stock-tag{border:1px solid #ffffff80;background:#10263bed;color:#fff;box-shadow:0 2px 4px #0b1a2e42}
    .art-scene .s3bar{height:8px;border-radius:4px;background:#0b1a2e}
    .art-scene .s3bar i{background:linear-gradient(90deg,#f26b1d,#ffcc4b)}
    .art-scene .s3rest{background:#152b40;border-left:3px solid #f2ae1c;border-radius:5px;font-size:11.5px}
  `;
  document.head.appendChild(style);
  uiArt();
  try{buildCards&&buildCards();refreshAll&&refreshAll();}catch(e){console.warn(e);}
  document.documentElement.classList.add("art-scene");
  const explicitArt=/[?&]arte\b/.test(Q);
  if(!explicitArt){
    try{
      await import("./scene3d.js");
      if(G.PRUMO3D)return;
    }catch(err){console.warn("Prumo: usando a cena ilustrada.",err);}
    fallbackNotice(tr("scene.fallback_ilustrada"));
  }
  await loadAll();
  if(!IMG["cenario/cenario-dia"]){console.warn("Prumo: arte não carregou, seguindo com a cena 2D.");
    fallbackNotice(tr("scene.fallback_2d"));return;}
  Object.keys(IMG).filter(n=>n.startsWith("caminhoes/")).forEach(measure);
  adaptRoute();
  old.style.display="none";old.after(cv);ctx=cv.getContext("2d");
  tagLayer=document.createElement("div");tagLayer.id="s3tags";tagLayer.style.cssText="position:absolute;inset:0;pointer-events:none;z-index:11;overflow:hidden";cv.after(tagLayer);
  window.addEventListener("resize",resize);resize();gestures();
  G.drawScene=frame;G.placeTags=placeTagsArt;
  try{if(document.getElementById("planBg")?.classList.contains("show"))renderPlan&&renderPlan();}catch(e){}
  window.PRUMO_ART={IMG,CAM,USER};
}
start().catch(e=>{console.warn("Prumo: cena ilustrada indisponível.",e);
  if(!/[?&](arte|2d)\b/.test(Q))fallbackNotice(tr("scene.cena_simplificada_2d"));});
