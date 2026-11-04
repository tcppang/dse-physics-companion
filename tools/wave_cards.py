"""Wave Motion flashcards, in the same format as hkdse-physics-flashcards/cards.json.

Run: python3 -I tools/wave_cards.py   → writes content-src/wave-cards.json
Then: python3 -I tools/import-cards.py content-src/cards.json content-src/wave-cards.json

Diagram conventions (same as the export):
  * 280 x 180 viewBox, theme classes (.ax .ln .lnr .lba .lbs ...), marker ids ah/mb/mr/mg/mp
  * anything that gives the answer away goes inside <g class="ans">; the question side removes it
  * on the question side, coloured labels longer than 3 characters and any label longer than
    12 characters are removed unless the class contains "keep"
  * light rays: one continuous line, one arrowhead in the middle of each straight segment;
    virtual (traced-back) rays are dotted with no arrowheads
Formula badges follow the HKDSE Physics Formula Guide (C1–C3 given, X15–X20 memorise).
"""
import html
import json
import math
import pathlib

W, H = 280, 180
MK = {"fa": "mb", "fb": "mb", "fr": "mr", "fg": "mg", "fp": "mp", "ax": "ah", "lnr": "mr", "ln": "mb", "fbt": "mb", "frt": "mr"}


# ---------- SVG helpers ----------
def svg(body):
    defs = "".join(f'<marker id="{i}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">'
                   f'<path d="M0,0 L10,5 L0,10 z" class="{i}"/></marker>' for i in ("ah", "mb", "mr", "mg", "mp"))
    return f'<svg viewBox="0 0 {W} {H}" role="img" xmlns="http://www.w3.org/2000/svg"><defs>{defs}</defs>{body}</svg>'


def A(s):
    return f'<g class="ans">{s}</g>'


def f1(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def txt(x, y, s, cls="lb", anchor="start"):
    return f'<text x="{f1(x)}" y="{f1(y)}" class="{cls}" text-anchor="{anchor}">{html.escape(s)}</text>'


def line(x1, y1, x2, y2, cls="ax"):
    return f'<line x1="{f1(x1)}" y1="{f1(y1)}" x2="{f1(x2)}" y2="{f1(y2)}" class="{cls}"/>'


def arr(x1, y1, x2, y2, cls="fa"):
    return f'<line x1="{f1(x1)}" y1="{f1(y1)}" x2="{f1(x2)}" y2="{f1(y2)}" class="{cls}" marker-end="url(#{MK[cls]})"/>'


def dbl(x1, y1, x2, y2):
    return f'<line x1="{f1(x1)}" y1="{f1(y1)}" x2="{f1(x2)}" y2="{f1(y2)}" class="dh2" marker-start="url(#ah)" marker-end="url(#ah)"/>'


def dash(x1, y1, x2, y2):
    return line(x1, y1, x2, y2, "dh")


def pl(pts, cls="ln"):
    return f'<polyline points="{" ".join(f"{f1(x)},{f1(y)}" for x, y in pts)}" class="{cls}"/>'


def poly(pts, cls="fl"):
    return f'<polygon points="{" ".join(f"{f1(x)},{f1(y)}" for x, y in pts)}" class="{cls}"/>'


def rect(x, y, w, h, cls="blk", rx=0):
    return f'<rect x="{f1(x)}" y="{f1(y)}" width="{f1(w)}" height="{f1(h)}" rx="{rx}" class="{cls}"/>'


def circ(x, y, r, cls="ob"):
    return f'<circle cx="{f1(x)}" cy="{f1(y)}" r="{f1(r)}" class="{cls}"/>'


def ray(pts, cls="frt"):
    """A light ray through pts: continuous, with one arrowhead at the middle of every segment."""
    out = ""
    for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
        mx, my = (x1 + x2) / 2, (y1 + y2) / 2
        out += arr(x1, y1, mx, my, cls) + line(mx, my, x2, y2, cls)
    return out


def btxt(x, y, s, cls="lb", anchor="start"):
    """Label with a paper-coloured backing, for busy drawings."""
    w = 6.4 * len(s) + 6
    x0 = x - w / 2 if anchor == "middle" else x - w + 3 if anchor == "end" else x - 3
    return rect(x0, y - 11, w, 15, "bgp", 3) + txt(x, y, s, cls, anchor)


def vray(pts):
    """Traced-back (virtual) ray: dotted, no arrowheads."""
    return pl(pts, "dh")


def wave(x0, x1, y0, amp, lam, phase=0.0, n=120):
    """Points of y0 - amp*sin(2π(x-x0)/λ + phase): displacement upwards is positive."""
    return [(x0 + (x1 - x0) * i / n, y0 - amp * math.sin(2 * math.pi * ((x1 - x0) * i / n) / lam + phase)) for i in range(n + 1)]


def axes(ox, oy, xr, ytop, ybot, xl, yl):
    """Axes with arrowheads; horizontal axis through zero displacement."""
    return (arr(ox, oy, xr, oy, "ax") + arr(ox, ybot, ox, ytop, "ax")
            + txt(xr, oy + 15, xl, "lbs", "end") + txt(ox + 6, ytop + 4, yl, "lbs"))


def arc(cx, cy, r, a0, a1, cls="ln", n=40):
    """Arc from angle a0 to a1 (degrees, 0 = +x, measured with y downwards)."""
    pts = [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cy + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]
    return pl(pts, cls)


def convex(x, y0=100, h=58):
    return f'<path d="M{x},{y0 - h} Q{x + 14},{y0} {x},{y0 + h} Q{x - 14},{y0} {x},{y0 - h} z" class="blk"/>'


def concave(x, y0=100, h=58):
    return (f'<path d="M{x - 9},{y0 - h} L{x + 9},{y0 - h} Q{x + 2},{y0} {x + 9},{y0 + h} L{x - 9},{y0 + h} Q{x - 2},{y0} {x - 9},{y0 - h} z" class="blk"/>')


def obj_arrow(x, ybase, ytip, cls="fa"):
    return arr(x, ybase, x, ytip, cls)


def img_arrow(x, ybase, ytip, virtual=False):
    if virtual:
        return f'<line x1="{f1(x)}" y1="{f1(ybase)}" x2="{f1(x)}" y2="{f1(ytip)}" class="lnd" marker-end="url(#mb)"/>'
    return arr(x, ybase, x, ytip, "fg")


def lens_axis(y=100):
    return line(8, y, 272, y, "dh2")


def focal_marks(x, f, y=100, two=True, labels=True):
    s = ""
    for k, lab in ((1, "F"), (2, "2F")) if two else ((1, "F"),):
        for side in (-1, 1):
            px = x + side * k * f
            s += line(px, y - 3, px, y + 3, "ax")
            if labels:
                s += txt(px, y + 15, lab, "lbs", "middle")
    return s


# ---------- figures ----------
G = {}

# Wave nature ------------------------------------------------------------
G["energy"] = svg(pl(wave(22, 240, 100, 24, 72)) + circ(76, 100 - 24 * math.sin(2 * math.pi * 54 / 72), 5, "ob")
                  + dbl(76, 92, 76, 156) + txt(84, 150, "particle", "lbs")
                  + txt(22, 150, "rope", "lbs")
                  + A(arr(40, 32, 230, 32, "fa") + txt(135, 24, "energy", "lba", "middle") + txt(135, 168, "particles stay in place", "lbs", "middle")))

G["transverse"] = svg(pl(wave(22, 250, 100, 26, 76)) + arr(150, 34, 240, 34, "fa") + txt(150, 26, "wave travels", "lbs keep")
                      + A(dbl(60, 64, 60, 136) + dbl(174, 64, 174, 136) + txt(140, 160, "vibration ⊥ travel", "lbg", "middle")))


def slinky(x0, x1, y0, h, lam, s, cls="ax", n=44):
    out = ""
    for i in range(n):
        xe = x0 + (x1 - x0) * i / (n - 1)
        x = xe + s * math.sin(2 * math.pi * (xe - x0) / lam)
        out += line(x, y0 - h, x, y0 + h, cls)
    return out


# displacement to the right = s sin(2π(x−x0)/λ): compressions at (x−x0) = λ/2 + kλ
G["longitudinal"] = svg(slinky(20, 260, 92, 26, 110, 9) + arr(110, 30, 200, 30, "fa") + txt(110, 22, "wave travels", "lbs keep")
                        + A(txt(75, 140, "C", "lba", "middle") + txt(185, 140, "C", "lba", "middle") + txt(130, 140, "R", "lbr", "middle")
                            + txt(240, 140, "R", "lbr", "middle") + dbl(100, 160, 160, 160) + txt(170, 164, "vibration ∥ travel", "lbg")))

G["examples"] = svg(pl(wave(20, 125, 70, 20, 50)) + txt(72, 112, "light", "lb", "middle")
                    + slinky(150, 262, 70, 20, 56, 5, n=26) + txt(206, 112, "sound", "lb", "middle")
                    + A(txt(72, 132, "transverse", "lba", "middle") + txt(206, 132, "longitudinal", "lba", "middle")))

G["amplitude"] = svg(axes(30, 90, 266, 14, 168, "distance", "displacement") + pl(wave(30, 250, 90, 34, 100))
                     + A(dash(155, 56, 252, 56) + dbl(248, 56, 248, 90) + txt(254, 78, "A", "lba")))

G["wavelength"] = svg(axes(30, 90, 266, 14, 168, "distance", "displacement") + pl(wave(30, 250, 90, 34, 100))
                      + A(dbl(55, 46, 155, 46) + txt(105, 40, "λ", "lba", "middle") + dash(55, 46, 55, 56) + dash(155, 46, 155, 56)))

G["period"] = svg(axes(30, 90, 266, 14, 168, "time", "displacement") + pl(wave(30, 250, 90, 34, 100))
                  + A(dbl(55, 46, 155, 46) + txt(105, 40, "T", "lba", "middle") + dash(55, 46, 55, 56) + dash(155, 46, 155, 56)))

G["dxdt"] = svg(axes(14, 70, 134, 12, 128, "x", "y") + pl(wave(14, 128, 70, 22, 56)) + axes(150, 70, 272, 12, 128, "t", "y") + pl(wave(150, 266, 70, 22, 56))
                + A(dbl(28, 40, 84, 40) + txt(56, 34, "λ", "lba", "middle") + dbl(164, 40, 220, 40) + txt(192, 34, "T", "lba", "middle"))
                + txt(74, 154, "y–x graph", "lbs", "middle") + txt(210, 154, "y–t graph", "lbs", "middle"))

# P at a zero crossing on a rising slope; the wave moves right, so P moves down
G["pdir"] = svg(axes(30, 90, 266, 14, 168, "distance", "displacement") + pl(wave(30, 250, 90, 34, 100))
                + arr(150, 26, 240, 26, "fa") + txt(150, 20, "wave travels", "lbs keep") + circ(130, 90, 5, "ob") + txt(124, 82, "P", "lb", "end")
                + A(arr(130, 100, 130, 138, "fr") + txt(138, 132, "down", "lbr")))

G["phase"] = svg(axes(30, 90, 266, 14, 168, "distance", "displacement") + pl(wave(30, 250, 90, 34, 100))
                 + circ(55, 56, 5, "ob") + txt(55, 46, "P", "lb", "middle") + circ(155, 56, 5, "ob") + txt(155, 46, "Q", "lb", "middle")
                 + circ(105, 124, 5, "ob2") + txt(105, 142, "R", "lb", "middle")
                 + A(dbl(55, 32, 155, 32) + txt(162, 36, "λ: in phase", "lba")))

G["comp"] = svg(axes(30, 90, 266, 14, 168, "distance", "displacement") + pl(wave(30, 250, 90, 30, 100))
                + A(circ(80, 90, 5, "ob") + circ(180, 90, 5, "ob") + txt(80, 140, "C", "lba", "middle") + txt(180, 140, "C", "lba", "middle")
                    + circ(130, 90, 4, "ob2") + txt(130, 140, "R", "lbr", "middle")))

G["medium"] = svg(rect(150, 30, 110, 120, "fl") + line(150, 30, 150, 150, "dh2") + txt(85, 165, "medium 1", "lbs", "middle") + txt(205, 165, "medium 2", "lbs", "middle")
                  + pl(wave(20, 150, 90, 24, 60)) + pl(wave(150, 260, 90, 24, 36, phase=2 * math.pi * 130 / 60))
                  + A(txt(205, 46, "f same", "lba", "middle") + txt(205, 62, "v, λ smaller", "lba", "middle")))

G["vflambda"] = svg(axes(30, 90, 266, 14, 168, "distance", "displacement") + pl(wave(30, 250, 90, 34, 100))
                    + dbl(55, 44, 155, 44) + txt(105, 38, "λ", "lba", "middle") + arr(180, 140, 250, 140, "fa") + txt(215, 158, "v", "lba", "middle"))

# Reflection, refraction, diffraction ------------------------------------
def fronts_along(p0, p1, ts, half=26):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0)
    ux, uy = (x1 - x0) / L, (y1 - y0) / L
    out = ""
    for t in ts:
        cx, cy = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
        out += line(cx - uy * half, cy + ux * half, cx + uy * half, cy - ux * half, "ln")
    return out


