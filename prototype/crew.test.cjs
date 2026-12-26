// Execute com node --test prototype/crew.test.cjs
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
  const element={style:{},getContext:noop,addEventListener:noop,classList:{contains:()=>false}};
  const document={getElementById:()=>element,querySelectorAll:()=>[],addEventListener:noop};
  let seed=123456789;const seededMath=Object.create(Math);
  seededMath.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const context=vm.createContext({assert,document,window:{addEventListener:noop},performance,requestAnimationFrame:noop,setTimeout:noop,clearTimeout:noop,Math:seededMath});
  vm.runInContext(code.split("\nbuildSprites();")[0],context);
  return body=>vm.runInContext(`
    refreshAll=refreshHUD=renderPlan=log=toast=syncPauseBtn=updateOvertimeBtn=drawScene=()=>{};
    S=freshState(123456789);S.cash=42000;S.started=true;S.phase="dia";S.paused=false;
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

test("Pedreiros a caminho não pausam a obra e chegam em dois horários",()=>setup()(`
  S.crew.pedreiro=0;
  const prompts=[];
  decisionBalloon=id=>prompts.push(id);
  S.hour=13.9;
  hireCrew("pedreiro",2);
  S.hour=14;
  hireCrew("pedreiro",1);
  checkDecisions();
  assert.equal(prompts.length,0);
  assert.match(currentAlert().html,/2 pedreiros chegam hoje às 15h/);
  assert.equal(frontRate("alvenaria").rate,0);
  S.hour=14.999;tick(lastTs+50);
  assert.equal(S.crew.pedreiro,2);
  assert.ok(S.floors[0].mason>0);
  assert.equal(pendingCount("pedreiro"),1);
  startNextDay();
  assert.equal(S.crew.pedreiro,3);
  assert.equal(pendingCount("pedreiro"),0);
`));
test("Reforço para amanhã evita avisos repetidos, mas cancelar o último reabre a decisão",()=>setup()(`
  S.hour=15;
  S.crew.pedreiro=0;
  const prompts=[];
  decisionBalloon=id=>prompts.push(id);
  checkDecisions();
  assert.equal(prompts.length,1);
  hireCrew("pedreiro",2);
  cancelReinforcement("pedreiro");
  checkDecisions();
  assert.match(currentAlert().html,/1 pedreiro chega amanhã às 7h/);
  assert.equal(prompts.length,1);
  cancelReinforcement("pedreiro");
  checkDecisions();
  assert.equal(prompts.length,2);
  startNextDay();checkDecisions();
  assert.equal(prompts.length,2);
`));
test("Reforço de uma função não encobre outra frente ou falta de serventes",()=>setup()(`
  S.crew.armador=S.crew.pedreiro=0;
  hireCrew("armador",1);
  const prompts=[];
  decisionBalloon=(id,title)=>prompts.push(title);
  checkDecisions();
  assert.match(prompts[0],/pedreiros/);
  S.crew.pedreiro=2;
  S.crew.servente=0;
  checkDecisions();
  assert.match(prompts[1],/serventes/);
  hireCrew("servente",1);
  assert.match(currentAlert().html,/chega hoje às 15h/);
  checkDecisions();
  assert.equal(prompts.length,2);
`));
