// Execute com node --test prototype/board.test.cjs
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const i18n=fs.readFileSync(path.join(__dirname,"i18n.js"),"utf8");
const code=i18n+"\n"+html.split("<script>")[1].split("</script>")[0];
function setup(storage=false){
  const noop=()=>{};
  const element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false,remove:noop}};
  const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop};
  if(storage)document.createElement=noop;
  let seed=123456789;const seededMath=Object.create(Math);
  seededMath.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const context=vm.createContext({assert,document,window:{addEventListener:noop},performance,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,Math:seededMath});
  vm.runInContext(code.split("\nbuildSprites();")[0],context);
  return body=>vm.runInContext(`
    refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=()=>{};
    S=freshState(123456789);S.cash=42000;S.started=true;S.phase="dia";S.paused=false;
    S.crew={armador:5,pedreiro:5,servente:4};S.board=newBoard();S.board.open=true;S.foundation={type:"sapata",prog:1,done:true};
    ${body}`,context);
}
test("Etapas sem carta andam no ritmo normal e frentes simultâneas são independentes (3.21: carta é bônus)",()=>setup()(`
  assert.ok(frontRate("estrutura").rate>0);
  assert.equal(playTactic(3,0),false);
  assert.equal(playTactic(0,0),true);
  assert.equal(playTactic(0,1),false);
  assert.equal(boardMultiplier(0,"estrutura"),1.22);
  assert.ok(frontRate("estrutura").rate>0);
  S.floors[0].struct=1;
  assert.equal(availableCells().sort().join(), "1,3");
  assert.ok(playTactic(1,1));
  assert.ok(frontRate("alvenaria").rate>0);
  assert.ok(frontRate("estrutura").rate>0);
  assert.ok(playTactic(3,0));
  S.floors[1].struct=1;
  assert.ok(playTactic(6,0));
  S.floors[0].mason=1;
  assert.equal(playTactic(2,0),false);
  assert.ok(playTactic(2,1));
`));
test("Seis combinações e três alvos pagam uma vez, inclusive ao fechar duas linhas",()=>setup()(`
  const b=S.board;
  b.targets={0:0,4:2,8:1};
  b.cards=[0,1,2,1,2,0,2,0,1];
  for(let id=0;id<9;id++){settleCell(id);settleCell(id)}
  assert.equal(b.lines,6);
  assert.equal(b.hits,3);
  assert.equal(b.earned,3*400+6*300+3*250);
  assert.equal(S.cash,42000+b.earned);
`));
test("Frete antecipa só a carga escolhida e preserva a cobrança",()=>setup()(`
  S.deliveries=[1,2].map(id=>({id,mat:Object.keys(MATERIALS)[id-1],status:"agendada",dueDay:3,costDue:190}));
  assert.equal(playTactic(0,2,99),false);
  assert.ok(playTactic(0,2,2));
  assert.equal(S.deliveries[0].dueDay,3);
  assert.equal(S.deliveries[1].dueDay,S.day);
  assert.equal(S.deliveries[1].costDue,190);
  assert.equal(S.cash,42000);
`));

test("Comprar material durante a obra não usa cartas nem altera o tabuleiro",()=>setup()(`
  S.board.open=false;
  S.supplier={concreto:"express",ferro:"central",blocos:"vale"};
  for(const mat of Object.keys(MATERIALS)){
    const before=S.cash;
    const cost=orderCalc(mat).payNow;
    placeOrder(mat);
    assert.equal(S.cash,before-cost);
    assert.equal(S.trucks.at(-1).mat,mat);
    G.orders[mat].cadence=1;
    placeOrder(mat);
    assert.equal(S.deliveries.at(-1).mat,mat);
    assert.equal(S.deliveries.at(-1).dueDay,S.day+supplierOf(mat).lead);
  }
  assert.ok(S.board.cards.every(x=>x===null));
  S.cash=1;
  placeOrder("ferro");
  assert.equal(S.contracts.length,3);
`));
test("Retorno de excesso não gera outro reembolso de entrada",()=>setup()(`
  S.board.open=false; /* 4.1: gestão bloqueada com tabuleiro aberto */
  S.supplier.ferro="central";
  const c=addContract("ferro",2,1,1,false);
  const original=S.deliveries[0];
  original.status="entregue";
  const truck={mat:"ferro",deliveryId:original.id};
  const paid=S.cash;
  rescheduleExcess(truck,4);
  cancelDelivery(S.deliveries.at(-1).id);
  assert.equal(S.cash,paid);
`));
test("Chuva reduz produção, carta não elimina o efeito e estoque vazio bloqueia",()=>setup()(`
  assert.ok(playTactic(0,0));
  const dry=frontRate("estrutura").rate;
  S.raining=true;
  assert.equal(frontRate("estrutura").rate,dry*.65);
  S.stock.ferro=0;
  assert.equal(frontRate("estrutura").rate,0);
`));

test("Baia respeita capacidade, cobra uma vez e remarca somente o excesso",()=>setup()(`
  S.supplier.ferro="central";
  S.stock.ferro=MATERIALS.ferro.cap-3;
  spawnTruck("ferro",10,150,null,0,100);
  for(let i=0;i<1800&&S.trucks.length;i++)updateTrucks(1/60);
  assert.equal(S.trucks.length,0);
  assert.equal(S.deliveries.length,1);
  assert.equal(S.deliveries[0].qty,7);
  assert.equal(S.deliveries[0].costDue,0);
  assert.equal(S.stock.ferro,MATERIALS.ferro.cap);
  assert.equal(S.cash,42000-150-350);
  assert.equal(commitments(),100);
`));

