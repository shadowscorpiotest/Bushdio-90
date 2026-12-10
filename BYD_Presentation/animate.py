"""Adds slide transitions and auto-playing entrance animations to shapes named aNN_effect_*."""
import re, sys, zipfile, shutil

src, dst = sys.argv[1], sys.argv[2]
TRANS = ['<p:fade/>', '<p:push dir="r"/>', '<p:wipe dir="l"/>', '<p:fade/>', '<p:cover dir="r"/>', '<p:split orient="vert" dir="out"/>']
WIPE = {"wipeL": ("wipe(left)", 2), "wipeR": ("wipe(right)", 8), "wipeU": ("wipe(up)", 4), "wipeD": ("wipe(down)", 1)}
DUR, STEP = 500, 380


class Ids:
    def __init__(self): self.n = 3
    def __call__(self): self.n += 1; return self.n


def effect(nid, spid, fx, delay, first):
    node = "afterEffect" if first else "withEffect"
    vis = (f'<p:set><p:cBhvr><p:cTn id="{nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>'
           f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr>'
           f'<p:to><p:strVal val="visible"/></p:to></p:set>')
    if fx in WIPE:
        filt, sub = WIPE[fx]; preset = 22
        body = (f'<p:animEffect transition="in" filter="{filt}"><p:cBhvr><p:cTn id="{nid()}" dur="{DUR}"/>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>')
    elif fx == "zoom":
        preset, sub = 53, 16
        def anim(attr, frm):
            return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{nid()}" dur="{DUR}" fill="hold"/>'
                    f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl><p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr>'
                    f'<p:tavLst><p:tav tm="0"><p:val><p:strVal val="{frm}"/></p:val></p:tav>'
                    f'<p:tav tm="100000"><p:val><p:strVal val="#{attr}"/></p:val></p:tav></p:tavLst></p:anim>')
        body = (anim("ppt_w", "#ppt_w*0.6") + anim("ppt_h", "#ppt_h*0.6") +
                f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{nid()}" dur="{DUR}"/>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>')
    else:
        preset, sub = 10, 0
        body = (f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{nid()}" dur="{DUR}"/>'
                f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl></p:cBhvr></p:animEffect>')
    cid = nid()
    return (f'<p:par><p:cTn id="{cid}" presetID="{preset}" presetClass="entr" presetSubtype="{sub}" fill="hold" nodeType="{node}">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{vis}{body}</p:childTnLst></p:cTn></p:par>')


def timing(shapes):
    if not shapes: return ""
    nid = Ids()
    orders = sorted({o for o, _, _ in shapes})
    delay_of = {o: i * STEP for i, o in enumerate(orders)}
    parts = []
    for i, (o, fx, spid) in enumerate(sorted(shapes, key=lambda s: (s[0], int(s[2])))):
        parts.append(effect(nid, spid, fx, delay_of[o], i == 0))
    return ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
            '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
            '<p:par><p:cTn id="999" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
            + "".join(parts) +
            '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>'
            '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
            '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
            '</p:childTnLst></p:cTn></p:par></p:tnLst></p:timing>')


zin = zipfile.ZipFile(src)
zout = zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED)
for item in zin.infolist():
    data = zin.read(item.filename)
    m = re.match(r"ppt/slides/slide(\d+)\.xml$", item.filename)
    if m:
        n = int(m.group(1))
        xml = data.decode("utf8")
        shapes = [(int(o), fx, sid) for sid, o, fx in re.findall(r'<p:cNvPr id="(\d+)" name="a(\d\d)_([A-Za-z]+)_[^"]*"', xml)]
        t = timing(shapes).replace('id="999"', f'id="{10000}"')
        trans = f'<p:transition spd="slow">{TRANS[(n - 1) % len(TRANS)]}</p:transition>'
        xml = re.sub(r"<p:timing>.*?</p:timing>", "", xml, flags=re.S)
        anchor = "</p:clrMapOvr>" if "</p:clrMapOvr>" in xml else "</p:cSld>"
        xml = xml.replace(anchor, anchor + trans + t, 1)
        data = xml.encode("utf8")
        print(f"slide {n}: {len(shapes)} animated shapes")
    zout.writestr(item, data)
zout.close()
