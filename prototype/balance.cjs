const fs=require('fs'),vm=require('vm')
const html=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8'),i18n=fs.readFileSync(require('node:path').join(__dirname,'i18n.js'),'utf8'),src=(i18n+'\n'+html.split('<script>')[1].split('</script>')[0]).split('\nbuildSprites();')[0]
const noop=()=>{},element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false,add:noop,remove:noop}}
const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop}
vm.runInNewContext(src+`
refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=closeSheet=()=>{};
decisionBalloon=(id,title,body,buttons)=>{if(buttons.filter(b=>!b.disabled).length>1){S.actionDay=S.day;S.lastActionClock=(S.day-1)+(S.hour-7)/11;}const pick=id==="rain"||id==="delay"||id==="renewal"?buttons[0]:buttons.at(-1);(pick.disabled?buttons.at(-1):pick).fn?.();return true};
let outcome="";
openModal=title=>outcome=title;
showBoard=()=>{S.actionDay=S.day;S.lastActionClock=(S.day-1)+(S.hour-7)/11;S.board.open=true;S.paused=true};
const settle=settleCell,boost=boardMultiplier;
console.log("Cidade | Estratégia | Vitórias no prazo e com saldo | Total entregue | Dia médio de encerramento | Saldo médio | Bônus médio | Entregues sem saldo");
for(let level=0;level<PROJECTS.length;level++){
 configureProject(level);
 for(let mode=0;mode<5;mode++){
 if(mode===4&&level<2)continue;
 const list=[];
 for(let trial=0;trial<count;trial++){
 let seed=831+trial*2689;
 Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 Object.values(CHARACTERS).forEach(c=>c.id="");drawTeam();S=freshState();basicPlan();if(mode===4){S.volume=true;rebuildPlanContracts()}startObra();S.speed=4;
 if(!S.started)throw Error("start");
 if(overrides[level])S.cash+=overrides[level]-START_CASH;
 const sol=Array.from({length:6},(_,i)=>S.board.cards.map((_,k)=>(i%3+Math.floor(k/3)*(i<3?1:2)+k%3)%3)).find(a=>Object.keys(S.board.targets).every(k=>a[k]===S.board.targets[k]));
 settleCell=(mode===2||mode===4)?i=>{S.board.paid[i]=true}:settle;
 boardMultiplier=(mode===2||mode===4)?(i,s)=>boost(i,s)?1:0:boost;
 let deck=sol.slice(),rng=trial*3789+532;for(let i=deck.length-1;i>0;i--){rng=(Math.imul(rng,1664525)+1013904223)>>>0;const k=rng%(i+1);[deck[k],deck[i]]=[deck[i],deck[k]]}
 let frames=0,min=100000;
 while(!S.finished&&++frames<16000){
 if(S.board.open){
 for(const id of availableCells()){
 const type=mode===3?deck[id]:mode===1?[0,1,2].find(k=>remainingCards(k)>0):sol[id];
 if(!playTactic(id,type,0))throw Error("play");
 }
 S.board.open=S.paused=false;
 }
 tick(lastTs+50);
 min=Math.min(min,S.cash);
 }
 if(!S.finished)throw Error("timeout");
 list.push({day:S.day,cash:S.cash,bonus:S.board.earned,completed:outcome==="Obra entregue!",won:outcome==="Obra entregue!"&&S.cash>0&&S.day<=deadline(),debt:S.cash===0&&outcome==="Obra entregue!",min,lines:S.board.lines});
 }
 const avg=k=>Math.round(list.reduce((s,r)=>s+r[k],0)/count*10)/10;
 console.log(project.city,["metas","por tipo","sem efeitos","aleatório","lote sem efeitos"][mode],list.filter(x=>x.won).length,list.filter(x=>x.completed).length,avg("day"),avg("cash"),avg("bonus"),list.filter(x=>x.debt).length);
 }
}
`,{console,document,window:{addEventListener:noop},performance,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,count:+process.argv[2]||24,overrides:process.argv.slice(3).map(Number)})