test("3º andar usa 30 blocos de 62% até 72% e retoma com a primeira fração da descarga",()=>setup()(`
  S.board.cards=[0,1,2,1,2,0,2,0,null];
  S.board.open=false;
  S.floors.forEach((f,i)=>Object.assign(f,{struct:1,mason:i===2?.62:1,insp:i===2?0:1,done:i<2}));
  S.stock.blocos=30;
  S.speed=4;
  for(let i=0;i<200&&S.stock.blocos>0;i++)tick(lastTs+50);
  assert.equal(S.stock.blocos,0);
  assert.equal(displayPercent(S.floors[2].mason),72);
  assert.equal(stageRatePerDay().reason,"sem-blocos");
  const stopped=S.floors[2].mason;
  tick(lastTs+50);
  assert.equal(stopped,S.floors[2].mason);
  spawnTruck("blocos",100,0,null,0,0);
  S.trucks[0].state="baia";
  tick(lastTs+50);
  tick(lastTs+50);
  assert.ok(S.trucks[0].unloadLeft>80);
  assert.ok(S.floors[2].mason>stopped);
  assert.equal(stageRatePerDay().reason,"");
`));
test("Atraso de blocos afeta pedreiros e preserva a estrutura paralela",()=>setup()(`
  S.board.cards[1]=1; S.board.cards[3]=0; S.board.open=false;
  S.floors[0].struct=1;
  S.stock.blocos=0;
  assert.equal(stageRatePerDay().stage.id,"alvenaria");
  assert.equal(stageRatePerDay().floor,0);
  S.stock.blocos=30;
  decisionBalloon=(id,title,body,choices)=>choices[2].fn();
  supplierDelayEvent({mat:"blocos",qty:100},{name:"Teste",rel:80});
  assert.ok(frontRate("estrutura").rate>0);
  assert.equal(frontRate("alvenaria").reason,"remanejada");
  S.day++;
  assert.ok(frontRate("alvenaria").rate>0);
`));

test("Sandbox começa desligado e só oferece resgate quando ativado",()=>setup()(`
  const rescue={label:"Resgate"};
  assert.equal(sandboxEnabled,false);
  assert.equal(endOptions(rescue).some(x=>x===rescue),false);
  sandboxEnabled=true;
  assert.ok(endOptions(rescue).includes(rescue));
  sandboxEnabled=false;
  assert.equal(endOptions(rescue).length,2);
`));
test("Nova missão começa sem contratações ou compras",()=>setup()(`
  S=freshState();
  assert.equal(S.started,false);
  assert.equal(S.cash,START_CASH);
  assert.equal(S.contracts.length+S.deliveries.length,0);
  assert.ok(Object.values(S.crew).every(n=>n===0));
  assert.ok(Object.values(S.chars).every(c=>!c.active));
`));

test("Contratos dimensionam compras, trios e bônus para 3, 4 e 5 andares",()=>setup()(`
  for(let level=0;level<3;level++){
    configureProject(level);
    S=freshState();
    basicPlan();
    for(const [key,m] of Object.entries(MATERIALS)){
      const qty=S.stock[key]+scheduledQty(key);
      assert.ok(qty>=m.perFloor*FLOORS && qty<m.perFloor*FLOORS+m.orderQty);
      assert.ok(Object.values(P.agenda[key]).every(n=>n<=2));
    }
    S.board=newBoard();
    const b=S.board;
    const solution=Array.from({length:6},(_,i)=>b.cards.map((_,k)=>
      (i%3+Math.floor(k/3)*(i<3?1:2)+k%3)%3)).find(a=>Object.keys(b.targets).every(k=>a[k]===b.targets[k]));
    assert.ok(solution);
    assert.equal(solution.length,(3+level)*3);
    b.cards=solution;
    for(const k of [0,1,2])assert.equal(remainingCards(k),0);
    for(let i=solution.length-1;i>=0;i--){settleCell(i);settleCell(i)}
    assert.equal(b.lines,[6,10,14][level]);
    assert.equal(b.hits,FLOORS);
    assert.equal(b.earned,[3750,5600,7450][level]);
  }
`));
test("Dívida no fechamento impede vitória sem saldo",()=>setup()(`
  let title;
  openModal=t=>title=t;
  S.cash=500;
  S.boletos=[{amount:500}];
  S.floors.forEach(f=>f.done=true);
  winGame();
  assert.equal(title,"O caixa zerou");
  assert.equal(S.cash,0);
`));

test("Quadro anterior à retomada não reverte hora, descarga nem progresso",()=>setup()(`
  S.board.cards[0]=0;
  S.board.open=false;
  S.floors[0].struct=.5;
  S.hour=9;
  spawnTruck("concreto",10,0,null,0,0);
  S.trucks[0].state="baia";
  const before=[S.hour,S.stock.concreto,S.floors[0].struct,S.trucks[0].unloadLeft];
  lastTs=5000;
  tick(3000);
  assert.deepEqual([S.hour,S.stock.concreto,S.floors[0].struct,S.trucks[0].unloadLeft],before);
  assert.equal(lastTs,5000);
  tick(5050);
  assert.ok(S.hour>9&&S.floors[0].struct>.5&&S.trucks[0].unloadLeft<10);
`));

test("Previsão e produção aplicam uma única penalidade climática",()=>setup()(`
  const normal=["estrutura","alvenaria"].map(key=>stagePace(key,1));
  for(const [city,structure,masonry] of [[3,.65,.65],[4,.75,.85],[5,1,1]]){
    configureProject(city);
    Object.assign(S,{snowing:freshState().snowing,raining:freshState().raining});
    S.board=newBoard();S.board.cards[0]=1;
    assert.equal(frontRate("estrutura").rate,normal[0]*structure);
    assert.equal(stagePace("alvenaria",1),normal[1]*masonry);
    assert.equal(forecast().paceStruct,stagePace("estrutura",2));
  }
`));
test("Manaus preserva a cobertura e Sapporo não dispara chuva",()=>setup()(`
  for(const city of [3,4]){
    configureProject(city);S=freshState();S.started=true;
    S.stock.blocos=300;S.rainCovered=true;
    startNextDay();startNextDay();
    assert.equal(S.stock.blocos,300);
    assert.equal(S.raining,city===3);
    assert.equal(S.snowing,city===4);
    S.rainCovered=false;startNextDay();
    assert.equal(S.stock.blocos,city===3?264:300);
  }
`));
test("Torre de Dubai tem 36 etapas e cargas dentro do prazo",()=>setup()(`
  configureProject(5);S=freshState();basicPlan();
  assert.equal(S.floors.length,12);
  assert.equal(newBoard().cards.length,36);
  for(const [key,m] of Object.entries(MATERIALS)){
    assert.ok(agendaTrucks(key)*m.orderQty+m.start>=m.perFloor*FLOORS);
    assert.ok(agendaDates(key).every(day=>day<=deadline()));
  }
`));


