// Auditoria estática de UI (frente C da 4.1): piso de toque, fontes, blur,
// chuva como gota e contraste. Uso: node tools/audit-ui.mjs [raiz-do-repo]
// Não substitui o aparelho: toque/FPS/beleza são veredito no celular.
import {readFileSync} from "node:fs";
import {join} from "node:path";
const root=process.argv[2]||".";
const read=p=>readFileSync(join(root,p),"utf8");
const html=read("prototype/index.html"),s3=read("prototype/scene3d.js"),art=read("prototype/sceneArt.js");
const css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join("\n")
  + (art.match(/style\.textContent=`([\s\S]*?)`/)?.[1]||"");
let fail=0;const check=(ok,msg)=>{console.log((ok?"OK  ":"FALHA ")+msg);if(!ok)fail++;};
// última declaração de min-height/height por seletor exato (cascata simplificada)
const rules=[];
(function parse(s){
  let i=0;
  while(i<s.length){
    const j=s.indexOf("{",i);if(j<0)break;
    const pre=s.slice(i,j).replace(/\/\*[\s\S]*?\*\//g,"").trim();
    let depth=1,k=j+1;
    while(k<s.length&&depth){if(s[k]==="{")depth++;else if(s[k]==="}")depth--;k++;}
    const body=s.slice(j+1,k-1);
    if(pre.startsWith("@media")||pre.startsWith("@supports"))parse(body);
    else if(pre&&!pre.startsWith("@"))rules.push([pre,body]);
    i=k;
  }
})(css);
function lastDecl(selector,prop){
  let val=null;
  for(const [sel,body] of rules){
    // separa a lista respeitando parênteses de :is()/:not()
    const parts=[];let depth=0,cur="";
    for(const ch of sel){if(ch==="(")depth++;if(ch===")")depth--;
      if(ch===","&&!depth){parts.push(cur);cur="";}else cur+=ch;}
    parts.push(cur);
    if(!parts.map(s=>s.trim().replace(/\s+/g," ")).includes(selector))continue;
    for(const d of body.split(";")){
      const [p,v]=d.split(":").map(x=>x?.trim());
      if(p===prop&&v)val=v;
    }
  }
  return val;
}
const px=v=>{const m=/^([\d.]+)px$/.exec(v||"");return m?Number(m[1]):null;};
const targets=[
  ["#stage .quickBar button:not([hidden])","Cartas/Ordens/parados"],
  ["#stage #objectiveBox","objetivo"],["#stage #siteStatus","status"],
  [".sheet-close","fechar menu"],[".btn.small","btn.small"],[".seg button","seg"],
  [".companyNav button","companyNav"],[".plan-step","plan-step"],
  ["#planBg .btn","plan-foot/plan btn"],["#standing summary","standing summary"],
  ["#boardPanel .boardHelp","boardHelp"],["#freightPick","freightPick"],
  ["#atlas #sea.fit #earth .cityPin","cityPin fit"],
  ["#btnSpeed","velocidade"],[".candidatePicker","candidatePicker"],
];
for(const [sel,name] of targets){
  const h=px(lastDecl(sel,"min-height"))??px(lastDecl(sel,"height"));
  check(h!==null&&h>=44,`toque ${name} (${sel}) = ${h}px >= 44`);
}
// stock-tag: visual + hit-area do ::before
const stH=px(lastDecl(".stock-tag","min-height"))||0;
const inset=lastDecl(".stock-tag::before","inset")||"";
const inNums=[...inset.matchAll(/-([\d.]+)px/g)].map(m=>Number(m[1]));
const hit=stH+(inNums[0]||0)+(inNums.length>2?inNums[2]:inNums[0]||0);
check(hit>=44,`toque stock-tag hit-area = ${hit}px >= 44 (visual ${stH}px, inset ${inset})`);
check((px(lastDecl(".stock-tag","font-size"))||0)>=12.5,"fonte stock-tag >= 12,5px");
check(/clamp\(11\.5px/.test(lastDecl("#stage #weather","font-size")||""),"fonte #weather >= 11,5px");
// nenhuma fonte < 11px (clamp com piso <11 conta; font-size:0 de esconder também)
const small=[];
for(const m of css.matchAll(/font-size:\s*(?:clamp\()?([\d.]+)px/g))if(Number(m[1])<11)small.push(m[0]);
for(const m of css.matchAll(/font:\s*\d+\s+([\d.]+)px/g))if(Number(m[1])<11)small.push(m[0]);
check(small.length===0,"nenhuma fonte <11px"+(small.length?": "+small.join(", "):""));
check(!/backdrop-filter/.test(html),"nenhum backdrop-filter sobre o canvas");
check(!/LineSegments/.test(s3+art+html),"nenhum LineSegments (chuva é gota)");
check(/new THREE\.Points\(g/.test(s3),"chuva 3D em Points com sprite de gota");
check(!/Barlow/.test(html+s3+art),"sem nome de fonte não carregada (Barlow)");
check(!/JSON\.stringify\(\[now/.test(s3+art),"pausado sem JSON.stringify do estado por quadro");
check(/pieceColor\(color\)/.test(s3),"piece() sem Color novo por peça");
check(/objectiveBox/.test(html)&&/HUD_B=bottom-sr\.top/.test(html),"measureChrome mede HUD real");
// contraste WCAG
const lum=h=>{const c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)
  .map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const cr=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
for(const [name,bg] of [["laranja topo","#ff9a4d"],["laranja base","#f26b1d"],
    ["verde topo","#3ecf7e"],["verde base","#22a85e"]]){
  const r=cr("#382303",bg);
  check(r>=4.5,`contraste texto escuro/${name} ${bg} = ${r.toFixed(2)}:1 >= 4,5`);
}
// polegar: quickBar no dock, topo a <=220px da base em 390x844
// (8 padding + 54 controles + 7 gap + 44 personagens + 7 gap + 44 quickBar = 164)
check(/<div class="dock" id="siteDock">\s*<div class="quickBar">/.test(html),
  "quickBar no dock (topo a ~164px da base em 390x844, <= 220)");
console.log(fail?`\n${fail} falha(s)`:"\nTudo certo");
process.exit(fail?1:0);
