"""Adds professional transitions (Morph + PowerPoint 2010+ effects with fallbacks) and rich,
auto-playing entrance animations to shapes named aNN_<effect>_<id><suffix>.

Suffix conventions from build.js:  ''=card/shape  h=orb  hi=icon on orb  t=title  b=body  v=big value  l=label
"""
import re, sys, zipfile

src, dst = sys.argv[1], sys.argv[2]

NS = ('xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" '
      'xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" '
      'xmlns:p159="http://schemas.microsoft.com/office/powerpoint/2015/09/main"')

# per-slide transition: (requires, element, duration ms)
TRANS = {
    1: ("p14", '<p14:ripple dir="center"/>', 1600),
    2: ("p159", '<p159:morph option="byObject"/>', 1600),
    3: ("p159", '<p159:morph option="byObject"/>', 1600),
    4: ("p159", '<p159:morph option="byObject"/>', 1600),
    5: ("p14", '<p14:gallery dir="l"/>', 1800),
    6: ("p159", '<p159:morph option="byObject"/>', 1600),
    7: ("p14", '<p14:conveyor dir="l"/>', 1800),
    8: ("p159", '<p159:morph option="byObject"/>', 1600),
    9: ("p14", '<p14:prism dir="l" isContent="1"/>', 1600),
    10: ("p159", '<p159:morph option="byObject"/>', 1600),
    11: ("p159", '<p159:morph option="byObject"/>', 1600),
    12: ("p14", '<p14:ferris dir="l"/>', 1800),
    13: ("p159", '<p159:morph option="byObject"/>', 1600),
    14: ("p14", '<p14:vortex dir="l"/>', 2000),
    15: ("p159", '<p159:morph option="byObject"/>', 1600),
    16: ("p14", '<p14:window dir="vert"/>', 1600),
    17: ("p159", '<p159:morph option="byObject"/>', 1600),
    18: ("p14", '<p14:pan dir="u"/>', 1400),
    19: ("p159", '<p159:morph option="byObject"/>', 1600),
    20: ("p14", '<p14:ripple dir="center"/>', 1800),
}
FALLBACK = {"p159": '<p:fade/>', "p14": '<p:fade/>'}


def transition(n):
    req, el, dur = TRANS.get(n, ("p159", '<p159:morph option="byObject"/>', 1600))
    return (f'<mc:AlternateContent><mc:Choice Requires="{req}"><p:transition spd="slow" p14:dur="{dur}">{el}</p:transition></mc:Choice>'
            f'<mc:Fallback><p:transition spd="slow">{FALLBACK[req]}</p:transition></mc:Fallback></mc:AlternateContent>')


WIPE = {"wipeL": ("wipe(left)", 2), "wipeR": ("wipe(right)", 8), "wipeU": ("wipe(up)", 4), "wipeD": ("wipe(down)", 1)}
STEP = 420  # gap between groups


class Ids:
    def __init__(self): self.n = 4
    def __call__(self): self.n += 1; return self.n


def tgt(spid): return f'<p:tgtEl><p:spTgt spid="{spid}"/></p:tgtEl>'


def anim(nid, spid, attr, pts, dur):
    tav = "".join(f'<p:tav tm="{tm}"><p:val><p:strVal val="{v}"/></p:val></p:tav>' for tm, v in pts)
    return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{nid()}" dur="{dur}" fill="hold"/>{tgt(spid)}'
            f'<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>{tav}</p:tavLst></p:anim>')


def fade(nid, spid, dur):
    return (f'<p:animEffect transition="in" filter="fade"><p:cBhvr><p:cTn id="{nid()}" dur="{dur}"/>{tgt(spid)}</p:cBhvr></p:animEffect>')