test("Boleto de R$ 423 entra no saldo de entrega mesmo vencendo no dia 10",()=>setup()(`
  S=freshState();basicPlan();
  S.supplier.blocos="vale";
  editDay("blocos",6,1);
  const invoice=S.deliveries.find(d=>d.mat==="blocos"&&d.dueDay===6);
  assert.equal(invoice.boletoDue,423);
  const withDebt=projectedFinal().final;
  invoice.boletoDue=0;
  assert.equal(projectedFinal().final-withDebt,423);
  invoice.boletoDue=423;
  const previous=projectedFinal().final;
  editDay("concreto",7,1);
  const total=planTotals();
  assert.equal(total.total,total.upfront+total.onDelivery+total.boletos);
  assert.equal(projectedFinal().final,previous-(quoteLoads("concreto",9).total-quoteLoads("concreto",8).total));
`));

test("Pedido de 1 ou 2 cargas é idempotente e preserva a fila dos outros materiais",()=>setup()(`
  S=freshState();
  editDay("ferro",1,1);editDay("concreto",1,2);editDay("blocos",1,1);
  editDay("concreto",1,1);editDay("concreto",1,1);
  assert.equal(dayOrder(1).join(","),"ferro,concreto,blocos");
  editDay("concreto",1,0);
  assert.equal(dayOrder(1).join(","),"ferro,blocos");
  distributeLoads("concreto");rebuildPlanContracts();
  assert.equal(agendaTrucks("concreto"),5);
  assert.equal(dayOrder(1).slice(0,2).join(","),"ferro,blocos");
`));

test("Reserva de pedreiros entra uma vez sem ociosidade na largada",()=>setup()(`
  S=freshState();basicPlan();
  const full=dailyBurn();
  showBoard=()=>{};startObra();
  assert.equal(S.crew.pedreiro,0);
  assert.equal(pendingCount("pedreiro"),3);
  assert.equal(idleInfo().idle.pedreiro,0);
  assert.equal(dailyBurn(),full-3*CREW.pedreiro.daily);
  const before=S.cash;
  cancelReinforcement("pedreiro");
  assert.equal(S.cash,before);
  completeStruct(0);completeStruct(0);
  assert.equal(pendingCount("pedreiro"),0);
  assert.equal(S.crew.pedreiro,2);
  assert.equal(dailyBurn(),full-CREW.pedreiro.daily);
`));

test("Cotação de cada fornecedor fecha com as cobranças de planejamento e de obra",()=>setup()(`
  for(const mat of Object.keys(MATERIALS))for(const sup of SUPPLIERS[mat]){
    S.supplier[mat]=sup.key;
    for(const n of [1,3,8,44]){
      const q=quoteLoads(mat,n,sup.key),order=contractCalc(mat,n,1,1,sup.key,true);
      assert.equal(q.total,q.upfront+n*(q.perDelivery+q.perBoleto));
      assert.equal(order.total,q.total);
      assert.equal(order.upfront,q.upfront);
      assert.equal(calcFromDates(mat,order.dates).perBoleto,q.perBoleto);
    }
  }
`));

test("Projeção fecha com a folha, renovações, reservas e contratos das seis obras",()=>setup()(`
  for(let level=0;level<PROJECTS.length;level++){
    configureProject(level);S=freshState();basicPlan();
    const f=forecast(),p=projectedFinal();
    const paidDays=p.days-1;
    const before=Math.ceil(f.structDoneDay[0])-1;
    const payroll=paidDays*dailyBurn()-before*S.crew.pedreiro*CREW.pedreiro.daily;
    assert.equal(p.wages,payroll);
    const daily=Math.round(Object.keys(CHARACTERS).reduce((sum,k)=>sum+(S.chars[k].active?renewal(k):0),0));
    assert.equal(p.renewal,Math.max(0,paidDays-7)*daily);
    assert.equal(p.final,START_CASH+p.income-p.salaries-payroll-p.renewal-p.lateFine-p.fees-p.reworkReserve-planTotals().total-foundationCost() /* 4.1: reserva de retrabalho na projeção */-FLOORS*(INTERNAL.inst.cost+INTERNAL.finish.cost)-(S.forecastDay?coverPrice():0));
  }
`));


test("5 FPS e 20 FPS avançam o mesmo tempo sem atravessar uma pausa",()=>setup()(`
  S.board.open=false;S.board.cards[0]=1;
  const before=JSON.stringify(S);
  lastTs=0;
  for(let t=200;t<=2000;t+=200)tick(t);
  const slow=[S.hour,S.stock.ferro,S.floors[0].struct];
  S=JSON.parse(before);lastTs=0;
  for(let t=50;t<=2000;t+=50)tick(t);
  assert.deepEqual(slow,[S.hour,S.stock.ferro,S.floors[0].struct]);
  assert.ok(Math.abs(S.hour-(7+22/60))<1e-7);
  S.paused=true;tick(2800);
  assert.equal(S.hour,slow[0]);
  S.paused=false;S.board.cards[0]=null;
  showBoard=()=>{S.board.open=true;S.paused=true;};
  tick(3000);
  assert.equal(S.hour,slow[0]);
`));

test("Reserva de segurança custa uma vez e reduz o risco do turno contratado",()=>setup()(`
  S.board.open=false;
  const cash=S.cash;
  safetyBriefing();safetyBriefing();
  assert.equal(S.cash,cash-60);
  authorizeOvertime();
  assert.equal(S.overtimeRisk,4);
  nextRoll=()=>.05;
  startNextDay();
  assert.equal(S.injuredServentes,0);
  assert.equal(riskPercent(),12);
  authorizeOvertime();startNextDay();
  assert.equal(S.injuredServentes,1);
`));

test("Esperar não repete a decisão no dia seguinte até mudar a entrega",()=>setup()(`
  S.board.open=false;S.board.cards[0]=0;
  S.stock.concreto=0;
  const ids=[];
  decisionBalloon=(id,title,body,buttons)=>{ids.push(id);buttons.at(-1).fn?.();};
  checkDecisions();S.day++;checkDecisions();
  assert.equal(ids.join(","),"falta-concreto");
  S.deliveries.push({id:9,mat:"concreto",dueDay:5,status:"agendada"});
  checkDecisions();
  assert.equal(ids.length,2);
`));

