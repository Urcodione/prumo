// Auditoria de cobertura i18n do Prumo.
// Uso: node tools/audit-i18n.mjs [--strict] [raiz-do-repo]
//  - lista chaves PT e quantas faltam em ES/EN (--strict falha se faltar);
//  - falha se chave usada no código (tr()/data-i18n/*Key) não existir no PT;
//  - falha se tradução presente tiver placeholders diferentes do PT;
//  - aponta strings PT hardcoded prováveis fora do dicionário (heurística
//    abaixo, com allowlist documentada) e falha se achar alguma.
// Sem dependências: o dicionário é lido executando prototype/i18n.js num vm.
import {readFileSync} from "node:fs";
import {join} from "node:path";
import vm from "node:vm";

const strict=process.argv.includes("--strict");
const root=process.argv.find(a=>!a.startsWith("-")&&a!==process.argv[0]&&a!==process.argv[1])||".";
const read=p=>readFileSync(join(root,p),"utf8");

const sandbox={console};
vm.createContext(sandbox);
vm.runInContext(read("prototype/i18n.js"),sandbox);
const DICT=sandbox.PRUMO_DICT;
if(!DICT||!DICT.pt){console.log("FALHA dicionário não carregou de prototype/i18n.js");process.exit(1);}
const ptKeys=Object.keys(DICT.pt);
let fail=0;
const check=(ok,msg)=>{console.log((ok?"OK  ":"FALHA ")+msg);if(!ok)fail++;};