G["reflectw"] = svg(rect(20, 150, 240, 8, "wedge") + txt(258, 172, "barrier", "lbs", "end") + dash(140, 40, 140, 150) + txt(144, 46, "normal", "lbs")
                    + fronts_along((60, 40), (140, 150), (0.25, 0.48, 0.71)) + ray([(60, 40), (140, 150)], "fa")
                    + A(fronts_along((140, 150), (220, 40), (0.29, 0.52, 0.75)) + ray([(140, 150), (220, 40)], "fa")
                        + txt(124, 118, "i", "lba", "middle") + txt(156, 118, "r", "lba", "middle") + txt(140, 26, "i = r", "lba", "middle")))


def refraction_fronts():
    th1 = math.radians(40)
    l1, l2 = 26.0, 16.0
    th2 = math.asin(math.sin(th1) * l2 / l1)
    c1, s1, c2 = math.cos(th1), math.sin(th1), math.cos(th2)
    out = ""
    for m in range(1, 16):
        pts = []
        for k in range(0, 151):
            y = 18 + k
            x1 = (m * l1 - y * s1) / c1
            x = x1 if x1 <= 140 else 140 + (m - 140 * c1 / l1 - y * s1 / l1) * l2 / c2
            if 18 <= x <= 262:
                pts.append((x, y))
        if len(pts) > 4:
            out += pl(pts, "ln")
    return out, th1, th2


_rf, _wt1, _wt2 = refraction_fronts()
G["refractw"] = svg(rect(140, 18, 124, 151, "fl") + line(140, 14, 140, 170, "dh2") + _rf
                    + txt(70, 178, "deep", "lbs", "middle") + txt(205, 178, "shallow", "lbs", "middle")
                    + A(txt(205, 12, "slower, λ shorter", "lba", "middle")))


def diffraction(gap_half, x=120, y=90, lam=20, wide=False):
    out = ""
    for k in range(4):
        out += line(x - 20 - lam * k, y - 60, x - 20 - lam * k, y + 60, "ln")
    out += rect(x - 3, 14, 6, y - gap_half - 14, "wedge") + rect(x - 3, y + gap_half, 6, 166 - y - gap_half, "wedge")
    body = ""
    for k in range(1, 6):
        r = lam * k
        if wide:
            body += line(x + r, y - gap_half + 4, x + r, y + gap_half - 4, "ln") + arc(x + r - 12, y - gap_half + 4, 12, -90, 0, "ln") + arc(x + r - 12, y + gap_half - 4, 12, 0, 90, "ln")
        else:
            body += arc(x, y, r, -75, 75, "ln")
    return out, body


_d1, _d2 = diffraction(10)
G["diffraction"] = svg(_d1 + txt(70, 172, "gap ≈ λ", "lbs", "middle") + A(_d2 + btxt(262, 16, "spreads out", "lba", "end")))

def gap_panel(x, gap_half, lam=14):
    out = "".join(line(x - 16 - lam * k, 54, x - 16 - lam * k, 126, "ln") for k in range(3))
    out += rect(x - 3, 30, 6, 60 - gap_half, "wedge") + rect(x - 3, 90 + gap_half, 6, 60 - gap_half, "wedge")
    return out


_narrow = "".join(arc(70, 90, 14 * k, -75, 75, "ln") for k in range(1, 4))
_wide = "".join(line(200 + 14 * k, 90 - 26, 200 + 14 * k, 90 + 26, "ln") + arc(200 + 14 * k - 8, 64, 8, -90, 0, "ln") + arc(200 + 14 * k - 8, 116, 8, 0, 90, "ln") for k in range(1, 5))
G["gapsize"] = svg(gap_panel(70, 7) + txt(70, 172, "narrow gap", "lbs", "middle") + gap_panel(200, 30) + txt(200, 172, "wide gap", "lbs", "middle")
                   + A(_narrow + _wide + txt(70, 22, "a lot", "lba", "middle") + txt(230, 22, "a little", "lba", "middle")))

G["corner"] = svg(rect(130, 14, 10, 80, "wedge") + rect(130, 126, 10, 40, "wedge") + txt(118, 110, "door", "lbs", "end")
                  + circ(40, 110, 9, "ob") + txt(40, 136, "sound", "lbs", "middle")
                  + A("".join(arc(140, 110, 22 * k, -85, 85, "ln") for k in range(1, 6)) + btxt(262, 16, "bends round", "lba", "end")))

# Interference and stationary waves --------------------------------------
def pulse(xc, y0, h, w=26):
    return [(xc + w * (i / 30 - 0.5) * 2, y0 - h * math.exp(-((i / 30 - 0.5) * 2) ** 2 * 4)) for i in range(31)]


G["superpos"] = svg(line(14, 60, 266, 60, "dh2") + pl(pulse(90, 60, 24), "ln") + pl(pulse(190, 60, 24), "lnr")
                    + arr(104, 22, 130, 22, "fa") + arr(176, 22, 150, 22, "fr") + txt(18, 76, "before", "lbs")
                    + line(14, 140, 266, 140, "dh2") + txt(18, 156, "overlap", "lbs")
                    + A(pl(pulse(140, 140, 48), "ln") + txt(176, 106, "2× height", "lba")))

S1, S2, LAM = (36, 76), (36, 104), 15.0


def tank_circles(lam=LAM):
    out = ""
    for (sx, sy) in (S1, S2):
        for k in range(1, int(230 / lam) + 1):
            out += arc(sx, sy, lam * k, -80, 80, "fln" if k % 2 else "dh2", 36)
    return out


