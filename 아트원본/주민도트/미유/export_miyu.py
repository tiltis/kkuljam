"""Miyu's game frames, written into 앱_웹시제품/companions.js between the miyu-art markers.

Drawn in sketch.py (the third pass, from a hand sketch by the team). Each frame is the finished picture with its own outline
(px.py: an empty pixel beside paint takes the dark tone of what it touches), so the game paints it as it is and does
not run its soft edge over it a second time. Side views are stored the way the game uses them: 'right' faces right;
'left' is stored mirrored, because the game mirrors every left-facing tile when it draws, and the bow must end up on
the cat's own left ear from both sides.

Game poses and her faces: awake=calm, happy=pleased, sleep, shy, surprised, sad, sulky. Walking frames exist for
awake, happy and sleep; the other faces walk with the calm face. The talk portrait is 48x48 in every face.

usage: python export_miyu.py [companions.js] [preview.png]
"""
import sys, pathlib
from PIL import Image
from px import scale, rgb
import sketch as cute
import sketch as F

here = pathlib.Path(__file__).resolve().parent
target = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parents[2] / '앱_웹시제품' / 'companions.js'

def render(a): return a.render(cute.PAL, cute.LINES, cute.LINE)
def mirrored(im): return im.transpose(Image.FLIP_LEFT_RIGHT)
POSES = (('awake', 'calm'), ('happy', 'pleased'), ('sleep', 'sleep'), ('shy', 'shy'), ('surprised', 'surprised'), ('sad', 'sad'), ('sulky', 'sulky'))
WALKING = POSES[:3]

still = {
    'front': {pose: render(F.front(face)) for pose, face in POSES},
    'right': {pose: render(F.side('right', face)) for pose, face in POSES},
    'left': {pose: mirrored(render(F.side('left', face))) for pose, face in POSES},
    'up': {'awake': render(F.back())},                    # the face does not show from behind
}
walk = {pose: {
    'front': [render(F.walk_front(face, i)) for i in range(4)],
    'right': [render(F.walk_side('right', face, i)) for i in range(4)],
    'left': [mirrored(render(F.walk_side('left', face, i))) for i in range(4)],
} for pose, face in WALKING}
walk['awake']['up'] = [render(F.walk_back(i)) for i in range(4)]
sway = render(F.front('calm', sway=1))
portrait = {pose: render(F.portrait(face)) for pose, face in POSES}

every = [im for v in still.values() for im in v.values()] + [im for w in walk.values() for v in w.values() for im in v] + [sway] + list(portrait.values())
letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
ink = {}
for im in every:
    for c in im.getdata():
        if c[3] and c[:3] not in ink:
            assert c[3] == 255, 'only solid pixels'
            ink[c[:3]] = letters[len(ink)]
assert len(ink) <= len(letters)

def code(im):
    """Rows joined by '/', each row as runs: a count before a letter when the run is longer than one, '.' empty."""
    px = im.load(); rows = []
    for y in range(im.height):
        row = [ink[px[x, y][:3]] if px[x, y][3] else '.' for x in range(im.width)]
        while row and row[-1] == '.': row.pop()
        out = ''; x = 0
        while x < len(row):
            n = 1
            while x + n < len(row) and row[x + n] == row[x]: n += 1
            out += (str(n) if n > 1 else '') + row[x]; x += n
        rows.append(out)
    while rows and not rows[-1]: rows.pop()
    return '/'.join(rows)

def q(s): return "'" + s + "'"
bow_colours = [cute.PAL['r'], cute.PAL['R'], cute.PAL['q'], cute.LINES['r']]
palette = ','.join(f"{ch}:'#{r:02x}{g:02x}{b:02x}'" for (r, g, b), ch in ink.items())
lines = ['  // miyu-art:start  Written by 아트원본/주민도트/미유/export_miyu.py from the hand-placed grids there; draw her there, not here.',
         '  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.',
         f'  const miyuInk={{{palette}}};',
         '  // The bow colours (fill, light, shade, line); a ribbon she has been given replaces these four.',
         '  const miyuBow=[' + ','.join(q(c) for c in bow_colours) + '];',
         '  const miyuArt={']
for view, poses in still.items():
    lines.append(f'    {view}:{{' + ','.join(f'{pose}:{q(code(im))}' for pose, im in poses.items()) + '},')
lines.append('    walk:{')
for pose, views in walk.items():
    lines.append(f'      {pose}:{{')
    for view, frames in views.items():
        lines.append(f'        {view}:[' + ','.join(q(code(im)) for im in frames) + '],')
    lines.append('      },')
lines.append('    },')
lines.append(f'    sway:{q(code(sway))},')
lines.append('    portrait:{' + ','.join(f'{pose}:{q(code(im))}' for pose, im in portrait.items()) + '}')
lines.append('  };')
lines.append('  // miyu-art:end')
block = '\n'.join(lines) + '\n'

text = target.read_text(encoding='utf-8')
start, end = '  // miyu-art:start', '  // miyu-art:end\n'
if start in text:
    a = text.index(start); b = text.index(end, a) + len(end)
    text = text[:a] + block + text[b:]
else:
    anchor = '  const list = [\n'
    assert anchor in text
    text = text.replace(anchor, block + anchor, 1)
target.write_text(text, encoding='utf-8', newline='\n')
print('wrote', len(block), 'characters,', len(ink), 'colours,', len(every), 'frames into', target)

if len(sys.argv) > 2:
    S = 5; grass = rgb('#8fd45a'); cols = 7
    order = [still['front'][p] for p, _ in POSES] + [still['right'][p] for p, _ in POSES] + [mirrored(still['left'][p]) for p, _ in POSES] + \
            walk['awake']['front'] + [still['up']['awake']] + walk['awake']['up'][:2] + walk['happy']['right'] + [mirrored(im) for im in walk['awake']['left'][:3]]
    rows_n = (len(order) + cols - 1) // cols
    sheet = Image.new('RGBA', (cols * 32 * S, rows_n * 32 * S + 48 * 3 + 8), grass)
    for k, im in enumerate(order):
        sheet.alpha_composite(scale(im, S), ((k % cols) * 32 * S, (k // cols) * 32 * S))
    for k, (p, _) in enumerate(POSES):
        sheet.alpha_composite(scale(portrait[p], 3), (k * 48 * 3 + k * 4, rows_n * 32 * S + 4))
    sheet.save(sys.argv[2]); print('preview', sys.argv[2])
