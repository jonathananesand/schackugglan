# Schackugglan asset generator: pawn-shaped owl mascot, app icon, favicon, UI icons.
import os, sys
C = dict(ink="#1A2452", body="#22306B", wing="#33479E", disc="#5068CF", belly="#FFE9A8",
         mark="#E9B949", iris="#FFC53D", beak="#FF8A1F", blush="#FF9FB0", white="#FFFFFF",
         lingon="#E2445C", gran="#2F9E6E", drop="#8FB4FF", sun="#FFC53D", sun2="#F4B225")

def el(tag, **a):
    attrs = " ".join(f'{k.rstrip("_").replace("_","-")}="{v}"' for k, v in a.items())
    return f"<{tag} {attrs}></{tag}>"

def star(cx, cy, r, fill):
    import math
    pts = []
    for i in range(10):
        ang = -math.pi/2 + i*math.pi/5
        rr = r if i % 2 == 0 else r*0.45
        pts.append(f"{cx+rr*math.cos(ang):.1f},{cy+rr*math.sin(ang):.1f}")
    return el("polygon", points=" ".join(pts), fill=fill, stroke=fill, stroke_width=2, stroke_linejoin="round")

WINGS_DOWN = [el("path", d="M76 128 C56 146 54 182 72 200 C84 190 92 168 90 140 Z", fill=C["wing"]),
              el("path", d="M180 128 C200 146 202 182 184 200 C172 190 164 168 166 140 Z", fill=C["wing"])]
WINGS_UP = [el("path", d="M80 140 C52 124 38 90 44 60 C66 76 88 104 96 138 Z", fill=C["wing"]),
            el("path", d="M176 140 C204 124 218 90 212 60 C190 76 168 104 160 138 Z", fill=C["wing"])]

def eyes_open(dx=2, dy=2, pr=11, ir=21):
    out = []
    for cx in (102, 154):
        out += [el("circle", cx=cx, cy=88, r=ir, fill=C["iris"]),
                el("circle", cx=cx+dx, cy=88+dy, r=pr, fill=C["ink"]),
                el("circle", cx=cx+dx-4, cy=88+dy-5, r=max(2.5, pr*0.36), fill=C["white"])]
    return out

def eyes_happy():
    return [el("path", d=f"M{cx-15} 94 Q{cx} 72 {cx+15} 94", fill="none", stroke=C["iris"],
               stroke_width=9, stroke_linecap="round") for cx in (102, 154)]

def eyes_think():
    out = eyes_open(dx=6, dy=-6, pr=10)
    # heavy, slanted lids for a pondering look
    out += [el("path", d="M79 80 Q102 58 125 76 L125 66 L79 66 Z", fill=C["disc"]),
            el("path", d="M131 76 Q154 62 177 80 L177 66 L131 66 Z", fill=C["disc"])]
    return out

BEAK = [el("path", d="M128 104 L119 116 L128 132 L137 116 Z", fill=C["beak"])]
BEAK_OPEN = [el("path", d="M118 113 L128 101 L138 113 Z", fill=C["beak"]),
             el("ellipse", cx=128, cy=120, rx=8, ry=7, fill=C["ink"]),
             el("path", d="M120 126 L128 137 L136 126 Z", fill=C["beak"])]

