# Cuts the heading outlines used for the 3D letters out of Mona Sans (wide, bold) into src/world/letters.json.
# Only needed if the heading font or weight changes. Needs: pip install fonttools brotli skia-pathops
import json, glob
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.ttLib.removeOverlaps import removeOverlaps

src = glob.glob('node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2')[0]
font = instantiateVariableFont(TTFont(src), {'wdth': 125, 'wght': 700})
removeOverlaps(font)  # the strokes of one letter may cross in a variable font; solid shapes need one clean outline
shapes, names, out = font.getGlyphSet(), font.getBestCmap(), {}
for ch in [chr(i) for i in range(32, 127)] + list('’‘“”–—·é'):
    pen = SVGPathPen(shapes, ntos=lambda v: str(round(v)))
    shapes[names[ord(ch)]].draw(pen)
    out[ch] = [round(shapes[names[ord(ch)]].width), pen.getCommands()]
json.dump({'em': font['head'].unitsPerEm, 'glyphs': out}, open('src/world/letters.json', 'w'))