def nodal_line(delta):
    pts = []
    for i in range(0, 61):
        x = 46 + i * 3.6
        lo, hi = (90.0, 176.0) if delta > 0 else (4.0, 90.0)
        f = lambda y: math.hypot(x - S1[0], y - S1[1]) - math.hypot(x - S2[0], y - S2[1]) - delta
        flo, fhi = f(lo), f(hi)
        if flo * fhi > 0:
            continue
        for _ in range(40):
            mid = (lo + hi) / 2
            if f(lo) * f(mid) <= 0:
                hi = mid
            else:
                lo = mid
        y = (lo + hi) / 2
        if 8 < y < 172:
            pts.append((x, y))
    return pl(pts, "lnr") if len(pts) > 2 else ""


G["tank"] = svg(tank_circles() + circ(S1[0], S1[1], 4, "dot") + circ(S2[0], S2[1], 4, "dot") + txt(30, 80, "S₁", "lbs", "end") + txt(30, 108, "S₂", "lbs", "end")
                + A("".join(nodal_line(d) for d in (0.5 * LAM, -0.5 * LAM, 1.5 * LAM, -1.5 * LAM)) + btxt(266, 96, "nodal lines", "lbr", "end")))

G["pathdiff"] = svg(rect(20, 40, 18, 26, "blk") + rect(20, 114, 18, 26, "blk") + txt(14, 58, "S₁", "lbs", "end") + txt(14, 132, "S₂", "lbs", "end")
                    + circ(226, 64, 5, "ob") + txt(234, 60, "P", "lb") + line(38, 53, 226, 64, "dh2") + line(38, 127, 226, 64, "dh2")
                    + txt(132, 50, "S₁P", "lbs", "middle") + txt(132, 112, "S₂P", "lbs", "middle")
                    + txt(140, 168, "path difference = S₂P − S₁P", "lbs keep", "middle"))

# Answer side: the same sources with a longer wavelength (24 instead of 15): fewer, wider-spaced nodal lines
G["spacing"] = svg(tank_circles() + circ(S1[0], S1[1], 4, "dot") + circ(S2[0], S2[1], 4, "dot")
                   + btxt(150, 172, "λ ↑ or sources closer", "lbs keep", "middle")
                   + A(rect(0, 0, 280, 180, "bgp1") + tank_circles(24) + circ(S1[0], S1[1], 4, "dot") + circ(S2[0], S2[1], 4, "dot")
                       + "".join(nodal_line(d) for d in (12, -12)) + btxt(266, 30, "longer λ: lines spread out", "lbr", "end")))

G["stat_form"] = svg(rect(256, 40, 10, 100, "wedge") + pl(wave(20, 256, 90, 20, 78), "ln") + pl(wave(20, 256, 90, 20, 78, phase=math.pi * 0.7), "lnd")
                     + arr(40, 40, 110, 40, "fa") + arr(240, 150, 170, 150, "fr") + txt(40, 32, "incident", "lbs") + txt(240, 170, "reflected", "lbs", "end")
                     + A(txt(140, 22, "stationary wave", "lba", "middle")))

L0, L1 = 30, 250


def standing(loops, amp=34, y0=90):
    lam2 = (L1 - L0) / loops
    up = [(L0 + (L1 - L0) * i / 160, y0 - amp * math.sin(math.pi * ((L1 - L0) * i / 160) / lam2)) for i in range(161)]
    dn = [(x, 2 * y0 - y) for x, y in up]
    return pl(up, "ln") + pl(dn, "lnd"), lam2


_sw3, _h3 = standing(3)
G["nodes"] = svg(_sw3 + line(L0, 90, L1, 90, "dh2") + circ(L0, 90, 4, "dot") + circ(L1, 90, 4, "dot")
                 + A("".join(txt(L0 + _h3 * k, 112, "N", "lbr", "middle") for k in range(4))
                     + "".join(txt(L0 + _h3 * (k + 0.5), 46, "A", "lba", "middle") for k in range(3))))

G["nodespace"] = svg(_sw3 + line(L0, 90, L1, 90, "dh2") + "".join(circ(L0 + _h3 * k, 90, 3.5, "dot") + txt(L0 + _h3 * k, 112, "N", "lbr", "middle") for k in range(4))
                     + dbl(L0, 150, L0 + _h3, 150) + txt(L0 + _h3 / 2, 168, "λ/2", "lba", "middle"))

G["stat_vs"] = svg(_sw3 + line(L0, 90, L1, 90, "dh2") + "".join(circ(L0 + _h3 * k, 90, 3.5, "dot") for k in range(4))
                   + A(arr(L0 + _h3 * 0.3, 88, L0 + _h3 * 0.3, 68, "fg") + arr(L0 + _h3 * 0.7, 88, L0 + _h3 * 0.7, 68, "fg")
                       + arr(L0 + _h3 * 1.3, 92, L0 + _h3 * 1.3, 112, "fr") + arr(L0 + _h3 * 1.7, 92, L0 + _h3 * 1.7, 112, "fr")
                       + txt(140, 170, "same loop: in phase", "lbg", "middle")))

_sw1, _h1 = standing(1, amp=44)
G["fundamental"] = svg(_sw1 + line(L0, 90, L1, 90, "dh2") + circ(L0, 90, 4, "dot") + circ(L1, 90, 4, "dot")
                       + dbl(L0, 158, L1, 158) + txt(140, 172, "L", "lb", "middle") + A(txt(140, 30, "λ = 2L", "lba", "middle")))

# Light ------------------------------------------------------------------
EM = [("radio", 50), ("micro", 34), ("IR", 30), ("vis", 22), ("UV", 28), ("X", 28), ("γ", 30)]


def spectrum(highlight=None, names=True):
    x = 18
    out, labels = "", ""
    for name, w in EM:
        out += rect(x, 70, w, 36, "fl2" if name == highlight else "fl")
        out += line(x, 70, x, 106, "dh2")
        labels += txt(x + w / 2, 94, name, "lb", "middle")
        x += w
    out += rect(18, 70, x - 18, 36, "dh2")
    return out, labels


_sp, _sl = spectrum()
G["emorder"] = svg(_sp + txt(43, 62, "radio", "lbs keep", "middle") + txt(247, 62, "γ rays", "lbs keep", "middle")
                   + A(_sl + arr(30, 128, 250, 128, "fa") + txt(140, 146, "frequency increases", "lba", "middle")))
_su, _sul = spectrum("UV")
G["emuv"] = svg(_su + _sl.replace(">UV<", ">?<") + A(txt(201, 62, "UV", "lbr", "middle") + txt(140, 140, "ultraviolet", "lbr", "middle")))

_RAINBOW = ["#7f3fbf", "#3b5bdb", "#1c9fc4", "#2f9e44", "#f2c94c", "#f08c00", "#e03131"]
G["visible"] = svg("".join(f'<rect x="{30 + 32 * i}" y="60" width="32" height="50" style="fill:{c}"/>' for i, c in enumerate(_RAINBOW))
                   + txt(46, 126, "violet", "lbs", "middle") + txt(238, 126, "red", "lbs", "middle")
                   + A(txt(30, 50, "400 nm", "lba") + txt(254, 50, "700 nm", "lba", "end") + txt(140, 150, "red: longest λ", "lba", "middle")))

G["lightspeed"] = svg(circ(40, 90, 22, "ob") + txt(40, 130, "Sun", "lbs", "middle") + circ(240, 90, 12, "earth") + txt(240, 124, "Earth", "lbs", "middle")
                      + ray([(64, 90), (226, 90)]) + txt(145, 70, "vacuum", "lbs", "middle")
                      + A(txt(145, 150, "3.00 × 10⁸ m s⁻¹", "lba", "middle")))

G["mirrorlaw"] = svg(rect(40, 140, 200, 6, "wedge") + txt(236, 162, "mirror", "lbs", "end") + dash(140, 36, 140, 140) + txt(144, 42, "normal", "lbs")
                     + ray([(60, 40), (140, 140)])
                     + A(ray([(140, 140), (220, 40)]) + arc(140, 140, 30, -90, -128.7, "dh2") + arc(140, 140, 30, -90, -51.3, "dh2")
                         + txt(126, 100, "i", "lba", "middle") + txt(154, 100, "r", "lba", "middle")))

# Plane mirror at x=140; object tip (90,70), image tip (190,70); eye at (40,20)/(40,44)
_E1, _E2, _IT = (40, 20), (40, 44), (190, 70)
_M1 = (140, _IT[1] + (_E1[1] - _IT[1]) * (_IT[0] - 140) / (_IT[0] - _E1[0]))
_M2 = (140, _IT[1] + (_E2[1] - _IT[1]) * (_IT[0] - 140) / (_IT[0] - _E2[0]))
G["mirrorimg"] = svg(rect(140, 20, 6, 140, "wedge") + txt(150, 172, "mirror", "lbs") + obj_arrow(90, 120, 70) + txt(90, 136, "object", "lbs", "middle")
                     + circ(_E1[0] - 6, 32, 7, "dot") + txt(26, 58, "eye", "lbs", "middle")
                     + ray([(90, 70), _M1, _E1]) + ray([(90, 70), _M2, _E2])
                     + A(vray([_M1, _IT]) + vray([_M2, _IT]) + img_arrow(190, 120, 70, virtual=True) + txt(198, 100, "image", "lba")
                         + dbl(90, 150, 140, 150) + dbl(146, 150, 190, 150)))

