// node prototype/choices.cjs 24 [cidades] [estratégias] [velocidade]
// Mesmas sementes e cartas de meta. "final" aluga a grua e "concretagem"
// aluga a bomba após a penúltima estrutura. Mínimo inclui o caixa da largada.
// Ritmo honesto (4.1): interrupção = balão + abertura do tabuleiro (inclusive
// adiada/desligada); toques incluem escolher+confirmar carta, adiar/desligar
// e fechar sheet aberto pelo balão. Troca de rótulo (shiftAction) NÃO é
// oportunidade. Estratégias "nunca" (adiar sempre) e "mudo" (não mostrar).
const fs=require('fs'),vm=require('vm')
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8'),i18n=fs.readFileSync(require('node:path').join(__dirname,'i18n.js'),'utf8'),src=(i18n+'\n'+html.split('<script>')[1].split('</script>')[0]).split('\nbuildSprites();')[0]
const noop=()=>{},element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false,add:noop,remove:noop}}
const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop}
const run=vm.compileFunction(src+`
refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=closeSheet=()=>{};
let instant=0,choices=0,boards,cells,stops,stopsBalloon,types,tapsBoard,tapsSheet;
const median=a=>{const b=[...a].sort((x,y)=>x-y);return ((b[Math.floor(b.length/2)]||0)+(b[Math.floor((b.length-1)/2)]||0))/2};
const intervals=a=>a.slice(1).map((t,i)=>t-a[i]);
refreshHUD=()=>{if(S.started&&!S.finished&&!S.paused)checkDecisions()};
decisionBalloon=(id,title,body,buttons)=>{
 choices++;stops.push(instant);stopsBalloon.push(instant);types[id]=(types[id]||0)+1;
 if(buttons.filter(b=>!b.disabled).length>1){S.actionDay=S.day;S.lastActionClock=(S.day-1)+(S.hour-7)/11;} /* espelha decisionBalloon real (item 26) */
 const accept=(id==="change"&&strategy==="cliente")||(id==="audit"&&strategy==="revisao")||
 (id==="move"&&strategy==="mover")||(id==="measure"&&strategy==="adiantar")||["rain","delay","renewal"].includes(id);
 const pick=accept?buttons[0]:buttons.at(-1);
 if(/Rever|Programar|Contratar/.test(pick.label||""))tapsSheet++;
 (pick.disabled?buttons.at(-1):pick).fn?.();return true
};
let strategy;let outcome="";
openModal=title=>outcome=title;
showBoard=()=>{boards++;stops.push(instant);S.actionDay=S.day;S.lastActionClock=(S.day-1)+(S.hour-7)/11;S.board.open=true;S.paused=true};

console.log("Cidade estratégia vitórias dia saldo média_dos_mínimos aluguéis ociosidade balões quadros células interrupções toques_honestos repetições repetidos_% mediana_balões_s mediana_todas_s pior_trecho_s pior_máx_s rajadas_≤5s_% duração_s");
const boost=boardMultiplier,settle=settleCell;
for(const level of levels){
 configureProject(level);
 for(const choice of strategies){if(["etapa","adiantar"].includes(choice)&&level!==2)continue;

 const list=[];
 for(let trial=0;trial<count;trial++){
 boards=cells=instant=choices=tapsBoard=tapsSheet=0;types={};stops=[];stopsBalloon=[];outcome="";strategy=choice;let seed=831+trial*2689;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 Object.values(CHARACTERS).forEach(c=>c.id="");drawTeam();S=freshState();basicPlan();
 const lazy=["ignorar","gestao","livre","lote","mover","veteranos","sem","adiantar","etapa","janela","nunca","mudo"].includes(choice);
 if(lazy&&level>=2){S.volume=true;rebuildPlanContracts()}
 if(["etapa","adiantar"].includes(choice))selectTerms(true);
 const noCards=["sem","veteranos"].includes(choice);
 boardMultiplier=noCards?(i,s)=>boost(i,s)?1:0:boost;
 settleCell=noCards?i=>{S.board.paid[i]=true}:settle;
 career=()=>({people:choice==="veteranos"?Object.fromEntries(Object.values(CHARACTERS).map(c=>[c.id,{count:5,cities:[]}])):{},badges:{}});
 startObra();S.speed=speed;
 if(["ordens","apoio","reserva","mover","gestao","livre","diaria","içar","fim"].includes(choice)){
   orders().move=["ordens","apoio","mover","gestao","livre"].includes(choice);
   if(["ordens","reserva","gestao"].includes(choice))orders().machine=level===5?"late":"auto";
   if(choice==="diaria")orders().machine="pump";if(choice==="içar")orders().machine="crane";if(choice==="fim")orders().machine="late";
 }
 if(!S.started)throw Error("start");

 const sol=Array.from({length:6},(_,i)=>S.board.cards.map((_,k)=>(i%3+Math.floor(k/3)*(i<3?1:2)+k%3)%3)).find(a=>Object.keys(S.board.targets).every(k=>a[k]===S.board.targets[k]));
 let frames=0,min=S.cash;
 while(!S.finished&&++frames<60000){
 if(S.board.open){
 if(choice==="nunca"||choice==="mudo"){
   tapsBoard++; /* 1 toque: Depois / Não mostrar nesta obra */
   if(choice==="mudo")S.board.muted=true;
   S.board.deferredCells=availableCells().join(",");
 }else for(const id of availableCells()){
 cells++;const opts=[0,1,2].filter(k=>remainingCards(k)>0);
 tapsBoard+=opts.length===1?1:2; /* escolher + confirmar (pré-selecionada = 1) */
 const type=lazy?opts[0]:sol[id];
 if(!playTactic(id,type,0))throw Error("play");
 }
 S.board.open=S.paused=false;
 }
 if(!S.paused&&S.phase==="dia"&&!rented()){
   if(choice==="janela"&&S.floors.at(-2).struct>=1)rentMachine("pump");
   if(choice==="final"&&S.floors.at(-2).struct>=1)rentMachine("crane");
   if(choice==="concretagem"&&S.floors.at(-2).struct>=1)rentMachine("pump");
   if(choice==="grua")rentMachine("crane");
   if(choice==="bomba"||choice==="inicio"&&S.day===1)rentMachine("pump");
 }
 tick(lastTs+50);instant+=.05*speed;
 min=Math.min(min,S.cash);
 }
 if(!S.finished)throw Error("timeout");
 const ivAll=intervals(stops),ivBal=intervals(stopsBalloon);
 list.push({boards,cells,pauses:boards+choices,taps:choices+tapsBoard+tapsSheet,
 repeats:choices-Object.keys(types).length,
 repeatsPct:choices?100*(choices-Object.keys(types).length)/choices:0,
 medianBalloon:median(ivBal),medianAll:median(ivAll),
 gap:Math.max(0,...ivAll,stops[0]||0,instant-(stops.at(-1)||0)),
 burstsPct:ivAll.length?100*ivAll.filter(x=>x<=5).length/ivAll.length:0,
 instant,choices,idle:S.stats.idleCost,rent:Object.keys(S.rental||{}).length,day:S.day,cash:S.cash,bonus:S.board.earned,completed:outcome==="Obra entregue!",won:outcome==="Obra entregue!"&&S.cash>0&&S.day<=deadline(),debt:S.cash===0&&outcome==="Obra entregue!",min,lines:S.board.lines});
 }
 const avg=k=>Math.round(list.reduce((s,r)=>s+r[k],0)/count*10)/10;
 console.log(project.city,choice,list.filter(x=>x.won).length,avg("day"),avg("cash"),avg("min"),avg("rent"),avg("idle"),avg("choices"),avg("boards"),avg("cells"),avg("pauses"),avg("taps"),avg("repeats"),avg("repeatsPct"),avg("medianBalloon"),avg("medianAll"),avg("gap"),Math.round(Math.max(...list.map(x=>x.gap))),avg("burstsPct"),avg("instant"));
 }
}
`,["document","window","requestAnimationFrame","setTimeout","clearTimeout","count","levels","strategies","speed","Math"])
run(document,{addEventListener:noop},noop,noop,noop,+process.argv[2]||24,
 (process.argv[3]||"0,1,2,3,4,5").split(",").map(Number),
 (process.argv[4]||"ignorar,gestao,livre").split(","),+process.argv[5]||1,Object.create(Math))
