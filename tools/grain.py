"""Generate an original tile of paper grain with NumPy and Pillow."""
from PIL import Image, ImageDraw
import numpy as np

rng = np.random.default_rng(12)
size = 768
grain = np.zeros((size,size))
for scale, strength in [(1,21),(2,13),(4,8),(10,5),(24,3),(64,5)]:
    layer = rng.normal(0,strength,(size//scale,size//scale)).astype('f')
    grain += np.asarray(Image.fromarray(layer).resize((size,size), Image.Resampling.BICUBIC))
tile = Image.fromarray(np.clip(128+grain,0,255).astype('uint8'))
draw = ImageDraw.Draw(tile)
for _ in range(3700):
    x,y = rng.integers(0,size,2)
    dx,dy = rng.normal(0,[5,2])
    draw.line((x,y,x+dx*.4,y+dy*.6+1,x+dx,y+dy),int(rng.choice([60,185])))
tile.save('assets/grain.webp',quality=82)
