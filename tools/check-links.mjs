// Checagem de links internos dos markdowns (arquivo + âncora).
// Uso: node tools/check-links.mjs [raiz] — sai 1 se houver link quebrado.
import {readFileSync,existsSync,readdirSync,statSync} from "node:fs";
import {join,dirname,resolve,relative} from "node:path";
const root=resolve(process.argv[2]||".");
const slug=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
  .replace(/[^a-z0-9\s-]/g,"").trim().replace(/\s+/g,"-");
function anchors(file){
  const out=new Set();
  for(const line of readFileSync(file,"utf8").split("\n")){
    const m=/^#{1,6}\s+(.*)$/.exec(line);if(m)out.add(slug(m[1]));
  }
  return out;
}
function walk(dir){
  return readdirSync(dir).flatMap(n=>{
    if(n.startsWith(".")||n==="node_modules")return [];
    const p=join(dir,n);
    return statSync(p).isDirectory()?walk(p):(n.endsWith(".md")?[p]:[]);
  });
}
let bad=0,total=0;
for(const file of walk(root)){
  const text=readFileSync(file,"utf8");
  for(const m of text.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)){
    const url=m[1];
    if(/^(https?:|mailto:|#)/.test(url)&&!url.startsWith("#"))continue;
    total++;
    const [pathPart,anchor]=url.split("#");
    const target=pathPart?resolve(dirname(file),decodeURIComponent(pathPart)):file;
    if(pathPart&&!existsSync(target)){
      console.log(`QUEBRADO ${relative(root,file)} -> ${url} (arquivo não existe)`);bad++;continue;
    }
    if(anchor&&target.endsWith(".md")&&!anchors(target).has(anchor)){
      console.log(`QUEBRADO ${relative(root,file)} -> ${url} (âncora não existe)`);bad++;
    }
  }
}
console.log(`${total} links internos, ${bad} quebrado(s)`);
process.exit(bad?1:0);