# Glass block, n = 1.5: incidence 54.5°, refraction 32.9°, emerges parallel
_n = 1.5
_t1 = math.atan2(70, 50)
_t2 = math.asin(math.sin(_t1) / _n)
_exit = (110 + 50 * math.tan(_t2), 120)
_out = (_exit[0] + 70 * 40 / 50, 160)
G["refract"] = svg(rect(40, 70, 210, 50, "fl") + txt(244, 114, "glass", "lbs", "end") + dash(110, 32, 110, 112) + txt(114, 38, "normal", "lbs")
                   + ray([(40, 20), (110, 70)])
                   + A(ray([(110, 70), _exit, _out]) + txt(150, 92, "towards normal", "lba")))

G["snell"] = svg(rect(40, 90, 210, 80, "fl") + txt(30, 84, "air", "lbs") + txt(30, 104, "glass", "lbs") + dash(140, 20, 140, 168)
                 + ray([(70, 40), (140, 90)])
                 + ray([(140, 90), (140 + 70 * math.tan(_t2), 160)])
                 + txt(126, 72, "θ₁", "lba", "middle") + txt(150, 154, "θ₂", "lba", "middle"))

# Semicircular block, centre (140,120), radius 80; ray along a radius hits the centre at 50° (> C = 41.8°)
_C = (140, 120)
def _on_r(deg_from_vertical, r, side=-1):
    a = math.radians(deg_from_vertical)
    return (_C[0] + side * r * math.sin(a), _C[1] - r * math.cos(a))
_semi = f'<path d="M60,120 A80,80 0 0 1 220,120 Z" class="fl"/>' + line(60, 120, 220, 120, "ax")
G["tir"] = svg(_semi + dash(140, 26, 140, 166) + ray([_on_r(50, 112), _on_r(50, 80), _C]) + txt(150, 170, "air", "lbs") + txt(100, 108, "glass", "lbs")
               + A(ray([_C, _on_r(50, 80, 1), _on_r(50, 112, 1)]) + txt(216, 38, "all reflected", "lba", "end")))

_Cdeg = math.degrees(math.asin(1 / 1.5))
G["critical"] = svg(_semi + dash(140, 26, 140, 166) + ray([_on_r(_Cdeg, 112), _on_r(_Cdeg, 80), _C]) + txt(130, 96, "C", "lba", "end")
                    + A(ray([_C, (240, 120)]) + txt(236, 112, "90°", "lba", "end")))

G["fibre"] = svg(rect(10, 70, 262, 40, "fl", 6) + ray([(14, 90), (50, 72), (122, 108), (194, 72), (266, 108)])
                 + txt(140, 136, "optical fibre", "lbs keep", "middle") + A(txt(140, 60, "TIR", "lba", "middle")))

G["dispersion"] = svg(poly([(140, 30), (80, 140), (200, 140)], "fl") + ray([(24, 110), (110, 85)], "ax")
                      + txt(24, 126, "white", "lbs")
                      + A(ray([(110, 85), (172.7, 90), (262, 104)], "lnr") + ray([(110, 85), (180.9, 105), (252, 158)], "fp")
                          + txt(262, 98, "red", "lbr", "end") + txt(256, 172, "violet", "lbp", "end")))

# Pool: fish at (100,150), surface y = 100, n = 1.33
_S = (140, 100)
_ta = math.asin(1.33 * math.sin(math.atan2(40, 50)))
_E = (_S[0] + 60 * math.tan(_ta), 40)
_img = (100, _S[1] + 40 / math.tan(_ta))
G["depth"] = svg(rect(14, 100, 252, 70, "fl") + line(14, 100, 266, 100, "ax") + txt(20, 164, "water", "lbs")
                 + circ(100, 150, 6, "ob") + txt(88, 160, "fish", "lbs", "end") + circ(_E[0] + 4, 34, 6, "dot") + txt(_E[0] - 6, 26, "eye", "lbs", "end")
                 + ray([(100, 150), _S, _E])
                 + A(vray([_S, _img]) + circ(_img[0], _img[1], 6, "ob2") + txt(90, _img[1] + 4, "image", "lba", "end")))

# Lenses (lens at x = 140, f = 40 px, axis y = 100) -------------------------
LX, F = 140, 40
G["cvx_focus"] = svg(lens_axis() + convex(LX) + "".join(ray([(16, y), (LX, y), (240, y + 2.5 * (100 - y))]) for y in (70, 85, 115, 130))
                     + A(circ(LX + F, 100, 4, "dot") + txt(LX + F, 116, "F", "lba", "middle")))

G["ccv_focus"] = svg(lens_axis() + concave(LX) + "".join(ray([(16, y), (LX, y), (LX + 60, y + 1.5 * (y - 100))]) for y in (80, 90, 110, 120))
                     + A("".join(vray([(LX, y), (LX - F, 100)]) for y in (80, 90, 110, 120)) + circ(LX - F, 100, 4, "dot") + txt(LX - F, 118, "F", "lba", "middle")))

# Object beyond 2F: u = 100, v = 66.7, image height −26.7 (real, inverted, diminished)
_u, _v = 100, 100 * F / (100 - F)
_ot, _it = (LX - _u, 60), (LX + _v, 100 + 40 * _v / _u)
_three = (ray([_ot, (LX, 60), _it]) + ray([_ot, (LX, 100), _it]) + ray([_ot, (LX, _ot[1] + (100 - _ot[1]) * _u / (_u - F)), _it]))
G["threerays"] = svg(lens_axis() + convex(LX) + focal_marks(LX, F) + obj_arrow(_ot[0], 100, _ot[1]) + txt(_ot[0], 92 - 44, "object", "lbs", "middle")
                     + A(_three + img_arrow(_it[0], 100, _it[1]) + txt(_it[0] + 6, _it[1] + 12, "image", "lbg")))
G["beyond2f"] = G["threerays"]

# Object between F and 2F: u = 60, v = 120, image height 2× (real, inverted, magnified)
_u2 = 60
_v2 = _u2 * F / (_u2 - F)
_ot2, _it2 = (LX - _u2, 70), (LX + _v2, 100 + 30 * _v2 / _u2)
G["f2f"] = svg(lens_axis() + convex(LX) + focal_marks(LX, F) + obj_arrow(_ot2[0], 100, _ot2[1]) + txt(_ot2[0] - 4, 62, "object", "lbs", "end")
               + A(ray([_ot2, (LX, 70), _it2]) + ray([_ot2, (LX, 100), _it2]) + img_arrow(_it2[0], 100, _it2[1]) + txt(_it2[0] - 6, _it2[1] - 4, "image", "lbg", "end")))

# Object inside F (drawn with f = 60 for room): u = 36 → v = −90, m = 2.5 (virtual, upright, magnified)
_F3, _u3 = 60, 36
_v3 = _u3 * _F3 / (_u3 - _F3)            # −90
_ot3 = (LX - _u3, 84)
_it3 = (LX + _v3, 100 - 16 * (-_v3) / _u3)   # (50, 60)
_s1 = (100 - 84) / _F3                        # refracted parallel ray, through F'
_s2 = (100 - 84) / _u3                        # ray through the optical centre
G["magnifier"] = svg(lens_axis() + convex(LX) + focal_marks(LX, _F3, two=False) + obj_arrow(_ot3[0], 100, _ot3[1]) + txt(_ot3[0], 118, "object", "lbs", "middle")
                     + circ(262, 128, 6, "dot") + txt(262, 148, "eye", "lbs", "middle")
                     + ray([_ot3, (LX, 84), (258, 84 + _s1 * 118)]) + ray([_ot3, (LX, 100), (224, 100 + _s2 * 84)])
                     + A(vray([(LX, 84), _it3]) + vray([(LX, 100), _it3]) + img_arrow(_it3[0], 100, _it3[1], virtual=True) + txt(_it3[0] + 6, _it3[1] - 4, "image", "lba")))

# Concave lens: u = 80, f = −40 → v = −26.7, m = 1/3
_u4 = 80
_v4 = _u4 * (-F) / (_u4 + F)         # −26.7
_ot4 = (LX - _u4, 60)
_it4 = (LX + _v4, 100 - 40 * (-_v4) / _u4)
G["ccv_image"] = svg(lens_axis() + concave(LX) + focal_marks(LX, F, two=False) + obj_arrow(_ot4[0], 100, _ot4[1]) + txt(_ot4[0], 116, "object", "lbs", "middle")
                     + ray([_ot4, (LX, 60), (LX + 60, 0)]) + ray([_ot4, (LX, 100), (230, 145)])
                     + A(vray([(LX, 60), (LX - F, 100)]) + img_arrow(_it4[0], 100, _it4[1], virtual=True) + txt(_it4[0] + 12, 128, "image", "lba", "middle")))

G["lensformula"] = svg(lens_axis() + convex(LX) + focal_marks(LX, F, labels=False) + obj_arrow(_ot[0], 100, _ot[1]) + _three + img_arrow(_it[0], 100, _it[1])
                       + dbl(_ot[0], 160, LX, 160) + txt((LX + _ot[0]) / 2, 174, "u", "lba", "middle") + dbl(LX, 160, _it[0], 160) + txt((LX + _it[0]) / 2, 174, "v", "lba", "middle")
                       + txt(LX + F, 116, "f", "lba", "middle"))

G["magnif"] = svg(lens_axis() + convex(LX) + obj_arrow(_ot2[0], 100, _ot2[1]) + ray([_ot2, (LX, 100), _it2]) + img_arrow(_it2[0], 100, _it2[1])
                  + txt(_ot2[0] - 6, 88, "hₒ", "lba", "end") + txt(_it2[0] - 6, 134, "hᵢ", "lbg", "end")
                  + dbl(_ot2[0], 30, LX, 30) + txt((LX + _ot2[0]) / 2, 24, "u", "lba", "middle") + dbl(LX, 30, _it2[0], 30) + txt((LX + _it2[0]) / 2, 24, "v", "lba", "middle"))

