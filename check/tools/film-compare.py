# film-compare.py <old dir> <new dir> <out dir>: animated GIFs of both filmstrips (real timing) and, per step, a strip
# of evenly spaced frames: old above, new below. For review pages.
import sys, json, os
from PIL import Image, ImageDraw
old_d, new_d, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
def load(d): return json.load(open(os.path.join(d, 'filmstrip.json')))
def frames(d, st, w):
    out = []
    for f in st['frames']:
        im = Image.open(os.path.join(d, f['f'])).convert('RGB'); out.append((im.resize((w, int(im.height * w / im.width))), f))
    return out
def gif(d, name, w=560):
    data = load(d); ims, durs = [], []
    for st in data['steps']:
        fr = frames(d, st, w); prev = 0
        for im, f in fr:
            ms = f['ms'];
            if f.get('rest'): ims.append(im); durs.append(900); continue
            if ims: durs[-1] = max(40, ms - prev) if durs[-1] != 900 else 900
            ims.append(im); durs.append(80); prev = ms
    pal = [im.convert('P', palette=Image.ADAPTIVE, colors=128) for im in ims]
    pal[0].save(os.path.join(out, name), save_all=True, append_images=pal[1:], duration=durs, loop=0, optimize=True)
def strip(d, st, n, w):
    fr = frames(d, st, w); mid = [x for x in fr if not x[1].get('rest')]; rest = [x for x in fr if x[1].get('rest')]
    pick = mid if len(mid) <= n - 1 else [mid[round(k * (len(mid) - 1) / (n - 2))] for k in range(n - 1)]
    return pick + rest
o, nw = load(old_d), load(new_d)
for i, (so, sn) in enumerate(zip(o['steps'], nw['steps'])):
    w = 300; a = strip(old_d, so, 6, w); b = strip(new_d, sn, 6, w)
    h1 = a[0][0].height; h2 = b[0][0].height
    sheet = Image.new('RGB', (6 * w + 5 * 6, 18 + h1 + 22 + h2), 'white'); dr = ImageDraw.Draw(sheet)
    dr.text((2, 3), f"OLD  ({so['ms']} ms, {so['peak']} animations at peak)", fill='black')
    for k, (im, f) in enumerate(a): sheet.paste(im, (k * (w + 6), 18))
    dr.text((2, 18 + h1 + 6), f"NEW  ({sn['ms']} ms, {sn['peak']} animations at peak)", fill='black')
    for k, (im, f) in enumerate(b): sheet.paste(im, (k * (w + 6), 18 + h1 + 22))
    sheet.save(os.path.join(out, f'step-{i}-{sn["id"]}.png'))
gif(old_d, 'old.gif'); gif(new_d, 'new.gif')
print(json.dumps([[so['id'], so['ms'], so['peak'], sn['ms'], sn['peak']] for so, sn in zip(o['steps'], nw['steps'])]))
