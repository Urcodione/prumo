// Execute com node --test prototype/crew.test.cjs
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
    S.crew={armador:5,pedreiro:5,servente:4};S.floors[0].struct=1;
    ${body}`,context);
}
test("Cada profissional aumenta a produção e a falta de material interrompe a frente",()=>setup()(`
  for(const k of Object.keys(CREW)){
    const stage=k==="armador"?"estrutura":"alvenaria";
    const old=S.crew[k];
    let previous=-1;
    for(let n=0;n<=CREW_LIMIT;n++){
      S.crew[k]=n;
      const rate=frontRate(stage).rate;
      assert.ok(rate>previous,k+" "+n);
      if(!n)assert.equal(rate,0);
      previous=rate;
    }
    S.crew[k]=old;
  }
  S.crew.pedreiro=12;
  assert.ok(Math.abs(frontRate("alvenaria").rate/frontRate("estrutura").rate-2.4)<1e-8);
  tick(lastTs+50);
  assert.ok(Math.abs(S.floors[0].mason/S.floors[1].struct-2.4)<1e-8);
  S.stock.blocos=0;
  assert.equal(frontRate("alvenaria").rate,0);
  assert.ok(frontRate("estrutura").rate>0);
`));
test("Limite inclui pedidos, cancelamento e dispensa têm custos distintos",()=>setup()(`
  for(const k of Object.keys(CREW)){
    const cash=S.cash,room=crewRoom(k),n=S.crew[k];
    for(let i=0;i<101;i++)hireCrew(k,1);
    assert.equal(S.crew[k]+pendingCount(k),CREW_LIMIT);
    assert.equal(S.cash,cash-120*room);
    cancelReinforcement(k);
    assert.equal(crewRoom(k),1);
    assert.equal(S.cash,cash-120*room);
    hireCrew(k,-1);
    assert.equal(S.crew[k],n-1);
    assert.equal(S.cash,cash-120*room-CREW[k].daily/2);
  }
  S.hour=14.999;tick(lastTs+50);
  for(const k of Object.keys(CREW)){
    assert.equal(S.crew[k],CREW_LIMIT-2);
    assert.equal(pendingCount(k),0);
  }
  hireCrew("pedreiro",1);
  assert.equal(S.pendingCrew[0].day,2);
  startNextDay();
  assert.equal(S.crew.pedreiro,CREW_LIMIT-1);
`));