# Wave nature of light ---------------------------------------------------
def fringes(x, y0, y1, n):
    out = ""
    h = (y1 - y0) / n
    for i in range(n):
        out += rect(x, y0 + i * h, 14, h * 0.5, "ob")
    return out


G["young"] = svg(circ(20, 90, 6, "ob") + rect(56, 20, 6, 64, "wedge") + rect(56, 96, 6, 64, "wedge") + rect(110, 20, 6, 50, "wedge") + rect(110, 80, 6, 20, "wedge") + rect(110, 110, 6, 50, "wedge")
                 + rect(244, 16, 6, 148, "wedge") + txt(20, 112, "light", "lbs", "middle") + txt(59, 176, "single slit", "lbs keep", "middle") + txt(113, 176, "double slit", "lbs keep", "middle") + txt(247, 176, "screen", "lbs", "middle")
                 + A(fringes(226, 22, 158, 9) + txt(220, 30, "bright", "lbr", "end") + txt(220, 44, "dark", "lba", "end")))

G["dy"] = svg(rect(40, 20, 6, 50, "wedge") + rect(40, 80, 6, 20, "wedge") + rect(40, 110, 6, 50, "wedge") + rect(244, 16, 6, 148, "wedge") + fringes(226, 22, 158, 9)
              + dbl(30, 75, 30, 105) + txt(24, 94, "a", "lba", "end") + dbl(46, 150, 244, 150) + txt(145, 166, "D", "lba", "middle")
              + dbl(214, 22, 214, 37.1) + txt(208, 34, "Δy", "lba", "end"))

G["fringechange"] = svg(rect(54, 16, 6, 148, "wedge") + fringes(40, 20, 160, 8) + txt(50, 176, "before", "lbs", "middle")
                        + txt(140, 84, "D doubled", "lb", "middle") + arr(110, 96, 170, 96, "fa")
                        + A(rect(234, 16, 6, 148, "wedge") + fringes(220, 20, 160, 4) + txt(230, 176, "after", "lbs", "middle") + txt(206, 90, "Δy × 2", "lba", "end")))

# Grating: d = 2.0 µm, λ = 589 nm → θ1 = 17.1°, θ2 = 36.1°, θ3 = 62.1°
_gx, _gy = 70, 90


def order_line(theta, L=190, cls="frt"):
    t = math.radians(theta)
    return ray([(_gx, _gy), (_gx + L * math.cos(t), _gy - L * math.sin(t))], cls)


G["grating"] = svg(rect(_gx - 2, 20, 4, 140, "wedge") + ray([(10, 90), (_gx, 90)]) + txt(_gx, 176, "grating", "lbs", "middle")
                   + order_line(0) + txt(262, 86, "n = 0", "lbs", "end")
                   + A(order_line(17.1) + order_line(-17.1) + order_line(36.1, 150) + order_line(-36.1, 150)
                       + txt(258, 34, "n = 1", "lba", "end") + txt(200, 22, "n = 2", "lba") + arc(_gx, _gy, 50, 0, -17.1, "dh2") + txt(128, 84, "θ", "lba")))

G["gratingwhite"] = svg(rect(_gx - 2, 20, 4, 140, "wedge") + ray([(10, 90), (_gx, 90)], "ax") + txt(24, 82, "white", "lbs")
                        + ray([(_gx, _gy), (262, 90)], "ax") + txt(262, 104, "white", "lbs", "end")
                        + A(order_line(11.5, cls="fp") + order_line(20.5, cls="frt") + txt(262, 66, "violet", "lbp", "end") + txt(236, 16, "red", "lbr", "end")))

# Sound ------------------------------------------------------------------
G["belljar"] = svg(f'<path d="M70,150 L70,70 Q70,20 140,20 Q210,20 210,70 L210,150" class="ax"/>' + rect(50, 150, 180, 10, "wedge")
                   + circ(140, 90, 18, "ob") + line(140, 40, 140, 72, "ax") + line(210, 156, 262, 156, "ax") + txt(262, 146, "to pump", "lbs", "end")
                   + txt(140, 176, "air pumped out", "lbs keep", "middle") + A(txt(140, 130, "no sound", "lbr", "middle")))

G["soundspeed"] = svg(rect(20, 40, 70, 30, "fl") + txt(55, 60, "air", "lb", "middle") + rect(105, 40, 70, 30, "fl") + txt(140, 60, "water", "lb", "middle")
                      + rect(190, 40, 70, 30, "blk") + txt(225, 60, "steel", "lb", "middle")
                      + A(txt(55, 96, "340", "lba", "middle") + txt(140, 96, "1500", "lba", "middle") + txt(225, 96, "5000", "lba", "middle")
                          + txt(140, 124, "m s⁻¹ (about)", "lbs keep", "middle") + arr(30, 150, 250, 150, "fa") + txt(140, 170, "faster in solids", "lba", "middle")))

G["audible"] = svg(arr(16, 100, 266, 100, "ax") + txt(266, 118, "frequency", "lbs", "end") + rect(70, 82, 120, 18, "fl")
                   + txt(130, 76, "humans hear", "lbs", "middle")
                   + A(txt(70, 130, "20 Hz", "lba", "middle") + txt(190, 130, "20 kHz", "lba", "middle") + rect(190, 82, 70, 18, "fl2") + txt(226, 150, "ultrasound", "lbr", "middle")))

G["pitch"] = svg(rect(14, 20, 120, 120, "dh2") + pl(wave(14, 134, 80, 30, 60)) + rect(146, 20, 120, 120, "dh2") + pl(wave(146, 266, 80, 30, 30))
                 + txt(74, 156, "A", "lb", "middle") + txt(206, 156, "B", "lb", "middle")
                 + A(txt(206, 172, "higher pitch", "lba", "middle")))

G["loud"] = svg(rect(14, 20, 120, 120, "dh2") + pl(wave(14, 134, 80, 18, 40)) + rect(146, 20, 120, 120, "dh2") + pl(wave(146, 266, 80, 46, 40))
                + txt(74, 156, "A", "lb", "middle") + txt(206, 156, "B", "lb", "middle") + A(txt(206, 172, "louder", "lba", "middle")))


def tone(x0, x1, y0, lam):
    return [(x0 + (x1 - x0) * i / 160, y0 - 24 * math.sin(2 * math.pi * ((x1 - x0) * i / 160) / lam) - 10 * math.sin(6 * math.pi * ((x1 - x0) * i / 160) / lam)) for i in range(161)]


G["quality"] = svg(rect(14, 20, 120, 120, "dh2") + pl(wave(14, 134, 80, 30, 40)) + rect(146, 20, 120, 120, "dh2") + pl(tone(146, 266, 80, 40))
                   + txt(74, 156, "tuning fork", "lbs keep", "middle") + txt(206, 156, "violin", "lbs", "middle") + A(txt(140, 174, "same f, different shape", "lba", "middle")))

G["echo"] = svg(rect(240, 20, 16, 140, "wedge") + circ(40, 70, 10, "ob") + line(40, 80, 40, 120, "ax") + txt(40, 140, "you", "lbs", "middle")
                + arr(56, 66, 232, 66, "fa") + arr(232, 90, 56, 90, "fr") + dbl(40, 160, 240, 160) + txt(140, 176, "d", "lb", "middle")
                + A(txt(140, 116, "2d = v t", "lba", "middle")))


# ---------- cards ----------
TF = ["True", "False"]
def FR(n, d):
    return f'<span class="frac"><span>{n}</span><span>{d}</span></span>'


W1, W2, W3, W4, W5, W6, W7 = ("Wave basics", "Reflection, refraction and diffraction", "Interference and stationary waves",
                              "Light", "Lenses", "Wave nature of light", "Sound")