def owl(expr="neutral"):
    p = []
    raised = expr == "hurra"
    if raised: p += WINGS_UP
    # pawn foot
    p += [el("rect", x=60, y=214, width=136, height=22, rx=11, fill=C["ink"]),
          el("rect", x=80, y=196, width=96, height=22, rx=10, fill=C["ink"])]
    # body + belly
    p += [el("path", d="M128 92 C178 92 190 150 184 202 L72 202 C66 150 78 92 128 92 Z", fill=C["body"]),
          el("path", d="M128 132 C152 132 164 156 162 186 C154 197 102 197 94 186 C92 156 104 132 128 132 Z", fill=C["belly"])]
    for y, xs in ((152, (118, 138)), (168, (108, 128, 148)), (184, (118, 138))):
        p += [el("path", d=f"M{x-6} {y} q6 6 12 0", fill="none", stroke=C["mark"], stroke_width=4, stroke_linecap="round") for x in xs]
    if not raised: p += WINGS_DOWN
    # feet
    for x in (100, 108, 116, 140, 148, 156):
        p.append(el("ellipse", cx=x, cy=203 if x in (108, 148) else 201, rx=5.5, ry=5, fill=C["beak"]))
    # head
    p += [el("path", d="M80 54 L70 14 L112 34 Z", fill=C["body"], stroke=C["body"], stroke_width=8, stroke_linejoin="round"),
          el("path", d="M176 54 L186 14 L144 34 Z", fill=C["body"], stroke=C["body"], stroke_width=8, stroke_linejoin="round"),
          el("circle", cx=128, cy=86, r=62, fill=C["body"]),
          el("circle", cx=102, cy=88, r=30, fill=C["disc"]),
          el("circle", cx=154, cy=88, r=30, fill=C["disc"])]
    if expr in ("glad", "hurra"): p += eyes_happy()
    elif expr == "tanker": p += eyes_think()
    elif expr == "oj": p += eyes_open(dx=0, dy=0, pr=6, ir=23)
    else: p += eyes_open()
    p += [el("circle", cx=80, cy=118, r=8, fill=C["blush"], opacity=0.6),
          el("circle", cx=176, cy=118, r=8, fill=C["blush"], opacity=0.6)]
    p += BEAK_OPEN if expr in ("oj", "hurra") else BEAK
    if expr == "tanker":
        p += [el("path", d="M184 168 C182 146 160 132 136 140 C134 152 150 166 184 168 Z", fill=C["wing"])]
    if expr == "tanker":
        p += [el("circle", cx=206, cy=44, r=6, fill=C["disc"]), el("circle", cx=226, cy=22, r=10, fill=C["disc"])]
    if expr == "oj":
        p += [el("path", d="M200 40 C206 50 210 56 210 61 A10 10 0 0 1 190 61 C190 56 194 50 200 40 Z", fill=C["drop"])]
    if expr == "hurra":
        p += [star(26, 30, 11, C["sun"]), star(232, 104, 9, C["sun"]), star(30, 120, 7, C["sun"]),
              el("rect", x=210, y=24, width=10, height=5, rx=2, fill=C["lingon"], transform="rotate(30 215 26)"),
              el("rect", x=56, y=10, width=10, height=5, rx=2, fill=C["gran"], transform="rotate(-25 61 12)"),
              el("rect", x=226, y=60, width=10, height=5, rx=2, fill=C["disc"], transform="rotate(-50 231 62)"),
              el("rect", x=14, y=74, width=10, height=5, rx=2, fill=C["lingon"], transform="rotate(60 19 76)")]
    return "".join(p)

def svg(inner, vb, w=None, h=None, label=None):
    vw, vh = vb.split()[2:]
    lab = f' role="img" aria-label="{label}"' if label else ' aria-hidden="true"'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w or vw}" height="{h or vh}"{lab}>'
            f'{inner}</svg>')

def app_icon_inner():
    sq = "".join(el("rect", x=x*64, y=y*64, width=64, height=64, fill=C["sun2"])
                 for y in range(8) for x in range(8) if (x+y) % 2)
    return (f'<defs><clipPath id="r"><rect width="512" height="512" rx="112"></rect></clipPath></defs>'
            f'<g clip-path="url(#r)"><rect width="512" height="512" fill="{C["sun"]}"></rect>'
            f'<g opacity="0.55">{sq}</g></g>'
            f'<g transform="translate(51 62) scale(1.6)">{owl()}</g>')

def favicon_inner():
    return "".join([
        el("rect", width=32, height=32, rx=7, fill=C["sun"]),
        el("path", d="M8.5 12 L6.5 4.5 L13 8.5 Z", fill=C["body"], stroke=C["body"], stroke_width=1.5, stroke_linejoin="round"),
        el("path", d="M23.5 12 L25.5 4.5 L19 8.5 Z", fill=C["body"], stroke=C["body"], stroke_width=1.5, stroke_linejoin="round"),
        el("circle", cx=16, cy=17.5, r=11, fill=C["body"]),
        el("circle", cx=11.8, cy=17, r=4.4, fill=C["iris"]),
        el("circle", cx=20.2, cy=17, r=4.4, fill=C["iris"]),
        el("circle", cx=12.2, cy=17.4, r=2.1, fill=C["ink"]),
        el("circle", cx=20.6, cy=17.4, r=2.1, fill=C["ink"]),
        el("path", d="M16 20.5 L14.4 22.6 L16 25.2 L17.6 22.6 Z", fill=C["beak"])])

