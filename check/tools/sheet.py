# sheet.py <filmstrip dir> <step index> [<step index> ...] -> <dir>/sheet-<i>.png: the step's frames in a grid (for review)
import sys, json, os
from PIL import Image, ImageDraw
d = sys.argv[1]; data = json.load(open(os.path.join(d, 'filmstrip.json')))
for a in sys.argv[2:]:
    i = int(a); st = data['steps'][i]; fr = st['frames']
    ims = [Image.open(os.path.join(d, f['f'])).convert('RGB') for f in fr]
    w = 440; ims = [im.resize((w, int(im.height * w / im.width))) for im in ims]
    h = ims[0].height; cols = 4; rows = (len(ims) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * w, rows * (h + 18)), 'white'); dr = ImageDraw.Draw(sheet)
    for k, (im, f) in enumerate(zip(ims, fr)):
        x, y = (k % cols) * w, (k // cols) * (h + 18); sheet.paste(im, (x, y + 18)); dr.text((x + 4, y + 3), 'rest' if f.get('rest') else f"{f['ms']} ms", fill='black')
    sheet.save(os.path.join(d, f'sheet-{i}.png'))
