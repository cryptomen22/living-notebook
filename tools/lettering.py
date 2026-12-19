"""Build our small English cover typeface. Requires fontTools, numpy and shapely."""
import numpy as np
from shapely.geometry import Point, LineString
from shapely.ops import unary_union
from fontTools.svgLib.path import parse_path
from fontTools.pens.basePen import BasePen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.fontBuilder import FontBuilder
from fontTools.agl import UV2AGL

# Centreline paths in pen coordinates, before applying the slant.
oval = 'M28 -27 C26 -42 2 -26 4 -6 C6 7 24 -4 29 -28 '
letters = {
' ': (24,''),
'a': (38, oval+'M29 -30 Q24 16 38 -11'),
'g': (37, oval+'M29 -31 C25 2 35 41 17 39 C4 36 25 9 37 -11'),
'o': (33,'M23 -30 C9 -37 -1 -8 7 -2 C18 6 31 -17 24 -29 C17 -38 16 -11 33 -20'),
'e': (29,'M0 -11 C27 -18 20 -39 10 -29 C-5 -12 9 16 29 -11'),
'i': (19,'M0 -11 Q6 -21 8 -30 Q4 21 19 -11 M8 -46 l1 -2'),
'n': (42,'M0 -11 Q7 -24 8 -31 L6 -2 C20 -42 31 -38 29 -21 Q26 16 42 -11'),
'u': (41,'M0 -11 Q6 -23 7 -30 C-1 19 22 2 29 -30 Q24 18 41 -11'),
'v': (33,'M0 -11 Q7 -21 7 -31 Q8 -14 15 -1 C22 -13 29 -30 23 -31 Q20 -22 33 -21'),
's': (29,'M0 -11 Q8 -24 9 -31 C5 -21 30 -10 14 -1 C2 5 0 -8 11 -7 Q21 -4 29 -11'),
'r': (31,'M0 -11 C12 -34 5 -38 5 -29 Q7 -22 19 -24 Q12 17 31 -11'),
't': (27,'M0 -11 Q9 -29 11 -49 Q3 27 27 -11 M-3 -32 Q10 -34 26 -34'),
'y': (39,'M0 -11 Q5 -21 7 -30 C0 15 23 7 29 -30 C27 0 36 42 17 39 C3 35 26 6 39 -11'),
'b': (35,'M0 -11 C22 -68 12 -93 6 -54 C-1 9 14 10 23 -9 C33 -31 16 -37 19 -26 Q22 -17 35 -22'),
'k': (38,'M0 -11 C22 -78 7 -93 6 -47 L6 -1 C22 -50 44 -30 11 -17 Q26 12 38 -11'),
'l': (23,'M0 -11 C22 -59 10 -85 6 -55 Q-2 25 23 -11'),
'd': (41,oval+'M29 -28 C49 -90 27 -76 28 -28 Q24 20 41 -11'),
'c': (30,'M21 -24 C21 -42 2 -29 5 -9 Q10 11 30 -11'),
'h': (41,'M0 -11 C22 -78 7 -93 6 -47 L6 -1 C20 -42 31 -38 29 -21 Q26 16 41 -11'),
'p': (37,'M0 -11 L8 -32 L8 30 M8 -10 C23 -52 36 -24 24 -6 Q17 4 13 -6 Q20 1 37 -11'),
'x': (35,'M0 -11 Q12 -53 19 -12 Q25 9 35 -11 M5 0 L28 -31'),
'L': (61,'M28 -61 C26 -83 8 -75 13 -39 C17 -11 15 12 -1 11 C-16 10 -11 -13 13 -7 C28 -5 48 10 61 -11'),
'N': (58,'M-4 3 Q10 2 10 -69 L43 -2 Q37 -58 50 -79'),
'T': (47,'M-6 -51 C-17 -69 24 -70 54 -69 M21 -66 Q20 -28 24 1'),
'C': (54,'M36 -54 C39 -83 2 -68 5 -25 Q10 20 54 -11'),
'M': (72,'M-5 3 Q2 3 10 -65 L33 -18 L55 -65 Q51 23 72 -11'),
'W': (80,'M-6 -52 Q11 -91 12 -51 L18 -2 L39 -43 L55 -1 Q75 -44 65 -68'),
'Q': (67,'M38 -61 C18 -79 -1 -39 8 -13 C20 19 67 -10 53 -54 Q45 -74 28 -64 M22 -10 Q30 -15 46 6 Q59 23 70 12'),
'G': (61,'M42 -52 C45 -88 -4 -60 7 -15 Q17 20 47 -29 L48 -3 M31 -26 L57 -29'),
'S': (51,'M33 -55 C42 -79 -7 -72 15 -46 C22 -37 53 -22 39 -7 C27 7 -11 1 2 -17 Q6 -22 12 -19'),
'A': (62,'M-8 3 Q3 5 26 -65 Q46 22 62 -11 M1 -23 L49 -25'),
'P': (53,'M-6 -51 C-4 -72 36 -82 42 -57 Q47 -33 15 -29 M11 -60 L14 0'),
'1': (33,'M-1 -51 L13 -65 L16 -1 M6 -1 L27 -1'),
'2': (44,'M3 -46 C-1 -75 37 -71 32 -45 Q30 -28 4 -1 Q19 -6 40 -2')
}

class Stroke(BasePen):
    def __init__(self):
        super().__init__(None)
        self.parts = []
    def _moveTo(self,p):
        self.points = [p]
    def _lineTo(self,p):
        self.points.append(p)
    def _curveToOne(self,b,c,d):
        a,b,c,d = np.array([self.points[-1],b,c,d])
        for t in np.linspace(0,1,32)[1:]:
            s = 1-t
            self.points.append(s**3*a+3*t*s*s*b+3*t*t*s*c+t**3*d)
    def _endPath(self):
        xy = np.array(self.points) @ [[1,0],[-.49,-1]]
        path = LineString(xy)
        # Slightly heavier downstrokes like a flexible pen.
        for t in np.linspace(0,path.length,int(path.length*2)+2):
            x,y = path.interpolate(t).coords[0]
            dy = path.interpolate(t+2).y-path.interpolate(max(0,t-2)).y
            radius = 1.54-.21*dy+.12*np.sin(t*.24)
            self.parts.append(Point(x,y).buffer(radius,quad_segs=5))
    def glyph(self):
        pen = TTGlyphPen(None)
        shape = unary_union(self.parts).simplify(.075)
        for part in getattr(shape,'geoms',[shape]):
            for ring in [part.exterior,*part.interiors]:
                pts = np.rint(np.array(ring.coords)*10).astype(int)
                pen.moveTo(tuple(pts[0]))
                for p in pts[1:-1]:
                    pen.lineTo(tuple(p))
                pen.closePath()
        return pen.glyph()

font = FontBuilder(1000,isTTF=True)
glyphs = {'.notdef':TTGlyphPen(None).glyph()}
metrics = {'.notdef':(400,0)}
cmap = {}
for char,(width,svg) in letters.items():
    name = cmap[ord(char)] = UV2AGL[ord(char)]
    pen = Stroke()
    parse_path(svg,pen)
    glyphs[name] = g = pen.glyph()
    metrics[name] = (width*10,min((p[0] for p in g.coordinates),default=0))
font.setupGlyphOrder(list(glyphs))
font.setupCharacterMap(cmap)
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=820,descent=-420)
font.setupNameTable(dict(familyName='Notebook Ink',styleName='Regular'))
font.setupOS2(sTypoAscender=820,sTypoDescender=-420,usWinAscent=820,usWinDescent=420)
font.setupPost()
font.save('assets/ink.ttf')
