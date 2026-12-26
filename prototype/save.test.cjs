// Execute com node --test prototype/save.test.cjs
// 4.1: save corrompido/storage/migração/reload com prompt e tabuleiro/NaN/multa.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const i18n=fs.readFileSync(path.join(__dirname,"i18n.js"),"utf8");
const code=(i18n+"\n"+html.split("<script>")[1].split("</script>")[0]).split("\nbuildSprites();")[0];

function makeEl(id){
  const el={id,style:{},dataset:{},children:[],hidden:false,textContent:"",innerHTML:"",value:"",checked:false,disabled:false,
    parentElement:null,offsetHeight:100,offsetWidth:100,scrollTop:0,scrollLeft:0,clientHeight:100,clientWidth:100,
    classList:{_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)},
      toggle(c,f){f?this._s.add(c):this._s.delete(c)},contains(c){return this._s.has(c)}},
    setAttribute(){},getAttribute(){return null},appendChild(c){this.children.push(c);return c},
    prepend(c){this.children.unshift(c)},remove(){},
    querySelector(sel){return makeEl(id+sel)},querySelectorAll(){return[]},
    getContext(){return new Proxy({},{get:(t,k)=>k==="canvas"?el:()=>{},set:()=>true})},
    addEventListener(){},closest(){return null},animate(){return{}},
    getBoundingClientRect(){return{left:0,top:0,width:10,height:10}},cloneNode(){return makeEl(id+"clone")}};
  Object.defineProperty(el,"lastChild",{get(){return this.children[this.children.length-1]||null}});
  Object.defineProperty(el,"firstChild",{get(){return this.children[0]||null}});
  el.parentElement=el;return el;
}
function makeStore(){
  const map=new Map();const store={map,mode:"ok"};
  store.api={
    getItem(k){if(store.mode==="throwGet"||store.mode==="throwAll")throw Error("SecurityError");
      return map.has(k)?map.get(k):null;},
    setItem(k,v){if(store.mode==="throwSet"||store.mode==="throwAll")throw Error("QuotaExceededError");
      map.set(k,String(v));},
    removeItem(k){if(store.mode==="throwAll")throw Error("SecurityError");map.delete(k);}};
  return store;
}
function load(store=makeStore()){
  const els=new Map(),handlers={};
  const document={hidden:false,body:makeEl("body"),
    getElementById(id){if(!els.has(id))els.set(id,makeEl(id));return els.get(id);},
    querySelectorAll(){return[]},querySelector(sel){return makeEl(sel);},
    createElement(tag){return makeEl(tag);},addEventListener(ev,fn){(handlers[ev]??=[]).push(fn);}};
  let seed=123456789;const seededMath=Object.create(Math);
  seededMath.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ctx={assert,document,window:{addEventListener(ev,fn){(handlers["w:"+ev]??=[]).push(fn);},
      innerWidth:400,innerHeight:800},
    performance,requestAnimationFrame:()=>{},setTimeout:()=>0,clearTimeout:()=>{},
    localStorage:store.api,Math:seededMath};
  vm.createContext(ctx);
  vm.runInContext(code,ctx);
  const run=body=>vm.runInContext(`
    refreshAll=refreshHUD=renderPlan=log=syncPauseBtn=updateOvertimeBtn=drawScene=
    renderAgenda=refreshCards=measureChrome=buildCards=closeSheet=()=>{};
    __toasts=[];toast=(t,b)=>__toasts.push(t);
    ${body}`,ctx);
  return {ctx,run,els,handlers,store};
}
function startedDubai(env){
  env.run(`configureProject(5);drawTeam({jorge:"jorge",luiz:"luiz",pedro:"pedro"},true);
    S=freshState(123456789);basicPlan();startObra(true);S.paused=false;S.board.open=false;`);
}
function savedRaw(env){
  env.run(`dirty=true;saveRun();`);
  return env.store.map.get("prumo.run");
}

