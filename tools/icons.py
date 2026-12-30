"""Build original, single-colour, resolution-independent pictograms. Requires fontTools."""
from math import sin,cos,pi
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
import json
from pathlib import Path
names='gear info orbit glint close times ring lamp empty map hazard bolt vent go next previous check play rewind triangle diamond plus star nut up down right trimL trimR spin dash grip output charge'.split()
def make(name):
 p=TTGlyphPen(None)
 def shape(points,hole=False):
  pts=[(round(x*10),round(850-y*10)) for x,y in points]
  if (sum(a*d-b*c for (a,b),(c,d) in zip(pts,pts[1:]+pts[:1]))>0)!=hole:pts.reverse()
  p.moveTo(pts[0])
  for v in pts[1:]:p.lineTo(v)
  p.closePath()
 def disk(x,y,r,hole=False,n=36):
  shape([(x+r*sin(2*pi*j/n),y-r*cos(2*pi*j/n)) for j in range(n)],hole)
 def spin(x,y,a):return (50+(x-50)*cos(a)-(y-50)*sin(a),50+(x-50)*sin(a)+(y-50)*cos(a))
 def turn(points,a=0):shape([spin(x,y,a) for x,y in points])
 if name=='gear':
  shape([spin(50,50-r,(i+k)*pi/4) for i in range(8) for k,r in [(-.32,36),(-.21,48),(.21,48),(.32,36)]])
  disk(50,50,21,True,8);disk(50,50,10,False,8)
 if name in ('info','ring','orbit','lamp','nut'):
  disk(50,50,43,False,6 if name=='nut' else 36)
  if name!='lamp':disk(50,50,33 if name!='nut' else 12,True)
  if name=='info':shape([(46,42),(62,42),(54,73),(38,73)]);disk(57,29,8)
  if name=='orbit':disk(50,50,22);turn([(0,46),(99,46),(99,54),(0,54)],-.49)
 if name in ('glint','star'):
  n=4 if name=='glint' else 5
  shape([spin(50,3 if i%2==0 else (35 if n==4 else 26),i*pi/n) for i in range(n*2)])
 if name in ('close','times','plus'):
  turn([(40,9),(60,9),(60,40),(91,40),(91,60),(60,60),(60,91),(40,91),(40,60),(9,60),(9,40),(40,40)],0 if name=='plus' else pi/4)
 if name in ('diamond','empty','map'):
  disk(50,50,48,False,4)
  if name!='diamond':disk(50,50,32,True,4)
  if name=='map':disk(50,50,16,False,4)
 if name=='hazard':
  shape([(42,9),(58,9),(98,82),(90,91),(10,91),(2,82)])
  shape([(42,34),(58,34),(55,61),(45,61)],True);disk(50,74,6,True)
 if name in ('bolt','charge'):shape([(46,4),(88,4),(57,38),(86,38),(21,97),(39,55),(10,55)])
 if name in ('go','next','previous','vent'):
  for i in range(1):
   turn([(22,12),(50,12),(82,50),(50,88),(22,88),(52,50)],pi if name=='previous' else pi/2 if name=='vent' else 0)
   if name=='vent':turn([(26,10),(74,10),(62,26),(38,26)])
 if name=='check':shape([(3,49),(22,36),(40,60),(81,10),(98,22),(40,92)])
 if name in ('triangle','play','rewind'):turn([(50,6),(94,89),(6,89)],{'triangle':0,'play':pi/2,'rewind':-pi/2}[name])
 if name in ('up','down','right','output'):
  turn([(6,40),(54,40),(54,11),(97,50),(54,89),(54,60),(6,60)],{'up':-pi/2,'down':pi/2}.get(name,0))
 if name in ('trimL','trimR','spin'):
  def pt(i,r):return spin(50,50-r,i*.12-.26)
  pts=[pt(i,38) for i in range(40)]+[pt(i,22) for i in reversed(range(40))]
  for a in [pts,[(18,68),(36,36),(0,38)]]:shape([(100-x if name=='trimL' else x,y) for x,y in a])
 if name in ('dash','grip'):
  for y in ([50] if name=='dash' else [35,65]):shape([(6,y-9),(94,y-9),(94,y+9),(6,y+9)])
 return p.glyph()
fb=FontBuilder(1000,isTTF=True)
glyphs={k:make(k) for k in ['.notdef']+names}
fb.setupGlyphOrder(list(glyphs));fb.setupCharacterMap({0xe101+i:n for i,n in enumerate(names)})
fb.setupGlyf(glyphs);fb.setupHorizontalMetrics({n:(1000,getattr(g,'xMin',0)) for n,g in glyphs.items()})
fb.setupHorizontalHeader(ascent=880,descent=-120);fb.setupNameTable({'familyName':'Orbit Marks','styleName':'Regular'})
fb.setupOS2(sTypoAscender=880,sTypoDescender=-120,usWinAscent=880,usWinDescent=120)
fb.setupPost();fb.font.flavor='woff';fb.save('docs/lib/orbit.woff')
Path('tools/icons.json').write_text(json.dumps({n:hex(0xe101+i) for i,n in enumerate(names)},indent=2)+'\n')