# (topic, question, answer, zh, fig, (qc prompt, correct, options, explanation))
CONCEPTS = [
(W1, "What does a wave transfer from one place to another?",
 "Energy. The particles of the medium only vibrate about their equilibrium positions; they do not travel along with the wave.", "波 / 能量傳遞", "energy",
 ("A wave transfers…", "energy, not matter", ["energy, not matter", "matter, not energy", "both energy and matter"], "The particles oscillate in place; only the energy moves on.")),
(W1, "In a transverse wave, how do the particles vibrate compared with the direction the wave travels?",
 "Perpendicular (at right angles) to the direction of travel. The wave has crests and troughs.", "橫波", "transverse",
 ("In a transverse wave the vibration is… to the direction of travel.", "perpendicular", ["perpendicular", "parallel", "opposite"], "Transverse: vibration ⊥ travel, e.g. waves on a rope.")),
(W1, "In a longitudinal wave, how do the particles vibrate? What are compressions and rarefactions?",
 "Parallel to the direction of travel. Compressions are regions where the particles are closer together; rarefactions are regions where they are further apart.", "縱波 / 密部 / 疏部", "longitudinal",
 ("In a longitudinal wave, a compression is where the particles are…", "closer together", ["closer together", "further apart", "not moving"], "Rarefaction = particles further apart.")),
(W1, "Is light a transverse or longitudinal wave? What about sound?",
 "Light (and all electromagnetic waves) is transverse. Sound is longitudinal.", "光是橫波，聲是縱波", "examples",
 ("Sound in air is a…", "longitudinal wave", ["longitudinal wave", "transverse wave", "electromagnetic wave"], "Air molecules vibrate back and forth along the direction the sound travels.")),
(W1, "What is the amplitude of a wave?",
 "The maximum displacement of a particle from its equilibrium (rest) position.", "振幅", "amplitude",
 ("Amplitude is measured from…", "the equilibrium position to a crest", ["the equilibrium position to a crest", "a crest to a trough", "one crest to the next"], "Crest to trough is TWICE the amplitude.")),
(W1, "What is the wavelength of a wave?",
 "The distance between two neighbouring points that are in phase, e.g. from one crest to the next crest.", "波長", "wavelength",
 ("Wavelength is read from a…", "displacement–distance graph", ["displacement–distance graph", "displacement–time graph", "speed–time graph"], "A displacement–time graph gives the period instead.")),
(W1, "What are the period and the frequency of a wave?",
 "Period T: the time for one complete oscillation. Frequency f: the number of oscillations per second (unit Hz). f = 1/T.", "週期 / 頻率", "period",
 ("If the period is 0.02 s, the frequency is…", "50 Hz", ["50 Hz", "0.02 Hz", "20 Hz"], "f = 1/T = 1/0.02 = 50 Hz.")),
(W1, "How can you tell a displacement–distance graph from a displacement–time graph, and what does each give you?",
 "Check the horizontal axis. Displacement–distance (y–x) shows the whole wave at one instant: read the wavelength λ. Displacement–time (y–t) shows one particle over time: read the period T.", "位移-距離圖 / 位移-時間圖", "dxdt",
 ("The period is read from the…", "y–t graph", ["y–t graph", "y–x graph", "either graph"], "Time on the horizontal axis → period.")),
(W1, "A transverse wave travels to the right. Point P is on a rising part of the wave, at zero displacement. Which way is P moving?",
 "Downwards. Shift the wave a little to the right: the part of the wave just to the left of P (which is lower) arrives at P, so P moves down.", "質點運動方向", "pdir",
 ("For a wave moving right, a particle on the upward slope (going right) moves…", "down", ["up", "down", "right"], "Move the wave shape slightly in its direction of travel and see where the particle goes.")),
(W1, "Which points on a wave are in phase, and which are in antiphase?",
 "Points one wavelength apart (or any whole number of wavelengths) are in phase: they move in the same way at the same time. Points half a wavelength apart are in antiphase.", "同相 / 反相", "phase",
 ("Two points half a wavelength apart are…", "in antiphase", ["in phase", "in antiphase", "always at rest"], "λ apart → in phase; λ/2 apart → antiphase.")),
(W1, "On a displacement–distance graph of a longitudinal wave (displacement to the right positive), where are the compressions?",
 "Where the graph crosses zero going DOWN. Particles just to the left are displaced right and particles just to the right are displaced left, so they crowd together there.", "縱波的密部", "comp",
 ("A compression is where the graph…", "crosses zero going down", ["crosses zero going down", "crosses zero going up", "is at a crest"], "Where it crosses zero going up is a rarefaction.")),
(W1, "When a wave passes into a different medium, which of f, v and λ stays the same?",
 "The frequency stays the same: it is set by the source. The speed and the wavelength change (v = fλ).", "頻率不變", "medium",
 ("When water waves move into shallow water, their frequency…", "stays the same", ["stays the same", "decreases", "increases"], "The source sets f; v and λ both decrease in shallow water.")),

(W2, "State the law of reflection for waves. Does reflection change the wavelength?",
 "The angle of incidence equals the angle of reflection (both measured from the normal). The speed, frequency and wavelength do not change.", "波的反射", "reflectw",
 ("After reflection, the wavelength…", "stays the same", ["stays the same", "gets shorter", "gets longer"], "Same medium → same speed, same f, same λ.")),
(W2, "Water waves pass from deep water into shallow water. What happens to their speed, wavelength and direction?",
 "Speed decreases and wavelength decreases (frequency unchanged). If they arrive at an angle, they bend towards the normal: this is refraction.", "波的折射", "refractw",
 ("In shallow water, water waves travel…", "more slowly", ["more slowly", "faster", "at the same speed"], "Shallow → slower → shorter wavelength.")),
(W2, "What is diffraction?",
 "The spreading of waves when they pass through a gap or round the edge of an obstacle. The wavelength does not change.", "衍射", "diffraction",
 ("Diffraction changes the waves'…", "direction (they spread out)", ["direction (they spread out)", "wavelength", "frequency"], "λ, f and v stay the same; only the shape of the wavefronts changes.")),
(W2, "When is diffraction most noticeable?",
 "When the gap (or obstacle) is about the same size as the wavelength, or smaller. A gap much wider than the wavelength gives only a little spreading at the edges.", "衍射最顯著的條件", "gapsize",
 ("Diffraction is greatest when the gap width is…", "about the same as λ", ["about the same as λ", "much larger than λ", "zero"], "Narrow gap or long wavelength → more spreading.")),
(W2, "Why can you hear someone round a corner but not see them?",
 "Sound has a long wavelength (about 1 m), similar to the size of a doorway, so it diffracts a lot. Light has a tiny wavelength (about 5 × 10⁻⁷ m), so it hardly diffracts.", "聲波衍射", "corner",
 ("Sound diffracts round doorways because its wavelength is…", "similar to the door width", ["similar to the door width", "much smaller than the door", "zero"], "Light's wavelength is far too small to diffract noticeably through a door.")),

(W3, "State the principle of superposition.",
 "When two or more waves meet, the resultant displacement at a point is the sum of the individual displacements (take direction into account).", "疊加原理", "superpos",
 ("Two crests of height 2 cm meet. The resultant height is…", "4 cm", ["4 cm", "2 cm", "0 cm"], "Displacements add: 2 + 2 = 4 cm. A crest and an equal trough give 0.")),
(W3, "What are coherent sources? Why are they needed for a steady interference pattern?",
 "Sources with the same frequency and a constant phase difference. Then the points of constructive and destructive interference stay in the same places.", "相干波源", "tank",
 ("Coherent sources must have the same…", "frequency", ["frequency", "amplitude", "position"], "Same frequency and a constant phase difference.")),
(W3, "In a ripple tank with two dippers, what are antinodal and nodal lines?",
 "Antinodal lines: constructive interference (crest meets crest), large vibration. Nodal lines: destructive interference (crest meets trough), the water is calm.", "波腹線 / 波節線", "tank",
 ("Along a nodal line, a crest meets a…", "trough", ["trough", "crest", "barrier"], "Crest + trough → cancel → calm water.")),
(W3, "In a two-source interference pattern, what makes the nodal lines further apart?",
 "A longer wavelength (lower frequency) or moving the sources closer together.", "干涉圖樣間距", "spacing",
 ("Moving the two sources closer together makes the lines…", "further apart", ["further apart", "closer together", "disappear"], "Fewer, more widely spaced lines.")),
(W3, "How is a stationary (standing) wave formed?",
 "Two identical waves (same speed, frequency and amplitude) travelling in opposite directions superpose, e.g. a wave and its reflection on a string.", "駐波的形成", "stat_form",
 ("A stationary wave needs two waves travelling in…", "opposite directions", ["opposite directions", "the same direction", "different media"], "Usually a wave and its own reflection.")),
(W3, "In a stationary wave, what are nodes and antinodes?",
 "Nodes: points that do not vibrate (zero amplitude). Antinodes: points with the largest amplitude, halfway between nodes.", "波節 / 波腹", "nodes",
 ("At a node, the amplitude is…", "zero", ["zero", "maximum", "half the maximum"], "Node to the next node = λ/2; node to antinode = λ/4.")),
(W3, "How is a stationary wave different from a travelling wave?",
 "It does not transfer energy along the medium. The amplitude varies with position (zero at nodes). All points between two neighbouring nodes vibrate in phase; points on either side of a node are in antiphase.", "駐波與行波", "stat_vs",
 ("Points in the same loop of a stationary wave vibrate…", "in phase", ["in phase", "in antiphase", "with the same amplitude"], "In phase, but with different amplitudes.")),
(W3, "A string of length L is fixed at both ends. What is the wavelength of the fundamental (lowest-frequency) stationary wave?",
 "λ = 2L. The fundamental has one loop: a node at each end and one antinode in the middle.", "基音", "fundamental",
 ("For the fundamental mode on a string fixed at both ends, λ =", "2L", ["2L", "L", "L/2"], "One loop is half a wavelength long.")),

(W4, "What kind of wave is light, and how fast does it travel in a vacuum?",
 "An electromagnetic wave (transverse). It can travel through a vacuum at 3.00 × 10⁸ m s⁻¹.", "光速", "lightspeed",
 ("Light can travel through a vacuum because it is…", "an electromagnetic wave", ["an electromagnetic wave", "a longitudinal wave", "a mechanical wave"], "Mechanical waves such as sound need a medium; EM waves do not.")),
(W4, "List the electromagnetic spectrum in order of increasing frequency.",
 "Radio waves, microwaves, infrared, visible light, ultraviolet, X-rays, gamma rays. Frequency increases and wavelength decreases along the list; all travel at c in a vacuum.", "電磁波譜", "emorder",
 ("Which has the highest frequency?", "gamma rays", ["gamma rays", "radio waves", "visible light"], "γ rays: highest f, shortest λ.")),
(W4, "Which part of the electromagnetic spectrum is used to sterilise water and causes sunburn?",
 "Ultraviolet (UV). Other uses: microwaves for cooking and phones, infrared for remote controls and thermal imaging, X-rays for imaging bones, gamma rays for killing cancer cells.", "紫外線", "emuv",
 ("Remote controls use…", "infrared", ["infrared", "ultraviolet", "X-rays"], "TV remotes send pulses of infrared.")),
(W4, "What is the range of wavelengths of visible light? Which colour has the longest wavelength?",
 "About 400 nm (violet) to 700 nm (red). Red has the longest wavelength and the lowest frequency.", "可見光", "visible",
 ("Which colour has the shortest wavelength?", "violet", ["violet", "red", "green"], "Violet ≈ 400 nm, red ≈ 700 nm.")),
(W4, "State the laws of reflection of light.",
 "1. The angle of incidence equals the angle of reflection. 2. The incident ray, the reflected ray and the normal are in the same plane. Angles are measured from the normal.", "反射定律", "mirrorlaw",
 ("Angles of incidence and reflection are measured from the…", "normal", ["normal", "mirror surface", "horizontal"], "The normal is the line at 90° to the mirror.")),
(W4, "Describe the image formed by a plane mirror.",
 "Virtual, upright, the same size as the object, laterally inverted, and as far behind the mirror as the object is in front.", "平面鏡成像", "mirrorimg",
 ("The image in a plane mirror is…", "virtual", ["virtual", "real", "magnified"], "No light actually reaches the image position; the rays only appear to come from it.")),
(W4, "What happens to light as it passes from air into glass at an angle?",
 "It slows down and bends towards the normal (refraction). From glass back into air it speeds up and bends away from the normal. A ray through a parallel-sided block comes out parallel to the incident ray.", "光的折射", "refract",
 ("Entering glass from air, light bends…", "towards the normal", ["towards the normal", "away from the normal", "along the surface"], "Denser medium → slower → bends towards the normal.")),
(W4, "What are the two conditions for total internal reflection?",
 "1. Light travels from a denser medium to a less dense one (e.g. glass to air). 2. The angle of incidence is greater than the critical angle. Then all the light is reflected.", "全內反射", "tir",
 ("Total internal reflection can happen when light goes from…", "glass to air", ["glass to air", "air to glass", "air to water"], "It must start in the denser medium.")),
(W4, "What is the critical angle?",
 "The angle of incidence in the denser medium for which the angle of refraction is 90° (the refracted ray grazes the surface). For glass, n = 1.5, C ≈ 42°.", "臨界角", "critical",
 ("At the critical angle, the angle of refraction is…", "90°", ["90°", "0°", "equal to C"], "Beyond C, there is no refracted ray at all.")),
(W4, "How does an optical fibre carry light?",
 "By repeated total internal reflection. The light hits the core's boundary at angles greater than the critical angle, so it stays inside even when the fibre bends. Used in endoscopes and communications.", "光導纖維", "fibre",
 ("Light stays inside an optical fibre because of…", "total internal reflection", ["total internal reflection", "diffraction", "refraction only"], "Each reflection is at an angle above the critical angle.")),
(W4, "What happens when white light passes through a prism? Which colour is bent the most?",
 "Dispersion: the white light splits into a spectrum because each colour has a different refractive index. Violet is bent (deviated) the most, red the least.", "色散", "dispersion",
 ("In a prism, the colour deviated most is…", "violet", ["violet", "red", "green"], "Glass has the largest refractive index for violet light.")),
(W4, "Why does a swimming pool look shallower than it really is?",
 "Light from the bottom bends away from the normal as it leaves the water. Your eye traces the rays back in straight lines, so the bottom appears higher (apparent depth < real depth).", "視深", "depth",
 ("Compared with the real depth, the apparent depth of a pool is…", "smaller", ["smaller", "larger", "the same"], "Refraction at the surface makes objects under water look nearer.")),

(W5, "What is the principal focus (focal point) of a convex lens?",
 "The point on the principal axis where rays parallel to the axis meet after passing through the lens. The focal length f is its distance from the lens. A convex lens is converging.", "凸透鏡焦點", "cvx_focus",
 ("A convex lens makes parallel rays…", "converge", ["converge", "diverge", "go straight on"], "They meet at the principal focus F.")),
(W5, "What is the principal focus of a concave lens?",
 "The point from which rays parallel to the axis appear to come after passing through the lens. It is a virtual focus. A concave lens is diverging.", "凹透鏡焦點", "ccv_focus",
 ("The focus of a concave lens is…", "virtual", ["virtual", "real", "at infinity"], "The rays only appear to come from it; trace them back with dotted lines.")),
(W5, "Which three rays are used to draw a ray diagram for a convex lens?",
 "1. A ray parallel to the axis passes through F on the other side. 2. A ray through the optical centre goes straight on. 3. A ray through F on the near side comes out parallel to the axis.", "三條特殊光線", "threerays",
 ("A ray through the optical centre of a lens…", "goes straight on", ["goes straight on", "bends towards F", "comes out parallel"], "It is not deviated (for a thin lens).")),
(W5, "An object is further than 2F from a convex lens. Describe the image. What device uses this?",
 "Real, inverted, diminished, formed between F and 2F on the other side. Used in a camera and the eye.", "物距大於2F", "beyond2f",
 ("With the object beyond 2F, the image is…", "diminished", ["diminished", "magnified", "the same size"], "Real and inverted, between F and 2F.")),
(W5, "An object is between F and 2F from a convex lens. Describe the image. What device uses this?",
 "Real, inverted, magnified, formed beyond 2F on the other side. Used in a projector.", "物距在F與2F之間", "f2f",
 ("With the object between F and 2F, the image forms…", "beyond 2F", ["beyond 2F", "between F and 2F", "on the same side"], "Real, inverted and magnified.")),
(W5, "An object is inside F (closer than the focal length) of a convex lens. Describe the image.",
 "Virtual, upright, magnified, on the same side as the object. This is how a magnifying glass works.", "放大鏡", "magnifier",
 ("A magnifying glass forms an image that is…", "virtual and upright", ["virtual and upright", "real and inverted", "real and upright"], "The object must be closer than F.")),
(W5, "Describe the image formed by a concave lens.",
 "Always virtual, upright and diminished, on the same side as the object, between F and the lens, wherever the object is.", "凹透鏡成像", "ccv_image",
 ("A concave lens always forms an image that is…", "virtual and diminished", ["virtual and diminished", "real and inverted", "virtual and magnified"], "Used to correct short sight.")),

(W6, "What does Young's double-slit experiment show, and what do you see on the screen?",
 "Light behaves as a wave: the light from the two slits interferes. You see equally spaced bright and dark fringes. Bright: constructive interference; dark: destructive.", "楊氏雙縫實驗", "young",
 ("The bright fringes are caused by…", "constructive interference", ["constructive interference", "destructive interference", "reflection"], "Path difference = whole number of wavelengths.")),
(W6, "In a double-slit experiment, how can you make the fringes wider apart?",
 "Use light of longer wavelength (e.g. red instead of blue), move the screen further away (larger D), or use slits closer together (smaller a).", "條紋間距", "fringechange",
 ("Changing from blue light to red light makes the fringes…", "further apart", ["further apart", "closer together", "unchanged"], "Δy = λD/a, and red has the longer λ.")),
(W6, "Why does a diffraction grating give sharper, brighter lines than a double slit?",
 "It has many slits. The light from all of them adds up only in a few exact directions (d sin θ = nλ), giving sharp, bright lines with darkness in between.", "衍射光柵", "grating",
 ("The straight-through line from a grating is called the…", "zero order", ["zero order", "first order", "central slit"], "n = 0 at θ = 0.")),
(W6, "White light passes through a diffraction grating. What do you see, and which colour is deviated most?",
 "A white central line (n = 0) with a spectrum on each side. Red is deviated most (longest λ, so the largest θ). This is the opposite of a prism, where violet is deviated most.", "光柵光譜", "gratingwhite",
 ("In a grating spectrum, the colour deviated most is…", "red", ["red", "violet", "they are equal"], "d sin θ = nλ: larger λ → larger θ.")),

(W7, "Why can't sound travel through a vacuum?",
 "Sound is a mechanical, longitudinal wave: it needs particles of a medium to vibrate. In a bell-jar experiment, the sound fades as the air is pumped out.", "聲音需要介質", "belljar",
 ("As air is pumped out of the bell jar, the ringing…", "becomes fainter", ["becomes fainter", "becomes louder", "stays the same"], "With no air, there is nothing to carry the vibrations.")),
(W7, "In which state of matter does sound travel fastest?",
 "Solids. Roughly: air 340 m s⁻¹, water 1500 m s⁻¹, steel 5000 m s⁻¹.", "聲速", "soundspeed",
 ("The speed of sound in air is about…", "340 m s⁻¹", ["340 m s⁻¹", "3 × 10⁸ m s⁻¹", "1500 m s⁻¹"], "Light is about a million times faster.")),
(W7, "What is the range of human hearing? What is ultrasound used for?",
 "About 20 Hz to 20 kHz. Ultrasound has frequencies above 20 kHz. Uses: medical scans of babies, sonar to measure sea depth, cleaning jewellery.", "可聽範圍 / 超聲波", "audible",
 ("Ultrasound has a frequency…", "above 20 kHz", ["above 20 kHz", "below 20 Hz", "between 20 Hz and 20 kHz"], "Too high for humans to hear.")),
(W7, "What property of a sound wave decides its pitch? What decides its loudness?",
 "Pitch depends on the frequency (higher f → higher pitch). Loudness depends on the amplitude (larger amplitude → louder).", "音調 / 響度", "pitch",
 ("A larger amplitude makes a sound…", "louder", ["louder", "higher in pitch", "faster"], "Amplitude → loudness; frequency → pitch.")),
(W7, "Two notes have the same pitch and loudness, but sound different (e.g. a violin and a tuning fork). Why?",
 "They have a different quality (timbre) because their waveforms have different shapes. Same frequency and amplitude, different shape.", "音色", "quality",
 ("The quality (timbre) of a note depends on its…", "waveform", ["waveform", "frequency", "amplitude"], "A tuning fork gives a pure sine wave; instruments add other frequencies.")),
(W7, "You clap 85 m from a cliff and hear the echo 0.50 s later. How do you find the speed of sound?",
 "The sound travels to the cliff and back: distance = 2 × 85 = 170 m. v = 170 ÷ 0.50 = 340 m s⁻¹.", "回聲", "echo",
 ("For an echo, the distance the sound travels is…", "twice the distance to the wall", ["twice the distance to the wall", "the distance to the wall", "half the distance to the wall"], "There and back: 2d = vt.")),
]