test("Pergunta sobre hora extra respeita ritmo e preferência por obra",()=>setup()(`
  S.board.open=false;S.board.cards[0]=0;S.hour=16;
  S.floors[0].struct=.99;
  assert.equal(behindSchedule(),false);
  S.floors[0].struct=0;S.day=2;
  const ids=[];
  decisionBalloon=(id,title,body,buttons)=>{ids.push(id);buttons.at(-1).fn?.();};
  checkDecisions();S.day++;S.lastActionClock=(S.day-1)+(S.hour-7)/11; /* interrupção recente: sem foco de trecho longo (item 26) */
  checkDecisions();
  assert.equal(ids.join(","),"overtime");
  assert.equal(S.muteOvertime,true);
  S=freshState();assert.ok(!S.muteOvertime);
`));

test("Agenda da torre evita remarcações e a projeção respeita a última carga",()=>setup()(`
  configureProject(5);S=freshState();basicPlan();
  assert.equal(S.crew.armador,4);
  assert.ok(projectedFinal().fees<=700); /* 4.1: agenda da torre no consumo, sem remarcação prevista */
  assert.ok(agendaDates("ferro").at(-1)<=15); /* 4.1: antes passava do dia 18 e estrangulava a obra */
  const day=agendaDates("blocos").at(-1);
  editDay("blocos",day,0);
  editDay("blocos",26,2);
  assert.ok(projectedFinal().days>=26);
  configureProject(0);S=freshState();basicPlan();
  assert.equal(S.crew.armador,3);
  const cash=S.cash,base=projectedFinal().final;
  assert.ok(base>0);
  assert.equal(boardScenario(base).final,base+3*400+250+4*300);
  assert.equal(S.cash,cash);
`));

test("Campanha retém melhores resultados e ignora sandbox",()=>setup()(`
  const store={};
  globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v};
  S.cash=1200;rememberResult(3);
  S=freshState();S.started=true;S.cash=2300;rememberResult(1);
  S=freshState();S.started=true;S.practice=true;S.cash=9000;rememberResult(3);
  const best=readRecords()[project.city];
  assert.equal(best.stars,3);assert.equal(best.cash,2300);
`));

test("Cada cidade conserva seu trio e o próximo sorteio sobrevive à retomada",()=>setup()(`
  const store={};
  globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]};
  const ids=()=>Object.values(CHARACTERS).map(c=>c.id).join("/");
  drawTeam();const first=ids();
  configureProject(2);drawTeam();assert.notEqual(ids(),first);
  configureProject(0);drawTeam();assert.equal(ids(),first);
  const team=profile().team;
  delete S.rng;delete S.shiftSeed;
  writeLocal(LEGACY_RUN,{team,city:0,state:S,prompts:[],sceneTime:0});
  const run=savedRun();
  assert.equal(readLocal(LEGACY_RUN),null);
  assert.equal(run.version,SAVE_VERSION);
  S=run.state;const rolls=[nextRoll(),nextRoll(),nextRoll()];
  S=savedRun().state;
  assert.deepEqual([nextRoll(),nextRoll(),nextRoll()],rolls);
  writeLocal(SAVE_KEY,{...run,version:999});
  assert.equal(savedRun(),null);assert.ok(saveWarning);
  assert.equal(readLocal(SAVE_KEY).version,999);
`));

test("Revisão afeta o turno normal sem sortear de novo nem consumir eventos",()=>setup()(`
  S.shiftSeed=0;
  while((Math.imul(S.shiftSeed^1,2654435761)>>>0)/4294967296>=normalRisk()/100||
        (Math.imul(S.shiftSeed^1,2654435761)>>>0)/4294967296<normalRisk(true)/100)S.shiftSeed++;
  const start=JSON.stringify(S);
  startNextDay();assert.equal(S.injuredServentes,1);
  const rng=S.rng;
  S=JSON.parse(start);S.board.open=false;safetyBriefing();startNextDay();
  assert.equal(S.injuredServentes,0);assert.equal(S.rng,rng);
`));

test("Lote fecha os centavos e paga alvo e trio pela metade (4.1: lote reage)",()=>setup()(`
  configureProject(5);S=freshState();basicPlan();
  const before=planTotals(),estimate=projectedFinal().final;
  S.volume=true;rebuildPlanContracts();
  const after=planTotals();
  assert.ok(after.total<before.total&&after.upfront>before.upfront);
  assert.equal(after.upfront+after.onDelivery+after.boletos,after.total);
  assert.equal(projectedFinal().final-estimate,before.total-after.total);
  assert.equal(boardScenario(0).bonus,FLOORS*PAY.cash+0.5*(Math.floor(FLOORS/2)*PAY.target+starLines()*PAY.line));
  S.board=newBoard();S.board.cards.splice(0,3,0,1,2);
  S.board.targets[0]=0;
  assert.equal(boardGain(2,2).total,PAY.line/2); /* preview promete a metade */
  [0,1,2].forEach(settleCell);
  assert.ok(S.board.lines&&S.board.hits);
  assert.equal(S.board.earned,PAY.cash+PAY.target/2+PAY.line/2); /* pago = prometido */
`));

test("Checkpoint não regrava uma obra pausada sem mudanças",()=>setup(true)(`
  let writes=0;
  globalThis.localStorage={setItem:()=>writes++};
  S.paused=true;dirty=true;
  saveRun();saveRun();
  assert.equal(writes,1);
  S.board.open=false;
  saveRun();saveRun();
  assert.equal(writes,2);
  S.board.cards[0]=0;S.paused=false;simulateStep(.01);saveRun();
  assert.equal(writes,3);
`));

test("Decisão aberta bloqueia gestão até uma resposta",()=>setup()(`
  S.decisionOpen=true;S.chars.jorge.active=true;
  const initial=JSON.stringify(S);
  goTab("equipe");dismissCharacter("jorge");hireCharacter("pedro");hireCrew("servente",-1);
  assert.ok(!sheetOpen);assert.equal(JSON.stringify(S),initial);
`));