console.log(`Chaves PT: ${ptKeys.length}`);
for(const lang of ["es","en"]){
  const missing=ptKeys.filter(k=>!(k in (DICT[lang]||{})));
  const extra=Object.keys(DICT[lang]||{}).filter(k=>!(k in DICT.pt));
  console.log(`${lang.toUpperCase()}: ${ptKeys.length-missing.length}/${ptKeys.length} traduzidas`+
    (missing.length?` — faltam ${missing.length} (ex.: ${missing.slice(0,5).join(", ")})`:"")+
    (extra.length?` — ${extra.length} chave(s) fora do PT: ${extra.slice(0,5).join(", ")}`:""));
  if(strict)check(missing.length===0&&extra.length===0,`cobertura ${lang} completa (--strict)`);
  // placeholders precisam bater com o PT nas traduções presentes
  const ph=s=>[...String(s).matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(",");
  const bad=ptKeys.filter(k=>k in (DICT[lang]||{})&&ph(DICT[lang][k])!==ph(DICT.pt[k]));
  check(bad.length===0,`placeholders ${lang} = PT`+(bad.length?`: ${bad.slice(0,8).join(", ")}`:""));
}

const files=["prototype/index.html","prototype/scene3d.js","prototype/sceneArt.js"];
const sources=Object.fromEntries(files.map(f=>[f,read(f)]));

// chaves usadas: tr("..."), data-i18n*="...", campo *Key:"..." e literais
// iguais a uma chave do dicionário (arrays de chaves: WEEKDAYS, distinções…)
const used=new Set(),usedStrict=new Set();
for(const src of [...Object.values(sources),read("prototype/i18n.js")]){
  for(const m of src.matchAll(/\btr\(\s*"([^"]+)"/g)){used.add(m[1]);usedStrict.add(m[1]);}
  for(const m of src.matchAll(/data-i18n(?:-aria|-title|-alt|-content|-html)?="([^"]+)"/g)){used.add(m[1]);usedStrict.add(m[1]);}
  for(const m of src.matchAll(/\w+Key:"([^"]+)"/g)){used.add(m[1]);usedStrict.add(m[1]);}
  for(const m of src.matchAll(/"([a-z][\w]*(?:\.[\w]+)+)"/g))if(m[1] in DICT.pt)used.add(m[1]);
}
const missingUsed=[...usedStrict].filter(k=>!(k in DICT.pt));
check(missingUsed.length===0,"toda chave usada existe no PT"+(missingUsed.length?`: ${missingUsed.join(", ")}`:""));
const unused=ptKeys.filter(k=>!used.has(k));
console.log(`Chaves PT sem uso detectado: ${unused.length}`+(unused.length?` (${unused.slice(0,10).join(", ")}${unused.length>10?", …":""})`:""));

// ---------- strings PT hardcoded prováveis ----------
// Allowlist documentada:
//  - nomes próprios (cidades, personagens, fornecedores, prédios, Prumo);
//  - ids/enums do motor e de assets (status, fase, aba, animação, caminho);
//  - texto inicial do HTML que o JS substitui na carga com tr() (ícone+texto);
//  - nomes dos idiomas no seletor (cada um no próprio idioma);
//  - console.*/Error (não aparece pro jogador).
const PROPER=new Set(["Prumo","PRUMO","OBRA PRUMO","Passo Fundo","Lisboa","Nova York","Manaus","Sapporo","Dubai",
  "Jorge","Lara","Caio","Luiz","Kenji","Célia","Pedro","Rita","Davi","Residencial Araucária","Varandas do Tejo",
  "Hudson Lofts","Jardins do Rio","Casa das Neves","Torre Miragem","Concreta Sul","Mix Forte","Betão Express",
  "Aço Popular","Ferragens Central","Aço Pronto","Cerâmica Boa Praça","Blocos do Vale","Munck Express",
  "Português","Español","English","Sandbox"]);
const INITIAL_HTML=new Set([ // substituídos por JS com tr() na carga/re-render
  "Cartas","Semanal","Construtora","Campanha","Comece em Passo Fundo","Regras e tabuleiro","Planejar obra",
  "Pessoal","Turno","Ordens","Pedir","Contratos","Equipe","Montar equipe","Voltar","Continuar",
  "Remanejar equipe","Revisar turno","Hora extra","Amanhã","🌙 Fim de expediente — a obra dorme"]);
const STOP=/\b(de|da|do|das|dos|para|com|sem|por|pelo|pela|ao|aos|na|no|nas|nos|em|um|uma|que|se|ou|pra|pro|até|mais|menos|já|não|só|quando|como|onde|isso|esse|essa|este|esta|foi|vai|vem|dia|dias|obra|equipe|caixa|entrega|entregas|andar|andares|material|materiais|contrato|contratos|prazo|turno|semana|cidade|saldo|estoque|cliente|chuva|hora|extra|risco|parado|cheio|hoje|amanhã|fundação|alvenaria|estrutura|inspeção|vistoria|medição|servente|pedreiro|armador|caminhão|caminhões|concreto|blocos|ferro|fornecedor|agenda|personagens)\b/i;
function looksPT(text){
  const vis=text.replace(/<[^>]*>/g," ").replace(/<[^>]*$/," ").replace(/^[^<]*>/," ").replace(/\s+/g," ").trim();
  if(!/[A-Za-zÀ-ÖØ-öø-ÿ]/.test(vis))return false;
  if(PROPER.has(vis)||INITIAL_HTML.has(vis))return false;
  if(/^[a-z][\w-]*(\.[\w-]+)+$/.test(vis))return false;              // chave pontilhada
  if(/^[\wÀ-ÿ-]+(\/[\wÀ-ÿ-]+)+\/?$/.test(vis))return false;         // caminho de asset
  if(/^[#.[]/.test(vis))return false;                                // seletor
  if(/data-[\w-]+/.test(text)&&!/[áéíóúâêôãõçà]/i.test(vis))return false; // fragmento de atributo
  if(vis.includes("/")&&/^[\wÀ-ÿ /-]+$/.test(vis))return false;     // fragmento de caminho
  if(/\{[^}]*:[^}]*;/.test(text))return false;                       // CSS
  if(/#include|uniform\s|vec[234]\(|diffuseColor/.test(text))return false; // GLSL
  if(/translate[XY]?\(|scale\(|rotate\(|hsl\(|rgba?\(|gradient/.test(text))return false;
  if(!/\s/.test(vis))return /[áéíóúâêôãõçà]/i.test(vis)&&!/^[a-zà-ÿ-]+$/.test(vis); // palavra única: só capitalizada c/ acento
  return /[áéíóúâêôãõçà]/i.test(vis)||STOP.test(vis);
}
// tokenizador simples de strings JS (aspas simples/duplas/template), pulando
// comentários; regex literal pode gerar falso positivo — allowlist cobre.
function jsStrings(src){
  const out=[];let i=0,line=1;
  const adv=n=>{for(let k=0;k<n;k++)if(src[i+k]==="\n")line++;i+=n;};
  while(i<src.length){
    const c=src[i],next=src[i+1];
    if(c==="\n"){line++;i++;continue;}
    if(c==="/"&&next==="/"){while(i<src.length&&src[i]!=="\n")i++;continue;}
    if(c==="/"&&next==="*"){const end=src.indexOf("*/",i+2);adv((end<0?src.length:end+2)-i);continue;}
    if(c==='"'||c==="'"||c==="`"){
      const startLine=line;let j=i+1,val="";
      while(j<src.length&&src[j]!==c){
        if(src[j]==="\\"){val+=src[j+1]||"";j+=2;continue;}
        if(c==="`"&&src[j]==="$"&&src[j+1]==="{"){ // pula interpolação
          let depth=1;j+=2;
          while(j<src.length&&depth){if(src[j]==="{")depth++;else if(src[j]==="}")depth--;j++;}
          val+=" ";continue;
        }
        if(src[j]==="\n"&&c!=="`")break;
        val+=src[j];j++;
      }
      out.push({value:val,line:startLine,before:src.slice(Math.max(0,i-40),i)});
      adv(Math.min(j+1,src.length)-i);continue;
    }
    i++;
  }
  return out;
}
const hardcoded=[];
for(const [file,src] of Object.entries(sources)){
  let code=src,lineOffset=0;
  if(file.endsWith("index.html")){
    const a=src.indexOf("<script>")+8;
    code=src.slice(a,src.indexOf("</script>",a));
    lineOffset=src.slice(0,a).split("\n").length-1;
    // HTML estático: texto e atributos visíveis fora de data-i18n*
    const body=src.slice(src.indexOf("<body>"),a);
    const bodyLine=src.slice(0,src.indexOf("<body>")).split("\n").length;
    body.split("\n").forEach((ln,idx)=>{
      if(/data-i18n/.test(ln))return;
      for(const m of ln.matchAll(/(?:aria-label|title|alt|placeholder)="([^"]+)"/g))
        if(looksPT(m[1]))hardcoded.push(`${file}:${bodyLine+idx} atributo ${JSON.stringify(m[1].slice(0,70))}`);
      const text=ln.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
      if(text&&looksPT(text))hardcoded.push(`${file}:${bodyLine+idx} texto ${JSON.stringify(text.slice(0,70))}`);
    });
    // <title>/<meta description> têm data-i18n; nada a checar no head
  }
  for(const s of jsStrings(code)){
    if(/\btr\(\s*$/.test(s.before))continue;                 // chave do dicionário
    if(/console\.\w+\(\s*$/.test(s.before))continue;         // console não é UI
    if(/new Error\(\s*$/.test(s.before))continue;
    if(looksPT(s.value))hardcoded.push(`${file}:${s.line+lineOffset} ${JSON.stringify(s.value.slice(0,70))}`);
  }
}
check(hardcoded.length===0,`sem string PT hardcoded provável fora do dicionário (${hardcoded.length})`);
for(const h of hardcoded.slice(0,40))console.log("  "+h);
if(hardcoded.length>40)console.log(`  … e mais ${hardcoded.length-40}`);

console.log(fail?`\n${fail} falha(s)`:"\nTudo certo"+(strict?"":" (ES/EN vazios não falham sem --strict)"));
process.exit(fail?1:0);