# (topic, question, formula_html, formula_text, given, symbols, answer, zh, fig, quick check)
FORMULAS = [
(W1, "Write the wave equation, and the link between frequency and period.",
 f"v = fλ,&nbsp;&nbsp; f = {FR('1', 'T')}", "v = fλ, f = 1/T", False,
 [("v", "wave speed", "m s⁻¹"), ("f", "frequency", "Hz"), ("λ", "wavelength", "m"), ("T", "period", "s")],
 "Read λ from a displacement–distance graph and T from a displacement–time graph. f does not change when a wave enters a new medium.", "波動方程", "vflambda",
 ("A wave has f = 400 Hz and λ = 0.85 m. Its speed is…", "340 m s⁻¹", ["340 m s⁻¹", "470 m s⁻¹", "0.0021 m s⁻¹"], "v = fλ = 400 × 0.85 = 340 m s⁻¹.")),
(W3, "Write the path-difference conditions for constructive and destructive interference (sources in phase).",
 "constructive: path difference = nλ<br>destructive: path difference = (n + ½)λ", "constructive: nλ; destructive: (n + ½)λ", False,
 [("path difference", "S₂P − S₁P", "m"), ("n", "0, 1, 2, …", "(no unit)"), ("λ", "wavelength", "m")],
 "Work out path difference ÷ λ: a whole number → loud/bright; a half number → quiet/dark. If the sources are in antiphase, the conditions swap.", "程差", "pathdiff",
 ("Path difference = 1.5λ, sources in phase. The point is…", "quiet (destructive)", ["quiet (destructive)", "loud (constructive)", "neither"], "1.5 is a half number → destructive.")),
(W3, "Write the distance between neighbouring nodes of a stationary wave.",
 f"distance between adjacent nodes = {FR('λ', '2')}", "node to node = λ/2", False,
 [("λ", "wavelength of the travelling waves", "m")],
 "Count the loops: L = (number of loops) × λ/2. Node to the nearest antinode = λ/4.", "相鄰波節距離", "nodespace",
 ("A 1.2 m string shows 3 loops. The wavelength is…", "0.80 m", ["0.80 m", "0.40 m", "1.2 m"], "3 × λ/2 = 1.2 m → λ = 0.80 m.")),
(W4, "Write Snell's law for light entering a medium from air (vacuum).",
 f"n = {FR('sin θ<sub>1</sub>', 'sin θ<sub>2</sub>')} = {FR('c', 'v')}", "n = sin θ₁ / sin θ₂ = c / v", False,
 [("n", "refractive index of the medium", "(no unit)"), ("θ₁", "angle in air, from the normal", "°"), ("θ₂", "angle in the medium, from the normal", "°"), ("c, v", "speed of light in vacuum and in the medium", "m s⁻¹")],
 "Measure angles from the normal. The bigger angle is in air, so n > 1. Between two media: n₁ sin θ₁ = n₂ sin θ₂.", "斯涅耳定律 / 折射率", "snell",
 ("Light travels at 2.0 × 10⁸ m s⁻¹ in a glass. Its refractive index is…", "1.5", ["1.5", "0.67", "2.0"], "n = c/v = 3.0 × 10⁸ ÷ 2.0 × 10⁸ = 1.5.")),
(W4, "Write the formula linking the critical angle and the refractive index.",
 f"sin C = {FR('1', 'n')}", "sin C = 1/n", False,
 [("C", "critical angle (in the denser medium)", "°"), ("n", "refractive index of the denser medium", "(no unit)")],
 "Larger n → smaller C. Total internal reflection needs light going from dense to less dense AND angle of incidence > C.", "臨界角公式", "critical",
 ("For glass with n = 1.5, the critical angle is about…", "42°", ["42°", "48°", "56°"], "sin C = 1/1.5 = 0.667 → C = 41.8°.")),
(W5, "Write the lens formula. What is the HKDSE sign convention?",
 f"{FR('1', 'u')} + {FR('1', 'v')} = {FR('1', 'f')}", "1/u + 1/v = 1/f", True,
 [("u", "object distance", "m"), ("v", "image distance", "m"), ("f", "focal length", "m")],
 "Real is positive: real object and image distances are +, virtual image distances are −. Convex lens: f > 0; concave lens: f < 0. Don't forget the final reciprocal.", "透鏡公式", "lensformula",
 ("You find v = −24 cm. The image is…", "virtual", ["virtual", "real", "inverted"], "Negative v → virtual, on the same side as the object, upright.")),
(W5, "Write the formula for linear magnification.",
 f"m = {FR('image height', 'object height')} = {FR('v', 'u')}", "m = image height / object height = v / u", False,
 [("m", "linear magnification", "(no unit)"), ("v, u", "image and object distances (use their sizes)", "m")],
 "Use the sizes of u and v (ignore the minus sign of a virtual image). m > 1: magnified; m < 1: diminished.", "放大率", "magnif",
 ("u = 15 cm, v = 30 cm. The magnification is…", "2", ["2", "0.5", "45"], "m = v/u = 30/15 = 2.")),
(W6, "Write the formula for the fringe separation in Young's double-slit experiment.",
 f"Δy = {FR('λD', 'a')}", "Δy = λD/a", True,
 [("Δy", "fringe separation (neighbouring bright fringes)", "m"), ("λ", "wavelength", "m"), ("D", "slit-to-screen distance", "m"), ("a", "slit separation", "m")],
 "D is large (about 1–2 m), a is tiny (about 0.1–1 mm). From the 1st to the 11th bright fringe there are 10 spacings.", "條紋間距公式", "dy",
 ("If the slit separation a is halved, the fringe separation…", "doubles", ["doubles", "halves", "stays the same"], "Δy ∝ 1/a.")),
(W6, "Write the diffraction grating equation.",
 "d sin θ = nλ", "d sin θ = nλ", True,
 [("d", "grating spacing (between neighbouring slits)", "m"), ("θ", "angle of the nth-order line from the straight-through direction", "°"), ("n", "order (0, 1, 2, …)", "(no unit)"), ("λ", "wavelength", "m")],
 "For N lines per mm, d = 1/N mm. The highest order has n ≤ d/λ (round down). Total number of lines = 2n_max + 1.", "光柵方程", "grating",
 ("A grating has 500 lines per mm. Its spacing d is…", "2.0 × 10⁻⁶ m", ["2.0 × 10⁻⁶ m", "5.0 × 10⁻⁴ m", "2.0 × 10⁻³ m"], "d = 1 mm ÷ 500 = 0.002 mm = 2.0 × 10⁻⁶ m.")),
]