test("A cidade mantém a semente até uma entrega válida, mesmo trocando o trio",()=>setup()(`
  const store={};
  globalThis.localStorage={getItem:k=>store[k]??null,setItem:(k,v)=>store[k]=v,removeItem:k=>delete store[k]};
  const original={jorge:"lara",luiz:"luiz",pedro:"rita"};
  writeLocal("prumo.roster."+project.city,original);
  writeLocal("prumo.records.39",{Lisboa:{stars:2,cash:700}});
  Math.random=()=>0.25;
  const start=profile();
  assert.equal(start.version,1);assert.equal(start.team.pedro,"rita");
  assert.equal(readRecords().Lisboa.cash,700);
  assert.equal(readLocal(RECORDS).version,1);assert.equal(readLocal("prumo.records.39"),null);
  assert.equal(readLocal("prumo.roster."+project.city),null);
  function restart(){
    S=freshState(profile().seed);S.started=true;
    return [S.forecastDay,JSON.stringify(newBoard().targets),nextRoll()];
  }
  const first=restart();
  Math.random=()=>0.75;
  drawTeam({...original,luiz:"kenji"});
  profileCache.clear();assert.equal(profile().team.luiz,"kenji");
  assert.deepEqual(restart(),first);
  S.practice=true;rememberResult(2);assert.equal(profile().seed,start.seed);
  S.practice=false;rememberResult(2);assert.notEqual(profile().seed,start.seed);
`));

test("Revisão só antes de 12h e antes da hora extra",()=>setup()(`
  S.board.open=false;
  S.hour=12;const cash=S.cash;safetyBriefing();assert.equal(S.cash,cash);
  S.hour=11.99;safetyBriefing();assert.equal(S.cash,cash-60);
  assert.equal(normalRisk(),1.5);assert.equal(normalRisk(true),0.5);
  configureProject(5);assert.equal(normalRisk(),6);assert.equal(normalRisk(true),1);
  S.safetyDay=0;S.overtime=true;safetyBriefing();assert.equal(S.cash,cash-60);
`));

test("Lote exige três cargas na agenda, preserva preferência e diferencia o crédito",()=>setup()(`
  configureProject(2);S=freshState();S.volume=true;basicPlan();
  assert.ok(S.volume&&lotReady());
  clearPlan();assert.ok(S.volume&&!lotReady());
  editDay("blocos",1,2);
  assert.equal(calcFromDates("blocos",[1,1],"vale").total,quoteLoads("blocos",2,"vale").total);
  assert.ok(planWarnings().some(w=>w.kind==="bad"&&w.text.includes("3 cargas")));
  editDay("ferro",2,1);assert.ok(lotReady());
  const offers=SUPPLIERS.blocos.map(x=>quoteLoads("blocos",3,x.key,true));
  assert.deepEqual(offers.map(q=>Math.round(q.upfront/q.total*100)),[60,50,40]);
  for(const q of offers)assert.equal(q.total,q.upfront+3*(q.perDelivery+q.perBoleto));
`));

test("Vitória sugere a próxima obra ou explica o que faltou para a terceira estrela",()=>setup()(`
  const best={stars:2,cash:5000};
  S.board.lines=starBoardPoints();S.board.hits=0;
  const win=victorySummary(3,starScore(),best,PROJECTS[1]);
  assert.equal(win.buttons[0].label,"Próxima obra: Lisboa");
  assert.ok(win.result.includes(fmt(best.cash)));
  S.board.lines--;
  const near=victorySummary(2,starScore()-100,best,PROJECTS[1]);
  assert.equal(near.buttons[0].label,"Repetir para a 3ª estrela");
  assert.ok(near.result.includes("100 pontos")&&near.result.includes("1 ponto de tabuleiro"));
  assert.equal(victorySummary(2,0,best,PROJECTS[1]).buttons[0].label,win.buttons[0].label);
  assert.equal(victorySummary(3,starScore(),best,null).buttons[0].label,"Mapa de obras");
`));

test("Falência por aditivo detalha o caixa e congela a fila sem cobranças",()=>setup()(`
  let report="";
  openModal=(title,body)=>report=body;
  closeSheet=()=>{};
  decisionBalloon=(id,title,body,buttons)=>{buttons[0].fn();return true};
  S.board.open=false;S.stats.idleCost=1300;
  offerPromo();additiveOffer();
  assert.ok(cashBreakdown(0).includes(fmt(3500))); /* 4.1: líquido do aditivo, sem drenar caixa */
  const queue=JSON.stringify(S.trucks);
  /* 4.1: o aditivo não drena mais o caixa; a falência vem de um boleto */
  S.boletos.push({dueDay:S.day+1,amount:900,label:"concreto"});
  S.cash=500;S.day++;processBoletos();
  assert.ok(S.finished&&S.paused);assert.equal(S.cash,0);
  assert.ok(report.includes("Aditivo")&&report.includes(fmt(3500))&&report.includes(fmt(2370)));
  tick(lastTs+1000);assert.equal(JSON.stringify(S.trucks),queue);
`));

test("Parados hoje distingue custo incorrido e ritmo depois da dispensa",()=>setup()(`
  S.board.open=false;S.idleToday=80;S.stock.concreto=0;
  const before=idleInfo().rate;
  hireCrew("armador",-1);
  assert.equal(idleInfo().rate,before-CREW.armador.daily);
  assert.ok(idleSummary().includes("4 armadores")&&idleSummary().includes(fmt(80)));
  assert.ok(idleSummary().includes(fmt(idleInfo().rate)));
  S.crew.pedreiro=0;S.pendingCrew=[{role:"pedreiro",qty:3,reserved:true,day:Infinity}];
  assert.ok(!idleSummary().includes("pedreiro"));
`));

test("Prévia respeita o lote e não gera o tabuleiro antes de jogar",()=>setup()(`
  const seed=S.rng;
  assert.ok(boardPreview().includes(fmt(PAY.line)));
  assert.ok(!boardPreview(true).includes(fmt(PAY.line)));
  assert.equal(S.rng,seed);
`));

