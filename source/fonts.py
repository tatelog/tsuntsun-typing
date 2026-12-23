import re,glob,io,base64
from fontTools.ttLib import TTFont
from fontTools import subset, merge
txt=''.join(open(f,encoding='utf8').read() for f in ['src/main.js','src/words.js','src/kanji.js','src/keyboard.js','src/index.html','src/species.js'])
chars=set(c for c in txt if ord(c)>0x7f)|set(chr(i) for i in range(32,127))|set(chr(i) for i in range(0x3041,0x3097))|set(chr(i) for i in range(0x30a1,0x30fd))|set('、。！？「」・ー（）')
def build(pkg,name,w,out,cs):
    files=sorted(glob.glob(f'node_modules/@fontsource/{pkg}/files/{name}-*-{w}-normal.woff2'));need=set(map(ord,cs));parts=[]
    for f in files:
        t=TTFont(f);have=set(t.getBestCmap())&need
        if not have: continue
        need-=have;o=subset.Options();o.layout_features=[];o.hinting=False;o.notdef_outline=True;o.glyph_names=False;s=subset.Subsetter(o);s.populate(unicodes=have);s.subset(t)
        for tb in('GSUB','GPOS','GDEF','vhea','vmtx','VORG','BASE','STAT','DSIG'):
            if tb in t: del t[tb]
        p=f'fonts/p{len(parts)}.ttf';t.flavor=None;t.save(p);parts.append(p)
    print(out,len(parts),'missing',''.join(map(chr,need)))
    m=merge.Merger().merge(parts) if len(parts)>1 else TTFont(parts[0]);m.flavor='woff2';m.save(f'fonts/{out}.woff2')
build('zen-maru-gothic','zen-maru-gothic',900,'zmg9',chars);build('zen-maru-gothic','zen-maru-gothic',700,'zmg7',chars)
build('dela-gothic-one','dela-gothic-one',400,'dgo',set('つんつんタイピング0123456789つぶびょうガブッドスッつんっおしまい！+なかまがきた 粒秒'))