test("Save válido retoma e joga 200 frames sem NaN",()=>{
  const env=load();startedDubai(env);
  env.run(`for(let i=0;i<200;i++)simulateStep(.05);dirty=true;saveRun();`);
  const before=env.run(`({cash:S.cash,day:S.day})`);
  env.run(`resumeRun();S.paused=false;if(S.board.open)closeBoard(true);
    for(let i=0;i<200;i++)simulateStep(.05);`);
  const after=env.run(`({cash:S.cash,day:S.day,phase:S.phase,
    stock:Object.values(S.stock),finite:Number.isFinite(S.cash)})`);
  assert.ok(after.finite&&after.stock.every(Number.isFinite));
  assert.ok(["dia","noite"].includes(after.phase));
  assert.ok(after.day>=before.day);
});

test("Fuzz: ≥30 mutações do save caem no aviso, sem quebrar nem apagar",()=>{
  const env=load();startedDubai(env);
  env.run(`S.deliveries.push({id:900,mat:"ferro",supplier:"central",dueDay:S.day+1,qty:25,costDue:100,boletoDue:50,status:"agendada"});
    S.boletos.push({dueDay:S.day+2,amount:300,label:"ferro"});
    S.trucks.push({id:900,mat:"blocos",qty:150,loaded:150,unloadLeft:150,costDue:0,boletoDue:0,deliveryId:null,wx:0,wy:11.55,state:"rua",wp:0,t:0,vel:0,spawnIn:0,headingX:1,headingY:0,moving:false});`);
  const base=JSON.parse(savedRaw(env));
  const mutations=[
    ["foundation.type inválido",r=>r.state.foundation.type="xx"],
    ["entrega material inválido",r=>r.state.deliveries[0].mat="xx"],
    ["entrega status inválido",r=>r.state.deliveries[0].status="xx"],
    ["entrega fornecedor inválido",r=>r.state.deliveries[0].supplier="xx"],
    ["phase inválida congela",r=>r.state.phase="xx"],
    ["boleto amount texto = NaN",r=>r.state.boletos[0].amount="x"],
    ["cash negativo",r=>r.state.cash=-99999],
    ["cash absurdo",r=>r.state.cash=1e9],
    ["cash texto",r=>r.state.cash="abc"],
    ["day negativo",r=>r.state.day=-3],
    ["day absurdo",r=>r.state.day=999],
    ["hour 99",r=>r.state.hour=99],
    ["crew negativa",r=>r.state.crew.armador=-5],
    ["crew absurda",r=>r.state.crew.pedreiro=999],
    ["crew texto",r=>r.state.crew.servente="x"],
    ["estoque nulo",r=>r.state.stock.ferro=null],
    ["estoque negativo",r=>r.state.stock.blocos=-10],
    ["estoque absurdo",r=>r.state.stock.concreto=1e6],
    ["andar struct texto",r=>r.state.floors[0].struct="x"],
    ["andar struct 5",r=>r.state.floors[0].struct=5],
    ["carta 9",r=>r.state.board.cards[0]=9],
    ["carta texto",r=>r.state.board.cards[1]="x"],
    ["paid não-booleano",r=>r.state.board.paid[0]="sim"],
    ["alvo inválido",r=>r.state.board.targets={0:9}],
    ["trios adulterados",r=>r.state.board.trios=[[0,1,2]]],
    ["board.focus 99",r=>{r.state.board.open=true;r.state.board.focus=99;}],
    ["board.pick 9",r=>{r.state.board.open=true;r.state.board.pick=9;}],
    ["chars lixo",r=>r.state.chars={jorge:1}],
    ["stats vazio com tipo errado",r=>r.state.stats={loan:"x"}],
    ["supplier inválido",r=>r.state.supplier.ferro="xx"],
    ["ordersPolicy.internal inválido",r=>r.state.ordersPolicy={internal:"turbo"}],
    ["ordersPolicy.machine inválido",r=>r.state.ordersPolicy={machine:"turbo"}],
    ["prompt id desconhecido",r=>r.prompts=[{id:"inventado"}]],
    ["prompt falta material inválido",r=>r.prompts=[{id:"falta-ouro"}]],
    ["caminhão material inválido",r=>r.state.trucks[0].mat="xx"],
    ["caminhão estado inválido",r=>r.state.trucks[0].state="voando"],
    ["pendingCrew função inválida",r=>r.state.pendingCrew=[{role:"xx",qty:1,day:2}] ],
    ["calendar dia texto",r=>r.state.calendar.audit="amanhã"],
    ["neglect texto",r=>r.state.neglect={safety:"x"}],
    ["final.mode inválido",r=>r.state.final.mode="talvez"],
    ["speed inválida",r=>r.state.speed=99],
    ["week inválida",r=>r.state.week={date:1,index:99,seed:"x"}],
  ];
  assert.ok(mutations.length>=30);
  for(const [name,mutate] of mutations){
    const clone=structuredClone(base);mutate(clone);
    const raw=JSON.stringify(clone);
    env.store.map.set("prumo.run",raw);
    const result=env.run(`(()=>{const r=savedRun();return {ok:!!r,warning:warningText(saveWarning)};})()`);
    assert.equal(result.ok,false,name);
    assert.ok(result.warning.includes("danificada"),name);
    assert.equal(env.store.map.get("prumo.run"),raw,name+": save preservado");
    env.run(`resumeRun();`); /* não lança nem congela */
  }
  for(const raw of ["{truncado","null","[]",JSON.stringify({...base,version:2})]){
    env.store.map.set("prumo.run",raw);
    assert.equal(env.run(`!!savedRun()`),false,raw);
    assert.equal(env.store.map.get("prumo.run"),raw);
  }
});