ORDER = [W1, W2, W3, W4, W5, W6, W7]


def build():
    cards = []
    items = [("c", c) for c in CONCEPTS] + [("f", f) for f in FORMULAS]
    items.sort(key=lambda it: ORDER.index(it[1][0]))  # stable: concepts first within each topic, then formulas
    for n, (kind, c) in enumerate(items, start=1):
        cid = f"wave-{n:03d}"
        if kind == "c":
            topic, q, a, zh, fig, (qp, qa, qo, qe) = c
            card = {"id": cid, "unit": "Wave Motion", "topic": topic, "kind": "concept", "question": q, "answer": a, "term_zh": zh, "svg": G[fig]}
        else:
            topic, q, fh, ft, given, syms, a, zh, fig, (qp, qa, qo, qe) = c
            card = {"id": cid, "unit": "Wave Motion", "topic": topic, "kind": "formula", "question": q, "answer": a, "term_zh": zh, "svg": G[fig],
                    "formula_html": fh, "formula_text": ft, "given_on_formula_sheet": given,
                    "symbols": [{"symbol": s, "meaning": m, "unit": u} for s, m, u in syms]}
        assert qa in qo, (cid, qa, qo)
        card["quick_check"] = {"prompt": qp, "options": qo, "answer": qa, "explanation": qe}
        cards.append(card)
    return cards


if __name__ == "__main__":
    cards = build()
    out = pathlib.Path(__file__).resolve().parent.parent / "content-src" / "wave-cards.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(cards, ensure_ascii=False, indent=1), encoding="utf-8")
    from collections import Counter
    print(len(cards), "cards;", Counter(c["topic"] for c in cards), "formula:", sum(c["kind"] == "formula" for c in cards))
