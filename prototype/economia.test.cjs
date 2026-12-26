// Execute com node --test prototype/economia.test.cjs
// 4.1 Frente A: números anunciados = números cobrados (itens 1–3) e guardas
// dos itens 6/7/8/21/22/24.
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const i18n=fs.readFileSync(path.join(__dirname,"i18n.js"),"utf8");
const code=i18n+"\n"+html.split("<script>")[1].split("</script>")[0];
function setup(){
  const noop=()=>{};
  const element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false,remove:noop}};
  const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop};
  const context=vm.createContext({assert,document,window:{addEventListener:noop},performance,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop});
  vm.runInContext(code.split("\nbuildSprites();")[0],context);
  return body=>vm.runInContext(`
    refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=closeSheet=()=>{};
    S=freshState();S.cash=42000;S.started=true;S.phase="dia";S.paused=false;S.hour=9;
    S.crew={armador:5,pedreiro:5,servente:4};S.board=newBoard();S.board.open=false;
    S.foundation={type:"sapata",prog:1,done:true};
    ${body}`,context);
}

test("1: aditivo aceito liquida na entrega, líquido +R$ 3.500 em qualquer dia",()=>setup()(`
  let buttons;decisionBalloon=(id,t,b,btns)=>{buttons=btns;return true};
  const start=S.cash;
  additiveOffer();buttons[0].fn(); /* adiantamento paga a 1ª parcela: caixa intacto */
  assert.equal(S.cash,start);
  openModal=rememberResult=clearRun=()=>{};
  winGame(); /* entrega antes da 2ª parcela e do vencimento */
  assert.equal(S.additive.done,true);assert.equal(S.additive.parcela2Day,0);
  assert.equal(S.cash,start+3500);
`));

test("1: aditivo vencendo no prazo paga o líquido e não liquida duas vezes",()=>setup()(`
  let buttons;decisionBalloon=(id,t,b,btns)=>{buttons=btns;return true};
  const start=S.cash;
  additiveOffer();buttons[0].fn();
  assert.equal(S.cash,start);
  assert.equal(settleAdditive(),3500);
  assert.equal(S.cash,start+3500);
  assert.equal(settleAdditive(),0); /* não liquida duas vezes */
`));

test("2: vistoria anuncia e cobra o desconto inteiro, sem teto no pagamento final",()=>setup()(`
  S.neglect={safety:10,change:10,rush:10};
  const rw=reworkEstimate();assert.equal(rw,900*FLOORS); /* teto de retrabalho */
  let body,buttons;decisionBalloon=(id,t,b,btns)=>{body=b;buttons=btns;return true};
  finalDecision();
  const discount=Math.round(rw*1.3);
  assert.ok(body.includes(fmt(discount)),body);
  assert.ok(buttons[1].label.includes(fmt(discount)),buttons[1].label);
  buttons[1].fn(); /* entregar com desconto */
  assert.equal(S.final.discount,discount);
  S.cash=10000;let wins=0;winGame=()=>wins++;
  completeFinal();
  assert.equal(wins,1);
  assert.equal(S.cash,10000+FINAL_PAY_PER_FLOOR*FLOORS-discount); /* cobrado além do pagamento final */
`));

test("3: hora extra anuncia o retrabalho exato no balão e no botão",()=>setup()(`
  let body,buttons;decisionBalloon=(id,t,b,btns)=>{body=b;buttons=btns;return true};
  const delta=overtimeReworkDelta(false);
  assert.equal(delta,500); /* +300 segurança +200 pressa (proposta 4.1) */
  overtimeDecision();
  assert.ok(body.includes("retrabalho estimado +"+fmt(delta)),body);
  assert.ok(buttons[0].label.includes("retrab. +"+fmt(delta)),buttons[0].label);
  assert.ok(buttons[1].label.includes("retrab. +"+fmt(overtimeReworkDelta(true))),buttons[1].label);
  const before=reworkEstimate();
  authorizeOvertime();
  assert.equal(reworkEstimate()-before,delta);
`));

test("3: com revisão, o delta anunciado cai para o da pressa",()=>setup()(`
  safetyBriefing();
  assert.equal(overtimeReworkDelta(false),200);
  const before=reworkEstimate();
  authorizeOvertime();
  assert.equal(reworkEstimate()-before,200);
`));

test("6: fornecedor barato só estreia no dia 2 do plano; expresso no dia 1",()=>setup()(`
  S.started=false;S.phase="planejamento";
  S.supplier={concreto:"sul",ferro:"central",blocos:"vale"};
  P.agenda={concreto:{1:1},ferro:{1:1},blocos:{1:1}};P.order={};
  rebuildPlanContracts();
  assert.equal(S.deliveries.find(d=>d.mat==="concreto").dueDay,2);
  assert.equal(S.deliveries.find(d=>d.mat==="ferro").dueDay,1);
  S.supplier.concreto="express";rebuildPlanContracts();
  assert.equal(S.deliveries.find(d=>d.mat==="concreto").dueDay,1);
`));

