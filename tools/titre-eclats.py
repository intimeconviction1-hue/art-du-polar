"""Découpe « L'ART DU POLAR » en éclats (contours de la police + Voronoï) -> src/data/eclats.json"""
import json, random, sys
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen
from shapely.geometry import Polygon, MultiPoint, box
from shapely.ops import voronoi_diagram, unary_union
from shapely import affinity
F = TTFont('node_modules/@fontsource/dela-gothic-one/files/dela-gothic-one-latin-400-normal.woff2')
GS, CMAP, UPM = F.getGlyphSet(), F.getBestCmap(), F['head'].unitsPerEm
def contours(ch, n=7):
    pen = DecomposingRecordingPen(GS); GS[CMAP[ord(ch)]].draw(pen)
    out, cur = [], []
    for op, a in pen.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'curveTo':
            p0, (p1, p2, p3) = cur[-1], a
            for i in range(1, n + 1):
                t = i / n; u = 1 - t
                cur.append(tuple(u**3*p0[k] + 3*u*u*t*p1[k] + 3*u*t*t*p2[k] + t**3*p3[k] for k in (0, 1)))
        elif op == 'qCurveTo':
            pts = [cur[-1], *a]; on = [pts[0]]
            seq = []
            for i in range(1, len(pts) - 1):
                end = pts[i+1] if i == len(pts) - 2 else ((pts[i][0]+pts[i+1][0])/2, (pts[i][1]+pts[i+1][1])/2)
                seq.append((pts[i], end))
            for c, e in seq:
                s = cur[-1]
                for i in range(1, n + 1):
                    t = i / n; u = 1 - t
                    cur.append(tuple(u*u*s[k] + 2*u*t*c[k] + t*t*e[k] for k in (0, 1)))
        elif op in ('closePath', 'endPath'):
            if len(cur) > 2: out.append(cur)
            cur = []
    return out
def glyph(ch):
    shape = None
    for c in sorted((Polygon(c).buffer(0) for c in contours(ch)), key=lambda p: -p.area):
        shape = c if shape is None else shape.symmetric_difference(c)
    return shape
def line(txt, track=18):
    x, parts = 0, []
    for ch in txt:
        g = CMAP[ord(ch)]
        if ch != ' ': parts.append(affinity.translate(glyph(ch), x))
        x += F['hmtx'][g][0] * (.62 if ch == ' ' else 1) + track
    return unary_union(parts)
def block(lines, lead, width, haut=1):
    ys, geo, y = 0, [], 0
    for t in lines:
        g = line(t); a = g.bounds; s = width / (a[2] - a[0])
        g = affinity.scale(affinity.translate(g, -a[0], -a[1]), s, s * haut, origin=(0, 0))
        h = g.bounds[3]; geo.append(affinity.translate(g, -width/2, y - h)); y -= h + lead
    u = unary_union(geo); b = u.bounds
    return affinity.translate(u, 0, -(b[1] + b[3]) / 2)
def shards(geo, n, seed):
    random.seed(seed); b = geo.bounds; W, H = b[2]-b[0], b[3]-b[1]
    pts = []
    while len(pts) < n:
        p = (b[0] + random.random()*W, b[1] + random.random()*H)
        if all((p[0]-q[0])**2 + (p[1]-q[1])**2 > (W*H/n)*.35 for q in pts): pts.append(p)
    cells = voronoi_diagram(MultiPoint(pts), envelope=box(*b).buffer(W))
    res = []
    for c in cells.geoms:
        inter = geo.intersection(c)
        for p in getattr(inter, 'geoms', [inter]):
            if p.geom_type != 'Polygon' or p.area < W*H*2e-5: continue
            p = p.simplify(W*.0006)
            r = lambda ring: [[round(x, 4), round(y, 4)] for x, y in list(ring.coords)[:-1]]
            res.append({'o': r(p.exterior), 'h': [r(i) for i in p.interiors], 'c': [round(p.centroid.x, 4), round(p.centroid.y, 4)]})
    return {'w': W, 'h': H, 'eclats': res}
data = {'paysage': shards(block(["L'ART DU", "POLAR"], .05, 2), 30, 11), 'portrait': shards(block(["L'ART DU", "POLAR"], .07, 2, 1.5), 30, 5)}
json.dump(data, open('src/data/eclats.json', 'w'), separators=(',', ':'))
for k, v in data.items(): print(k, round(v['w'], 2), 'x', round(v['h'], 2), len(v['eclats']), 'éclats')
if len(sys.argv) > 1:
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (1500, 900), '#0b1a1f'); d = ImageDraw.Draw(im)
    for k, ox in (('paysage', 420), ('portrait', 1130)):
        for i, s in enumerate(data[k]['eclats']):
            T = lambda r: [(ox + x*330, 450 - y*330) for x, y in r]
            d.polygon(T(s['o']), fill=('#f2c230', '#ffd95e', '#d9a51d')[i % 3])
            for h in s['h']: d.polygon(T(h), fill='#0b1a1f')
    im.save(sys.argv[1])