test("Dano saneável de versão antiga ganha default e retoma",()=>{
  const env=load();startedDubai(env);
  const base=JSON.parse(savedRaw(env));
  for(const field of ["asked","waitingFor","crewNotified","sentHome","objective","additive","runId"]){
    const clone=structuredClone(base);delete clone.state[field];
    env.store.map.set("prumo.run",JSON.stringify(clone));
    assert.equal(env.run(`!!savedRun()`),true,field);
  }
  const clone=structuredClone(base);
  delete clone.state.asked;clone.prompts=[{id:"falta-concreto"}];clone.state.stock.concreto=0;
  env.store.map.set("prumo.run",JSON.stringify(clone));
  env.run(`resumeRun();`); /* prompt falta-* sem asked não lança */
});

test("Migração não liga ordem: internal ausente retoma desligado",()=>{
  const env=load();startedDubai(env);
  const base=JSON.parse(savedRaw(env));
  base.state.ordersPolicy={machine:"auto",move:true,review:true};
  env.store.map.set("prumo.run",JSON.stringify(base));
  const orders=env.run(`savedRun().state.ordersPolicy`);
  assert.deepEqual({...orders},{machine:"auto",move:true,review:true,internal:"off"});
  delete base.state.ordersPolicy;
  env.store.map.set("prumo.run",JSON.stringify(base));
  env.run(`resumeRun();`);
  assert.deepEqual({...env.run(`orders()`)},{machine:"off",move:false,review:false,internal:"off"});
});

