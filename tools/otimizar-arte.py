"""Gera prototype/arte/ (WebP otimizado p/ celular) a partir de assets/arte/ (originais)."""
import os,glob,shutil,sys
from PIL import Image
import pathlib
ROOT=pathlib.Path(__file__).resolve().parent.parent
SRC=str(ROOT/'assets/arte'); DST=str(ROOT/'prototype/arte')
shutil.rmtree(DST,ignore_errors=True); os.makedirs(DST)
def out(rel,ext='.webp'):
    p=os.path.join(DST,os.path.splitext(rel)[0]+ext);os.makedirs(os.path.dirname(p),exist_ok=True);return p
def conv(rel,scale,q=88,lossless=False):
    im=Image.open(os.path.join(SRC,rel));im.load()
    if im.mode not in('RGBA','RGB'):im=im.convert('RGBA')
    if scale!=1:im=im.resize((max(1,round(im.width*scale)),max(1,round(im.height*scale))),Image.LANCZOS)
    im.save(out(rel),'WEBP',quality=q,method=6,lossless=lossless,exact=False)
rules=[('caminhoes/*.png',.5,90),('predio/*.png',.5,90),('guindaste/*.png',.5,90),('deposito/*.png',.5,90),
       ('objetos/*.png',.5,90),('equipe/*.png',.5,92),('cenario/baia-descarga.png',.5,90),
       ('interface/retrato-*.png',.5,88)]
for pat,sc,q in rules:
    for f in sorted(glob.glob(os.path.join(SRC,pat))):conv(os.path.relpath(f,SRC),sc,q)
for rel in ['cenario/cenario-dia.webp','cenario/cenario-noite.webp']:conv(rel,1440/2160,82)
conv('interface/abertura.webp',1,80)
for f in glob.glob(os.path.join(SRC,'interface/*.svg')):shutil.copy(f,os.path.join(DST,'interface',os.path.basename(f)))
tot=sum(os.path.getsize(f) for f in glob.glob(DST+'/**/*',recursive=True) if os.path.isfile(f))
print(len(glob.glob(DST+'/**/*.*',recursive=True)),'arquivos',round(tot/1024),'KB')