ICONS = {
 "lektioner": ("Lektioner", '<path d="M3 5.5C5.5 4.5 9 4.6 12 6.6C15 4.6 18.5 4.5 21 5.5V19C18.5 18 15 18.1 12 20C9 18.1 5.5 18 3 19Z"></path><path d="M12 6.6V20"></path>'),
 "pussel": ("Pussel", '<path d="M5 7H9A2.5 2.5 0 1 1 14 7H17V10.5A2.5 2.5 0 1 1 17 15.5V19H5Z"></path>'),
 "spela": ("Spela", '<circle cx="12" cy="6" r="2.6"></circle><path d="M9 10.2H15"></path><path d="M10.3 10.2C10.3 13 9 15.2 7.6 17H16.4C15 15.2 13.7 13 13.7 10.2"></path><rect x="6" y="17" width="12" height="3.5" rx="1.5"></rect>'),
 "tips": ("Tips", '<path d="M9.5 18H14.5"></path><path d="M10.5 21H13.5"></path><path d="M12 3A6 6 0 0 0 8.4 13.8C9.1 14.4 9.5 15.1 9.5 16V16H14.5V16C14.5 15.1 14.9 14.4 15.6 13.8A6 6 0 0 0 12 3Z"></path>'),
 "angra": ("Ångra", '<path d="M9 14L4 9L9 4"></path><path d="M4 9H14.5A5.5 5.5 0 0 1 14.5 20H11"></path>'),
 "vand-bradet": ("Vänd brädet", '<path d="M3 8H18"></path><path d="M14 4L18 8L14 12"></path><path d="M21 16H6"></path><path d="M10 12L6 16L10 20"></path>'),
 "stjarna": ("Stjärna", '<path d="M12 3.5L14.6 8.8L20.5 9.7L16.2 13.8L17.2 19.6L12 16.9L6.8 19.6L7.8 13.8L3.5 9.7L9.4 8.8Z"></path>'),
 "pokal": ("Pokal", '<path d="M8 4H16V9A4 4 0 0 1 8 9Z"></path><path d="M8 5.5H4.5C4.5 8 6 9.6 8.3 9.9"></path><path d="M16 5.5H19.5C19.5 8 18 9.6 15.7 9.9"></path><path d="M12 13V17"></path><path d="M8.5 20.5H15.5"></path><path d="M9.5 17H14.5V20.5H9.5Z"></path>'),
 "framsteg": ("Framsteg", '<path d="M5 21V4"></path><path d="M5 4H16L14 8L16 12H5"></path>'),
 "ljud": ("Ljud", '<path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4Z"></path><path d="M15.5 9A4 4 0 0 1 15.5 15"></path><path d="M18 6.5A7.5 7.5 0 0 1 18 17.5"></path>'),
 "ljud-av": ("Ljud av", '<path d="M4 9.5H7.5L12 5.5V18.5L7.5 14.5H4Z"></path><path d="M16 9.5L21 14.5"></path><path d="M21 9.5L16 14.5"></path>'),
 "installningar": ("Inställningar", '<path d="M4 7H13"></path><path d="M17 7H20"></path><circle cx="15" cy="7" r="2"></circle><path d="M4 17H7"></path><path d="M11 17H20"></path><circle cx="9" cy="17" r="2"></circle>'),
 "tillbaka": ("Tillbaka", '<path d="M19 12H5"></path><path d="M11 6L5 12L11 18"></path>'),
 "stang": ("Stäng", '<path d="M18 6L6 18"></path><path d="M6 6L18 18"></path>'),
 "hem": ("Hem", '<path d="M4 11L12 4L20 11"></path><path d="M6 9.5V20H18V9.5"></path><path d="M10 20V15H14V20"></path>'),
}

def icon_svg(key, size=24, color=C["body"], label=True):
    name, inner = ICONS[key]
    lab = f' role="img" aria-label="{name}"' if label else ' aria-hidden="true"'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="{size}" height="{size}" fill="none" '
            f'stroke="{color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"{lab}>{inner}</svg>')

MOODS = {"glad": "Glad", "tanker": "Tänker", "hurra": "Hurra!", "oj": "Oj!"}

if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.abspath(__file__))
    files = {
        "logo-mark.svg": svg(owl(), "0 0 256 256", label="Schackugglan"),
        "app-icon.svg": svg(app_icon_inner(), "0 0 512 512", label="Schackugglan"),
        "favicon.svg": svg(favicon_inner(), "0 0 32 32", label="Schackugglan"),
    }
    files["app-icon-maskable.svg"] = svg(app_icon_inner().replace('rx="112"', 'rx="0"').replace("translate(51 62) scale(1.6)", "translate(83 82) scale(1.35)"), "0 0 512 512", label="Schackugglan")
    for k, v in MOODS.items():
        files[f"owl-{k}.svg"] = svg(owl(k), "0 0 256 256", label=f"Ugglan: {v}")
    for k in ICONS:
        files[f"icons/{k}.svg"] = icon_svg(k).replace('stroke="#22306B"', 'stroke="currentColor"')
    for f, s in files.items():
        with open(os.path.join(out, f), "w") as fh: fh.write(s + "\n")
    print("\n".join(files))