test("Só três atrasos interrompem e a troca emergencial exige caixa para cada carga",()=>setup()(`
  let prompts=0;
  decisionBalloon=(id,title,body,buttons)=>{prompts++;buttons[0].fn();return true};
  S.board.open=false;
  S.deliveries=Array.from({length:8},(_,i)=>({id:i+1,status:"atrasada",mat:"blocos",qty:100,dueDay:S.day,supplier:"vale"}));
  for(const d of S.deliveries)supplierDelayEvent(d,supplierOf(d.mat,d.supplier));
  assert.equal(prompts,3);
  assert.ok(S.deliveries.every(d=>d.dueDay===S.day+1));
  assert.equal(S.deliveries.filter(d=>d.groupDay).length,5);
  S.cash=1;
  const d=S.deliveries[4];
  assert.equal(replaceLateLoad(d),false);assert.equal(d.status,"atrasada");
  S.cash=20000;
  assert.ok(replaceLateLoad(d));assert.equal(S.trucks.length,1);
  assert.equal(S.deliveries.filter(x=>x.status==="cancelada").length,1);
  assert.equal(replaceLateLoad(d),false);
  rescheduleDelivery(6);assert.equal(S.deliveries[5].groupDay,undefined);
  assert.equal(S.deliveries[5].dueDay,S.day+2);assert.equal(S.deliveries[6].dueDay,S.day+1);
`));

test("Nova York troca caixa por medições e paga o pedido do cliente uma vez",()=>setup()(`
  configureProject(2);S=freshState();basicPlan();
  const initial=projectedFinal().final;
  selectTerms(true);
  assert.equal(S.cash,START_CASH-13500);
  assert.equal(projectedFinal().final,initial+1000);
  S.started=true;const cash=S.cash;
  decisionBalloon=(id,title,body,buttons)=>buttons[0].fn();
  siteEvent("change");assert.equal(S.cash,cash-450);
  completeInsp(0);completeInsp(0);
  assert.equal(S.cash,cash+MED_INSP+2900+S.changePay-450);
  assert.equal(S.changePending,false);
`));
test("Bomba consome caixa uma vez e expira no próximo turno",()=>setup()(`
  S.board.open=false;S.board.cards[0]=0;
  const rate=stagePace("estrutura",1);
  S.cash=75;assert.equal(rentMachine("pump"),false);
  S.cash=5000;assert.ok(rentMachine("pump"));
  assert.equal(stagePace("estrutura",1),rate*1.6);
  assert.equal(rentMachine("pump"),false);assert.equal(S.cash,4925);
  S.day++;assert.equal(stagePace("estrutura",1),rate);
`));
test("Segunda grua exige carta e consome os blocos das duas frentes",()=>setup()(`
  S.floors[0].struct=S.floors[1].struct=1;
  S.board.cards.fill(1);S.board.open=false;S.stock.blocos=100;S.stock.ferro=0;
  assert.equal(rentMachine("crane"),false); /* 4.1: grua sem estoque de blocos não aluga */
  S.stock.blocos=200;assert.ok(rentMachine("crane"));
  S.board.cards[4]=null;assert.ok(availableCells().includes(4));S.board.cards[4]=1;
  simulateStep(.05);
  const a=S.floors[0].mason,b=S.floors[1].mason;
  assert.ok(a>0);assert.ok(Math.abs(b/a-.6)<1e-8);
  assert.ok(Math.abs(200-S.stock.blocos-(a+b)*MATERIALS.blocos.perFloor)<1e-6);
`));
test("Agenda é reproduzível e fiscalização restringe só o turno",()=>setup()(`
  assert.deepEqual(eventCalendar(71),eventCalendar(71));
  assert.notDeepEqual(eventCalendar(71),eventCalendar(91));
  S.board.open=false;decisionBalloon=(id,title,body,buttons)=>buttons[1].fn();
  siteEvent("audit");assert.equal(rentReason("pump"),"Fiscalização");
  S.day++;assert.equal(rentReason("pump"),"");
  siteEvent("noise");assert.equal(S.quietDay,S.day);
`));
test("Semana vira na segunda às 3 UTC e o recorde não avança a campanha",()=>setup(true)(`
  const data={};globalThis.localStorage={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v};
  const monday=Date.UTC(2026,11,21,3);
  assert.notEqual(weekSpec(monday-1).date,weekSpec(monday).date);
  const w=weekSpec();configureProject(w.index);S=freshState(w.seed);S.week=w;S.started=true;
  S.cash=650;S.volume=false;S.stats.overtimeDays=1;rememberResult(2);assert.ok(!weekBest(w));
  S.volume=true;S.stats.overtimeDays=0;rememberResult(2);S=freshState(w.seed);S.started=true;S.week=w;S.volume=true;S.cash=40;rememberResult(2);
  assert.equal(weekBest(w).cash,650);assert.equal(Object.keys(readRecords()).length,0);
  assert.ok(career().badges.weekly);assert.equal(Object.keys(career().people).length,0);
`));
test("Carreira inclui substituídos uma vez e ignora treino",()=>setup(true)(`
  const data={};globalThis.localStorage={getItem:k=>data[k]??null,setItem:(k,v)=>data[k]=v};
  noteHire("jorge");noteHire("jorge");S.chars.jorge.active=false;rememberResult(3);
  rememberResult(3);S.practice=true;rememberResult(3);
  assert.equal(career().people[CHARACTERS.jorge.id].count,1);
  assert.ok(career().badges.perfect);
`));