test("Guardas no motor: decisão ou tabuleiro abertos bloqueiam gestão",()=>{
  const env=load();startedDubai(env);
  for(const state of ["decision","board"]){
    env.run(`
      S.cash=50000;S.hour=8;S.overtime=false;S.safetyDay=0;S.decisionOpen=false;S.board.open=false;
      S.pendingCrew=[{role:"armador",qty:1,day:S.day+1,hour:7}];
      S.contracts=[{id:77,mat:"ferro",supplier:"central",trucks:1,upfront:100,cancelled:false,paidUpfront:false}];
      S.deliveries=[{id:77,contractId:77,mat:"ferro",supplier:"central",dueDay:S.day+1,qty:25,costDue:10,status:"agendada"}];
      sheetOpen=null;
      ${state==="decision"?"S.decisionOpen=true;":"S.board.open=true;"}
      __before={cash:S.cash,crew:{...S.crew},pending:S.pendingCrew.length,
        chars:Object.values(S.chars).map(c=>c.active).join()};
      authorizeOvertime();safetyBriefing();hireCrew("armador",1);hireCrew("armador",-1);
      hireCharacter("luiz");dismissCharacter("jorge");cancelReinforcement("armador");
      goTab("equipe");sellSurplus();/* cancelContract removida (item 34, morta); cancelDelivery segue guardada */cancelDelivery(77);rescheduleDelivery(77);
      placeOrder("ferro");rentMachine("pump");
    `);
    const after=env.run(`({cash:S.cash,crew:S.crew,pending:S.pendingCrew.length,
      chars:Object.values(S.chars).map(c=>c.active).join(),overtime:S.overtime,
      safetyDay:S.safetyDay,sheetOpen,cancelled:S.contracts[0].cancelled,
      delivery:S.deliveries[0].status,dueDay:S.deliveries[0].dueDay,before:__before})`);
    assert.equal(after.cash,after.before.cash,state);
    assert.deepEqual({...after.crew},{...after.before.crew},state);
    assert.equal(after.pending,after.before.pending,state);
    assert.equal(after.chars,after.before.chars,state);
    assert.equal(after.overtime,false,state);
    assert.equal(after.safetyDay,0,state);
    assert.equal(after.sheetOpen,null,state);
    assert.equal(after.cancelled,false,state);
    assert.equal(after.delivery,"agendada",state);
  }
  /* resposta do próprio balão é a exceção: hora extra do balão funciona */
  env.run(`S.board.open=false;S.decisionOpen=true;decisionAnswering=true;authorizeOvertime();decisionAnswering=false;`);
  assert.equal(env.run(`S.overtime`),true);
});

test("Decisão e tabuleiro nunca coexistem abertos",()=>{
  const env=load();startedDubai(env);
  env.run(`S.board.open=true;S.paused=true;
    decisionBalloon("cash","Teste","corpo",[{label:"Ok"}]);`);
  assert.equal(env.run(`S.decisionOpen`),false); /* espera na fila */
  assert.equal(env.run(`decisionQueue.length`),1);
  env.run(`closeBoard(true);`);
  assert.equal(env.run(`S.board.open`),false);
  assert.equal(env.run(`S.decisionOpen`),true); /* abre ao fechar o tabuleiro */
  assert.equal(env.run(`activePrompt.id`),"cash");
  /* sheet aberto bloqueia tabuleiro; tabuleiro aberto bloqueia sheet */
  env.run(`S.decisionOpen=false;activePrompt=null;decisionQueue.length=0;sheetOpen="equipe";showBoard();`);
  assert.equal(env.run(`S.board.open`),false);
  env.run(`sheetOpen=null;showBoard(true);goTab("equipe");`);
  assert.equal(env.run(`S.board.open`),true);
  assert.equal(env.run(`sheetOpen`),null);
});

test("Tabuleiro desligável: badge reabre e religa",()=>{
  const env=load();startedDubai(env);
  env.run(`S.foundation={type:"sapata",prog:1,done:true};S.phase="dia";S.paused=false;boardCheck();`);
  assert.equal(env.run(`S.board.open`),true);
  env.run(`closeBoard("mute");`);
  assert.equal(env.run(`S.board.muted`),true);
  env.run(`S.floors[0].struct=1;boardCheck();`);
  assert.equal(env.run(`S.board.open`),false); /* casa nova não reabre sozinha */
  env.run(`showBoard(true);`);
  assert.equal(env.run(`S.board.open`),true);
  assert.equal(env.run(`S.board.muted`),false);
});

test("Storage ilegível avisa em vez de apagar em silêncio",()=>{
  const store=makeStore();const env=load(store);startedDubai(env);savedRaw(env);
  store.mode="throwGet";
  assert.equal(env.run(`savedRun()`),null);
  assert.ok(env.run(`warningText(storageWarning)`).includes("indisponível"));
  store.mode="ok";
  store.map.set("prumo.records","{corrompido");
  assert.deepEqual({...env.run(`readRecords()`)},{});
  assert.ok(env.run(`warningText(storageWarning)`).length>0);
  store.map.set("prumo.company.1",JSON.stringify({people:"x"}));
  assert.deepEqual({...env.run(`career().people`)},{});
  store.map.set("prumo.week.1.2026-12-21","{corrompido");
  assert.ok(env.run(`weekBest({date:"2026-12-21"});__toasts.length`)>0);
});

