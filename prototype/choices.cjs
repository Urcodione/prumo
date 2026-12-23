// node prototype/choices.cjs 6
// Mesmas sementes e cartas de meta. "final" aluga a grua e "concretagem"
// aluga a bomba após a penúltima estrutura. Mínimo inclui o caixa da largada.
const fs=require('fs'),vm=require('vm')
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8'),src=html.split('<script>')[1].split('</script>')[0].split('\nbuildSprites();')[0]
const noop=()=>{},element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false,add:noop,remove:noop}}
const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop}
vm.runInNewContext(src+`
refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=closeSheet=()=>{};
decisionBalloon=(id,title,body,buttons)=>{const pick=(id==="change"&&strategy==="cliente")||(id==="audit"&&strategy==="revisao")||id==="rain"||id==="delay"||id==="renewal"?buttons[0]:buttons.at(-1);(pick.disabled?buttons.at(-1):pick).fn?.();return true};
let strategy;let outcome="";
openModal=title=>outcome=title;
showBoard=()=>{S.board.open=true;S.paused=true};

console.log("Cidade estratégia vitórias dia saldo mínimo aluguéis");
for(const level of [5,2,0]){
 configureProject(level);
 for(const choice of ["base","grua","bomba","inicio","final","concretagem","cliente","etapa","revisao"]){if(choice==="etapa"&&level!==2)continue;

 const list=[];
 for(let trial=0;trial<count;trial++){
 outcome="";strategy=choice;let seed=831+trial*2689;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 Object.values(CHARACTERS).forEach(c=>c.id="");drawTeam();S=freshState();basicPlan();if(choice==="etapa")selectTerms(true);startObra();S.speed=4;
 if(!S.started)throw Error("start");

 const sol=Array.from({length:6},(_,i)=>S.board.cards.map((_,k)=>(i%3+Math.floor(k/3)*(i<3?1:2)+k%3)%3)).find(a=>Object.keys(S.board.targets).every(k=>a[k]===S.board.targets[k]));
 let frames=0,min=S.cash;
 while(!S.finished&&++frames<16000){
 if(S.board.open){
 for(const id of availableCells()){
 const type=sol[id];
 if(!playTactic(id,type,0))throw Error("play");
 }
 S.board.open=S.paused=false;
 }
 if(!S.paused&&S.phase==="dia"&&!rented()){
   if(choice==="final"&&S.floors.at(-2).struct>=1)rentMachine("crane");
   if(choice==="concretagem"&&S.floors.at(-2).struct>=1)rentMachine("pump");
   if(choice==="grua")rentMachine("crane");
   if(choice==="bomba"||choice==="inicio"&&S.day===1)rentMachine("pump");
 }
 tick(lastTs+50);
 min=Math.min(min,S.cash);
 }
 if(!S.finished)throw Error("timeout");
 list.push({rent:Object.keys(S.rental||{}).length,day:S.day,cash:S.cash,bonus:S.board.earned,completed:outcome==="Obra entregue!",won:outcome==="Obra entregue!"&&S.cash>0&&S.day<=deadline(),debt:S.cash===0&&outcome==="Obra entregue!",min,lines:S.board.lines});
 }
 const avg=k=>Math.round(list.reduce((s,r)=>s+r[k],0)/count*10)/10;
 console.log(project.city,choice,list.filter(x=>x.won).length,avg("day"),avg("cash"),avg("min"),avg("rent"));
 }
}
`,{console,document,window:{addEventListener:noop},performance,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,count:+process.argv[2]||6})