test("Fiscalização ocorre mesmo com aluguel ou revisão antes das 8h",()=>setup()(`
  S.board.open=false;S.board.cards[0]=0;
  S.calendar.audit=S.day;S.hour=7;assert.ok(rentMachine("pump"));
  const rate=stagePace("estrutura",1);S.hour=8;
  let count=0;decisionBalloon=(id,t,b,buttons)=>{assert.equal(id,"audit");count++;buttons[1].fn()};
  timedEvents();timedEvents();assert.equal(count,1);
  assert.equal(stagePace("estrutura",1),rate*.9);
  S.calendar.auditSeen=false;S.restricted=null;S.safetyDay=S.day;
  timedEvents();assert.ok(S.calendar.auditSeen);assert.equal(count,1);
  assert.equal(stagePace("estrutura",1),rate);
`));
test("Cliente exige espaço real e equipe até o pagamento variável",()=>setup()(`
  decisionBalloon=(id,t,b,buttons)=>buttons[0].fn();
  S.stock.blocos=601;siteEvent("change");assert.equal(S.cash,42000);
  S.stock.blocos=600;S.crew.pedreiro=1;siteEvent("change");assert.equal(S.cash,42000);
  S.crew.pedreiro=3;siteEvent("change");assert.equal(capacity("blocos"),600);
  assert.equal(effectiveCrewCount("pedreiro"),2);
  completeInsp(0);assert.equal(capacity("blocos"),700);assert.equal(effectiveCrewCount("pedreiro"),3);
  const offers=Array.from({length:50},(_,i)=>{S.shiftSeed=i;return clientPay()});
  assert.ok(Math.min(...offers)<450&&Math.max(...offers)>450);
`));
test("Grua antecipa uma carga sem criar material nem apagar boleto",()=>setup()(`
  S.board.open=false;S.board.cards.fill(0);S.stock.blocos=250;
  const d={mat:"blocos",dueDay:2,qty:100,status:"agendada",costDue:70,boletoDue:35};
  S.deliveries=[d];assert.ok(rentMachine("crane"));assert.equal(d.dueDay,1);
  assert.equal(S.stock.blocos,250);assert.equal(d.costDue,70);assert.equal(d.boletoDue,35);
  S.stats.idleCost=12;S.stats.billsPaid=9999;S.stats.promoPaid=8888;S.stats.rescheduleFees=500;
  const html=cashBreakdown(10000);assert.ok(html.includes("Ociosidade acumulada")&&html.includes(fmt(12)));
  assert.ok(html.includes("Aluguel")&&html.includes(fmt(145)));
`));
test("Calendário da 3.12 migra sem novo sorteio e preserva eventos já vistos",()=>setup()(`
  delete S.calendar;S.shiftSeed=91;migrateCalendar(S);
  assert.deepEqual(S.calendar,eventCalendar(91));S.calendar.auditSeen=true;
  migrateCalendar(S);assert.ok(S.calendar.auditSeen);
  delete S.calendar;S.day=7;S.phase="noite";migrateCalendar(S);
  assert.equal(S.calendar.audit,8);assert.equal(S.calendar.change,8);
  delete S.contractVersion;S.byStage=true;assert.equal(inspectionPay(),MED_INSP+1800);
`));

test("Medição antecipa 97% uma vez e não aprova a vistoria",()=>setup()(`
  let pick;decisionBalloon=(id,t,b,buttons)=>pick=buttons[0].fn;
  const cash=S.cash,net=Math.round(inspectionPay()*.97);
  measurement(0);pick();pick();
  assert.equal(S.cash,cash+net);assert.ok(!S.floors[0].done);
  S=JSON.parse(JSON.stringify(S));completeInsp(0);
  assert.equal(S.cash,cash+net);assert.equal(S.lastReceipt.pay,0);
  assert.ok(receiptText(S.lastReceipt).includes(fmt(net)));
  completeInsp(1);assert.equal(S.cash,cash+net+inspectionPay());
`));
test("Reservas do fim do turno só cobram no dia seguinte e não renovam",()=>setup()(`
  S.board.open=false;S.board.cards[0]=0;S.hour=17;
  decisionBalloon=(id,t,b,buttons)=>buttons.find(x=>x.label.startsWith("Reservar")).fn();
  planTomorrow();assert.equal(S.cash,42000);
  S=JSON.parse(JSON.stringify(S));S.day++;S.hour=7;
  applyTomorrow();applyTomorrow();assert.equal(rented(),"pump");assert.equal(S.cash,41925);
  S.day++;applyTomorrow();assert.ok(!rented());
  S.tomorrow={day:S.day,k:"review"};S.cash=1;applyTomorrow();assert.equal(S.cash,1);
  assert.notEqual(S.safetyDay,S.day);
`));
test("Remanejamento gratuito mantém a folha e retorna com o primeiro bloco",()=>setup()(`
  S.board.open=false;S.board.cards.fill(0);S.floors[0].struct=1;S.stock.blocos=0;
  const rate=frontRate("estrutura").rate,burn=dailyBurn(),idle=idleInfo().rate;
  const move=supportMove();assert.equal(move.from,"pedreiro");
  moveCrew(move);moveCrew(move);
  assert.equal(S.cash,42000);assert.equal(dailyBurn(),burn);
  assert.ok(frontRate("estrutura").rate>rate);assert.ok(idleInfo().rate<idle);
  S.stock.blocos=1;releaseSupport();assert.equal(effectiveCrewCount("pedreiro"),5);
  S.day++;assert.equal(effectiveCrewCount("pedreiro"),5);
`));
test("Eventos de obra longa seguem a semente e repetição vira aviso sem pausar (4.1)",()=>setup()(`
  const seen=[];let balloonCount=0;
  decisionBalloon=()=>{balloonCount++;return true};
  toast=title=>seen.push([S.day,title]);
  S.hour=10;S.shiftSeed=34;S.day=9;assert.equal(longEvent(),false);
  configureProject(5);S.board.open=false;
  for(S.day=1;S.day<19;S.day++){longEvent();longEvent();if(S.promoDay===S.day)seen.push([S.day,"promo"])}
  assert.deepEqual(seen.map(x=>x[0]),[9,12,15,18]);assert.equal(new Set(seen.map(x=>x[1])).size,3);
  assert.equal(balloonCount,0); /* repetição não interrompe; 1ª vez é do calendário */
`));
test("Carreira desconta salário e renovação e não altera o desafio semanal",()=>setup()(`
  const salary=CHARACTERS.luiz.salary;
  let count=3;career=()=>({people:{[CHARACTERS.luiz.id]:{count}}});
  assert.equal(careerRate("luiz"),.09);count=8; /* 4.1: 3% por entrega, teto 15% */
  assert.equal(renewal("luiz"),salary/7*.85);assert.equal(hireSalary("luiz"),Math.round(salary*.85));
  assert.equal(CHARACTERS.luiz.salary,salary);
  S.week=weekSpec();assert.equal(renewal("luiz"),salary/7);assert.equal(hireSalary("luiz"),salary);
`));
test("Contratos salvos da 3.14 mantêm medição mesmo após mudar a retenção",()=>setup()(`
  S.byStage=true;S.contractVersion=2;assert.equal(inspectionPay(),MED_INSP+4400);
  S.contractVersion=3;assert.equal(inspectionPay(),MED_INSP+2900);
`));

