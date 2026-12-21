// Execute com node --test prototype/board.test.cjs
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const code=html.split("<script>")[1].split("</script>")[0];
function setup(){
  const noop=()=>{};
  const element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false}};
  const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop};
  const context=vm.createContext({assert,document,window:{addEventListener:noop},performance,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop});
  vm.runInContext(code.split("\nbuildSprites();")[0],context);
  return body=>vm.runInContext(`
    refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=()=>{};
    S=freshState();S.cash=42000;S.started=true;S.phase="dia";S.paused=false;
    S.crew={armador:5,pedreiro:5,servente:4};S.board=newBoard();S.board.open=true;
    ${body}`,context);
}
test("Etapas sem carta ficam paradas e frentes simultâneas são independentes",()=>setup()(`
  assert.equal(frontRate("estrutura").rate,0);
  assert.equal(placeOrder(3,0),false);
  assert.equal(placeOrder(0,0),true);
  assert.equal(placeOrder(0,1),false);
  assert.equal(boardMultiplier(0,"estrutura"),1.35);
  assert.ok(frontRate("estrutura").rate>0);
  S.floors[0].struct=1;
  assert.equal(availableCells().sort().join(), "1,3");
  assert.ok(placeOrder(1,1));
  assert.ok(frontRate("alvenaria").rate>0);
  assert.equal(frontRate("estrutura").rate,0);
  assert.ok(placeOrder(3,0));
  S.floors[1].struct=1;
  assert.ok(placeOrder(6,0));
  S.floors[0].mason=1;
  assert.equal(placeOrder(2,0),false);
  assert.ok(placeOrder(2,1));
`));
test("Seis combinações e três alvos pagam uma vez, inclusive ao fechar duas linhas",()=>setup()(`
  const b=S.board;
  b.targets={0:0,4:2,8:1};
  b.cards=[0,1,2,1,2,0,2,0,1];
  for(let id=0;id<9;id++){settleCell(id);settleCell(id)}
  assert.equal(b.lines,6);
  assert.equal(b.hits,3);
  assert.equal(b.earned,3*650+6*550+3*400);
  assert.equal(S.cash,42000+b.earned);
`));
test("Frete antecipa só a carga escolhida e preserva a cobrança",()=>setup()(`
  S.deliveries=[1,2].map(id=>({id,mat:Object.keys(MATERIALS)[id-1],status:"agendada",dueDay:3,costDue:190}));
  assert.equal(placeOrder(0,2,99),false);
  assert.ok(placeOrder(0,2,2));
  assert.equal(S.deliveries[0].dueDay,3);
  assert.equal(S.deliveries[1].dueDay,S.day);
  assert.equal(S.deliveries[1].costDue,190);
  assert.equal(S.cash,42000);
`));