test("Resultado só marca após gravar e carreira não reconta em replay",()=>{
  const store=makeStore();const env=load(store);startedDubai(env);
  env.run(`S.cash=9000;`);
  store.mode="throwSet";
  env.run(`rememberResult(2);`);
  assert.ok(!env.run(`S.resultRecorded`));
  store.mode="ok";
  env.run(`rememberResult(2);`);
  assert.equal(env.run(`S.resultRecorded`),true);
  const count1=env.run(`Object.values(career().people).reduce((s,p)=>s+p.count,0)`);
  assert.ok(count1>0);
  /* replay da mesma obra (mesmo runId): não reconta */
  env.run(`S.resultRecorded=false;rememberResult(2);`);
  assert.equal(env.run(`Object.values(career().people).reduce((s,p)=>s+p.count,0)`),count1);
});

test("Planejamento salvo restaura fundação, equipe, fornecedores e agenda",()=>{
  const env=load();
  env.run(`configureProject(5);drawTeam({jorge:"jorge",luiz:"luiz",pedro:"pedro"},true);
    S=freshState(123456789);basicPlan();P.step=1;savePlan();
    __plan={crew:{...S.crew},supplier:{...S.supplier},foundation:S.foundation.type,
      agenda:JSON.stringify(P.agenda)};`);
  assert.ok(env.store.map.has("prumo.plan"));
  env.run(`resetGame();`);
  assert.equal(env.run(`restorePlan()`),true);
  const restored=env.run(`({crew:S.crew,supplier:S.supplier,foundation:S.foundation.type,
    agenda:JSON.stringify(P.agenda),step:P.step,plan:__plan})`);
  assert.deepEqual({...restored.crew},{...restored.plan.crew});
  assert.deepEqual({...restored.supplier},{...restored.plan.supplier});
  assert.equal(restored.foundation,restored.plan.foundation);
  assert.equal(restored.agenda,restored.plan.agenda);
  assert.equal(restored.step,1);
});

test("Prompt fluxo retoma como fluxo",()=>{
  const env=load();startedDubai(env);
  const base=JSON.parse(savedRaw(env));
  base.state.day=3;base.state.cash=1000;base.state.flowWarned=true;
  base.state.stock.blocos=700;base.prompts=[{id:"fluxo"}];
  env.store.map.set("prumo.run",JSON.stringify(base));
  env.run(`resumeRun();`);
  assert.equal(env.run(`activePrompt?.id`),"fluxo");
});

test("NaN nunca entra no caixa",()=>{
  const env=load();startedDubai(env);
  const result=env.run(`(()=>{const cash=S.cash;
    return {mandatory:spendMandatory(NaN,"x"),optional:spendOptional(Infinity,"x"),
      afford:canAfford(NaN),cash:S.cash,before:cash};})()`);
  assert.equal(result.mandatory,false);
  assert.equal(result.optional,false);
  assert.equal(result.afford,false);
  assert.equal(result.cash,result.before);
});

test("Multa de prazo cobra R$ 1.800 por dia atrasado",()=>{
  const env=load();startedDubai(env);
  const result=env.run(`(()=>{S.board.open=false;S.day=deadline()+1;S.cash=50000;Object.values(S.chars).forEach(c=>c.active=false);
    const burn=dailyBurn();endOfDay();
    return {cash:S.cash,burn,lateDays:S.stats.lateDays};})()`);
  assert.equal(result.lateDays,1);
  assert.equal(result.cash,50000-result.burn-1800);
});

test("Conquista de equipe aceita salto de 8 para 10 profissionais",()=>{
  const env=load();startedDubai(env);
  env.run(`writeLocal(CAREER_KEY,{people:Object.fromEntries(
      ["a","b","c","d","e","f","g","h"].map(id=>[id,{count:1,cities:[]}])),badges:{}});
    S.contributors={novo1:true,novo2:true};
    Object.values(S.chars).forEach(c=>c.active=false);
    awardCareer(2,{});`);
  assert.equal(env.run(`career().badges.team`),true);
  assert.equal(env.run(`Object.keys(career().people).length`),10);
});