test("Ordens permanecem no save, não cobram em dobro e respeitam caixa e cancelamento",()=>setup()(`
  S.board.open=false;S.board.cards.fill(0);orders().machine="pump";
  S=JSON.parse(JSON.stringify(S));runOrders();runOrders();
  assert.equal(S.cash,41925);assert.equal(rented(),"pump");
  S.day++;S.cash=dailyBurn();runOrders();assert.ok(!rented());
  orders().machine="off";S.day++;S.cash=42000;runOrders();assert.equal(S.cash,42000);
`));
test("Turno, promoção e fechamento oferecem ações sem pausar",()=>setup()(`
  S.board.open=false;S.board.cards.fill(0);S.calendar.promo=1;
  S.hour=10;timedEvents();assert.equal(S.promoDay,1);assert.match(shiftAction(),/Oferta/);
  S.hour=17;timedEvents();assert.match(shiftAction(),/Fechamento/);
  assert.ok(!S.paused&&!S.decisionOpen);
`));
test("Medição só interrompe com risco de caixa ou contrato por etapa",()=>setup()(`
  S.board.open=false;S.board.cards.fill(0);S.chars.luiz.active=true;
  const f=S.floors[0];f.struct=f.mason=1;
  let prompts=0;decisionBalloon=id=>{if(id==="measure")prompts++};
  simulateStep(.05);assert.equal(prompts,0);assert.ok(f.offered);
  f.offered=false;S.cash=dailyBurn();simulateStep(.05);assert.equal(prompts,1);
  f.offered=false;S.cash=42000;S.byStage=true;simulateStep(.05);assert.equal(prompts,2);
`));
test("Esperar carga de amanhã não oculta desabastecimento sem agenda",()=>setup()(`
  S.board.open=false;S.board.cards.fill(0);S.stock.concreto=0;
  S.deliveries=[{id:1,dueDay:2,status:"agendada",mat:"concreto",qty:10}];
  let alerts=0;decisionBalloon=(id,t,b,buttons)=>{if(id==="falta-concreto"){alerts++;buttons.at(-1).fn()}};
  checkDecisions();assert.equal(alerts,1);
  S.day++;S.deliveries[0].dueDay=3;S.waitingFor={};checkDecisions();assert.equal(alerts,1);
  S.day++;S.waitingFor={};S.deliveries=[];checkDecisions();assert.equal(alerts,2);
`));

test("3.21: fundação, internas em paralelo e vistoria final obrigatória",()=>setup()(`
  S.foundation={type:"radier",prog:0,done:false};S.floors[0].struct=0;
  assert.equal(fronts().struct,null);
  assert.ok(frontRate("fundacao").rate>0);
  completeFoundation();
  assert.equal(S.floors[0].struct,.40); /* 4.1: crédito do radier */
  assert.ok(fronts().struct!==null);
  S.floors[0].struct=1;S.floors[0].mason=1;S.floors[1].struct=1;
  assert.ok(frontRate("inst").rate>0&&frontRate("inst").rate<5); /* desligada: meia velocidade */
  orders().internal="equilibrado";
  assert.ok(frontRate("inst").rate>0);
  const cash=S.cash;completeInternal("inst",0);
  assert.equal(S.cash,cash+INTERNAL.inst.cost);
  S.floors.forEach(f=>{f.struct=1;f.mason=1;f.insp=1;f.inst=1;f.finish=1;f.done=true;});
  assert.equal(fronts().final,0);
  addNeglect("rush","teste");assert.ok(reworkEstimate()>0);
  S.final.mode="desconto";S.final.discount=Math.round(reworkEstimate()*1.3);
  winGame=()=>{};completeFinal();assert.ok(S.final.done);
`));
test("3.21: tabuleiro não abre sobre menu e adiar guarda no badge",()=>setup()(`
  S.board.open=false;drawBoard=()=>{};
  sheetOpen="entregas";boardCheck();assert.equal(S.board.open,false);
  sheetOpen=null;boardCheck();assert.equal(S.board.open,true);
  closeBoard(true);assert.equal(S.board.open,false);
  boardCheck();assert.equal(S.board.open,false); /* adiado não reabre sozinho */
  const g=boardGain(0,1);assert.equal(g.casa,400);
`));

test("Resgate após inspeções não pula acabamento nem vistoria final",()=>setup()(`
  sandboxEnabled=true;closeSheet=clearRun=()=>{};
  scoreHTML=()=>({html:"",stockValue:0});cashBreakdown=detailsHTML=()=>"";
  let rescue,wins=0;openModal=(t,b,opts)=>rescue=opts[0].fn;winGame=()=>wins++;
  S.floors.forEach(f=>Object.assign(f,{struct:1,mason:1,insp:1,done:true}));
  bankrupt("diárias",100,50);rescue();
  assert.equal(wins,0);assert.equal(S.finished,false);
  assert.equal(fronts().inst,0);assert.equal(S.final.done,false);
  S.floors.forEach(f=>{f.inst=f.finish=1});
  bankrupt("vistoria",100,50);rescue();
  assert.equal(wins,0);assert.equal(fronts().final,0);
  completeFinal();assert.equal(wins,1);
`));

test("Fachada 3D é redesenhada quando termina o acabamento no mesmo turno",()=>{
  const scene=fs.readFileSync(path.join(__dirname,"scene3d.js"),"utf8");
  const sig=scene.slice(scene.indexOf("function floorSig("),scene.indexOf("function clearGroup("));
  setup()(sig+`
    Object.assign(S.floors[0],{struct:1,mason:1,insp:1,inst:1,finish:.9});
    const before=floorSig(0,{night:0});
    completeInternal("finish",0);
    assert.notEqual(floorSig(0,{night:0}),before);
  `);
});

test("Resumo da obra mostra a fundação e depois as frentes simultâneas",()=>setup()(`
  S.foundation={type:"sapata",prog:.4,done:false};
  assert.deepEqual(siteProgress(),[["Fundação",.4]]);
  S.foundation.done=true;
  Object.assign(S.floors[0],{struct:1,mason:.35});
  S.floors[1].struct=.25;
  assert.deepEqual(siteProgress(),[["Estrutura · 2º",.25],["Alvenaria · 1º",.35]]);
`));

test("Atalhos de caixa, cartas e compra respeitam uma decisão aberta",()=>setup()(`
  S.board.open=false;
  S.decisionOpen=true;
  const previousAction=S.actionDay;
  openModal=()=>assert.fail("Abriu o caixa");
  showSiteSummary();
  showBoard();
  placeOrder("blocos");
  assert.equal(S.actionDay,previousAction);
  assert.equal(S.board.open,false);
  assert.equal(S.cash,42000);
`));
