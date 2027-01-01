"""Puts the pictures of the running goat in a row, for the loading screen. In: a file with what tools/goat.html gives. Out: loading/goat.webp."""
import base64, io, json, sys
from PIL import Image
run = json.load(open(sys.argv[1])); pictures = [Image.open(io.BytesIO(base64.b64decode(p.split(',')[1]))).convert('RGBA') for p in run['out']]; w, h = pictures[0].size
row = Image.new('RGBA', (w * len(pictures), h))
for i, p in enumerate(pictures): row.paste(p, (i * w, 0))
row.save(sys.argv[2], quality=82, method=6, alpha_quality=90); print(row.size, 'a stride takes', round(run['stride'], 3))