test("7: medição da fundação é fixa — radier sobra, estaca paga a diferença",()=>setup()(`
  for(const type of ["radier","sapata","estaca"]){
    S.foundation={type,prog:0,done:false};S.floors[0].struct=0;S.cash=10000;
    completeFoundation();
    assert.equal(S.cash,10000+foundationPay(),type);
  }
  assert.ok(foundationPay()>FOUNDATIONS.radier.base+FOUNDATIONS.radier.per*FLOORS);
  assert.ok(foundationPay()<FOUNDATIONS.estaca.base+FOUNDATIONS.estaca.per*FLOORS);
`));

test("8: revisão ordenada só depois da 1ª fiscalização e custa o triplo",()=>setup()(`
  configureProject(5);S=freshState();S.cash=42000;S.started=true;S.phase="dia";S.hour=9;S.shiftSeed=0;S.day=8;
  S.crew={armador:5,pedreiro:5,servente:4};S.board=newBoard();S.board.open=false;
  orders().review=true;S.calendar.audit=S.day;S.calendar.auditSeen=false;
  const cash=S.cash;runOrders();
  assert.notEqual(S.safetyDay,S.day);assert.equal(S.cash,cash); /* não é clarividente */
  S.calendar.auditSeen=true;S.orderDay=null;runOrders();
  assert.equal(S.safetyDay,S.day);assert.equal(S.cash,cash-180);
`));

test("21: promoção quantifica sobra/taxa e aceita cancelando cargas equivalentes",()=>setup()(`
  S.stock.blocos=600;
  S.deliveries=[1,2].map(id=>({id,contractId:0,mat:"blocos",supplier:"vale",dueDay:5+id,qty:150,costDue:600,boletoDue:400,status:"agendada"}));
  let body,buttons;decisionBalloon=(id,t,b,btns)=>{body=b;buttons=btns;return true};
  offerPromo();
  assert.ok(body.includes("sobra projetada"),body);
  assert.ok(body.includes("taxa de remarcação esperada"),body);
  assert.ok(buttons[0].label.includes("cancelar 2"),buttons[0].label);
  buttons[0].fn();
  assert.ok(S.deliveries.every(d=>d.status==="cancelada"));
`));

test("22: automática escolhe bomba no gargalo de estrutura e grua só com blocos",()=>setup()(`
  assert.equal(autoMachine(),"pump"); /* estrutura pendente */
  S.floors.forEach(f=>f.struct=1);S.floors[0].mason=1;
  S.stock.blocos=MATERIALS.blocos.perFloor;
  assert.equal(autoMachine(),"crane");
  S.stock.blocos=10;
  assert.equal(autoMachine(),null); /* sem gargalo, automática não aluga */
  assert.equal(rentReason("crane"),"Sem blocos no depósito");
`));

test("24: interna sem caixa gera decisão visível",()=>setup()(`
  S.floors[0].struct=1;S.floors[0].mason=1;S.floors[0].inst=1;S.cash=350; /* acabamento custa 350: caixa não cobre */
  S.warnedCash=true;S.flowWarned=true;
  const ids=[];decisionBalloon=id=>{ids.push(id);return true};
  checkDecisions();
  assert.deepEqual(ids,["interna-caixa"]);
`));

test("24: dispensar sem caixa pra rescisão reduz a diária e vira boleto explícito",()=>setup()(`
  S.cash=50;const burn=dailyBurn();
  hireCrew("armador",-1);
  assert.equal(S.crew.armador,4);
  assert.equal(dailyBurn(),burn-CREW.armador.daily);
  assert.equal(S.cash,50);
  assert.equal(S.boletos.length,1);
  assert.equal(S.boletos[0].amount,170);assert.equal(S.boletos[0].dueDay,S.day+1);
  assert.ok(commitments()>=170); /* dívida visível, não escondida */
`));

test("26: trecho longo sem interrupção ganha decisão de prioridade; trecho curto não",()=>setup()(`
  S.day=5;S.hour=10;S.lastActionClock=3; /* 1,27 dia sem interrupção */
  S.warnedCash=true;S.flowWarned=true;
  const ids=[];decisionBalloon=id=>{ids.push(id);return true};
  checkDecisions();
  assert.deepEqual(ids,["focus"]);
  S.focusAsked=undefined;S.lastActionClock=(S.day-1)+(S.hour-7)/11; /* acabou de interromper */
  checkDecisions();
  assert.deepEqual(ids,["focus"]);
`));