def entrance(nid, spid, kind, delay, node):
    """returns xml for one entrance effect"""
    vis = (f'<p:set><p:cBhvr><p:cTn id="{nid()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt(spid)}'
           f'<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>')
    accel = ""
    if kind in WIPE:
        filt, sub = WIPE[kind]; preset = 22; dur = 650
        body = f'<p:animEffect transition="in" filter="{filt}"><p:cBhvr><p:cTn id="{nid()}" dur="{dur}"/>{tgt(spid)}</p:cBhvr></p:animEffect>'
    elif kind == "flyU":      # fly in from below with deceleration
        preset, sub, dur = 2, 4, 700; accel = ' decel="100000"'
        body = anim(nid, spid, "ppt_x", [(0, "#ppt_x"), (100000, "#ppt_x")], dur) + anim(nid, spid, "ppt_y", [(0, "#ppt_y+0.35"), (100000, "#ppt_y")], dur) + fade(nid, spid, 400)
    elif kind == "flyL":      # from the right edge (RTL reading direction)
        preset, sub, dur = 2, 2, 750; accel = ' decel="100000"'
        body = anim(nid, spid, "ppt_x", [(0, "#ppt_x+0.4"), (100000, "#ppt_x")], dur) + anim(nid, spid, "ppt_y", [(0, "#ppt_y"), (100000, "#ppt_y")], dur) + fade(nid, spid, 450)
    elif kind == "float":     # gentle rise + fade
        preset, sub, dur = 42, 0, 600; accel = ' decel="100000"'
        body = fade(nid, spid, dur) + anim(nid, spid, "ppt_x", [(0, "#ppt_x"), (100000, "#ppt_x")], dur) + anim(nid, spid, "ppt_y", [(0, "#ppt_y+0.05"), (100000, "#ppt_y")], dur)
    elif kind == "pop":       # overshooting zoom (bounce-like)
        preset, sub, dur = 53, 16, 650
        pts = [(0, "0"), (65000, "#{a}*1.12"), (100000, "#{a}")]
        body = (anim(nid, spid, "ppt_w", [(t, v.replace("{a}", "ppt_w")) for t, v in pts], dur) +
                anim(nid, spid, "ppt_h", [(t, v.replace("{a}", "ppt_h")) for t, v in pts], dur) + fade(nid, spid, 300))
    elif kind == "spin":      # spin + grow
        preset, sub, dur = 31, 0, 700; accel = ' decel="100000"'
        body = (anim(nid, spid, "ppt_w", [(0, "#ppt_w*0.2"), (100000, "#ppt_w")], dur) + anim(nid, spid, "ppt_h", [(0, "#ppt_h*0.2"), (100000, "#ppt_h")], dur) +
                f'<p:animRot by="21600000"><p:cBhvr><p:cTn id="{nid()}" dur="{dur}" fill="hold"/>{tgt(spid)}<p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot>' +
                fade(nid, spid, 350))
    elif kind == "zoom":
        preset, sub, dur = 53, 16, 550; accel = ' decel="100000"'
        body = (anim(nid, spid, "ppt_w", [(0, "#ppt_w*0.6"), (100000, "#ppt_w")], dur) + anim(nid, spid, "ppt_h", [(0, "#ppt_h*0.6"), (100000, "#ppt_h")], dur) + fade(nid, spid, dur))
    else:
        preset, sub, dur = 10, 0, 550
        body = fade(nid, spid, dur)
    cid = nid()
    return (f'<p:par><p:cTn id="{cid}" presetID="{preset}" presetClass="entr" presetSubtype="{sub}" fill="hold" nodeType="{node}"{accel}>'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{vis}{body}</p:childTnLst></p:cTn></p:par>'), dur


def pulse(nid, spid, delay):
    cid = nid()
    return (f'<p:par><p:cTn id="{cid}" presetID="26" presetClass="emph" presetSubtype="0" fill="hold" nodeType="withEffect">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>'
            f'<p:animScale><p:cBhvr><p:cTn id="{nid()}" dur="260" autoRev="1" fill="hold"/>{tgt(spid)}</p:cBhvr><p:by x="112000" y="112000"/></p:animScale>'
            f'</p:childTnLst></p:cTn></p:par>')


def choose(fx, suffix):
    """map the requested group effect + element role to a concrete effect (variety within a group)"""
    if fx.startswith("wipe"): return fx, 0
    if suffix == "h": return "pop", 60
    if suffix in ("hi", "i"): return "spin", 160
    if suffix in ("v", "n", "kv", "bigv"): return "zoom", 160
    if suffix in ("t", "y", "kt"): return "flyL", 140
    if suffix in ("b", "l", "d", "s", "kl", "bigl", "m"): return "float", 260
    if fx == "zoom": return "flyU", 0
    return "float", 0


def timing(shapes):
    if not shapes: return ""
    nid = Ids()
    orders = sorted({o for o, *_ in shapes})
    parts, t0, first = [], 0, True
    for o in orders:
        grp = sorted([s for s in shapes if s[0] == o], key=lambda s: int(s[3]))
        end = 0
        for (_, fx, ident, spid) in grp:
            m = re.match(r"^(.*?\d)([a-z]*)$", ident)
            suffix = m.group(2) if m else ""
            if not m and ident.endswith(("t", "i")) and len(ident) > 4: suffix = ident[-1]
            kind, off = choose(fx, suffix)
            xml, dur = entrance(nid, spid, kind, t0 + off, "afterEffect" if first else "withEffect")
            first = False
            parts.append(xml)
            if suffix in ("v", "kv", "bigv"):
                parts.append(pulse(nid, spid, t0 + off + dur + 150))
            end = max(end, off)
        t0 += STEP + end // 2
    return ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
            '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
            '<p:par><p:cTn id="3" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst>'
            '<p:par><p:cTn id="4" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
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
        shapes = [(int(o), fx, ident, sid) for sid, o, fx, ident in re.findall(r'<p:cNvPr id="(\d+)" name="a(\d\d)_([A-Za-z]+)_([^"]*)"', xml)]
        xml = re.sub(r"<p:timing>.*?</p:timing>", "", xml, flags=re.S)
        xml = re.sub(r"<p:transition.*?</p:transition>", "", xml, flags=re.S)
        if "xmlns:p14=" not in xml:
            xml = re.sub(r"<p:sld ", f"<p:sld {NS} ", xml, count=1)
        anchor = "</p:clrMapOvr>" if "</p:clrMapOvr>" in xml else "</p:cSld>"
        xml = xml.replace(anchor, anchor + transition(n) + timing(shapes), 1)
        data = xml.encode("utf8")
        print(f"slide {n}: {len(shapes)} animated shapes, transition {TRANS.get(n, ('', 'morph'))[1]}")
    if re.match(r"ppt/theme/theme\d+\.xml$", item.filename):
        x = data.decode("utf8")
        x = x.replace('<a:cs typeface=""/>', '<a:cs typeface="B Nazanin"/>')
        x = re.sub(r'<a:font script="Arab" typeface="[^"]*"/>', '<a:font script="Arab" typeface="B Nazanin"/>', x)
        data = x.encode("utf8")
    zout.writestr(item, data)
zout.close()
