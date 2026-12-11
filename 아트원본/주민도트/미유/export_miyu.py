"""Miyu's game frames, written into 앱_웹시제품/companions.js between the miyu-art markers.

Each frame is the finished 32x32 picture with its own outline (px.py: an empty pixel beside paint takes the dark
tone of what it touches), so the game paints it as it is and does not run its soft edge over it a second time.
Side views are stored the way the game uses them: 'right' faces right; 'left' is stored mirrored, because the game
mirrors every left-facing tile when it draws, and the bow must end up on the cat's own left ear from both sides.

usage: python export_miyu.py [companions.js] [preview.png]
"""
import sys, pathlib
from PIL import Image
from px import scale, rgb
from miyu import PAL, LINES, LINE, miyu_ga
from miyu_set import side, back, walk_front, walk_back, walk_side

here = pathlib.Path(__file__).resolve().parent
target = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parents[2] / '앱_웹시제품' / 'companions.js'

def render(a): return a.render(PAL, LINES, LINE)
def mirrored(im): return im.transpose(Image.FLIP_LEFT_RIGHT)
FACES = (('awake', 'calm'), ('happy', 'pleased'), ('sleep', 'sleep'))

still = {
    'front': {pose: render(miyu_ga(face)) for pose, face in FACES},
    'right': {pose: render(side('right', 0, 0, face)) for pose, face in FACES},
    'left': {pose: mirrored(render(side('left', 0, 0, face))) for pose, face in FACES},
    'up': {'awake': render(back())},                     # the face does not show from behind
}
# Walking keeps the face she has when standing (a pleased evening stays pleased while she walks).
STEP = ('left', 'stand', 'right', 'stand'); BOB = (0, -1, 0, -1); SWAY = (0, 1, 0, -1)
def walk_face(face, f): return miyu_ga(face, STEP[f], SWAY[f], BOB[f])
def walk_turn(facing, face, f): return side(facing, (1, 2, 3, 2)[f], (0, -1, 0, -1)[f], face)
walk = {pose: {
    'front': [render(walk_face(face, i)) for i in range(4)],
    'right': [render(walk_turn('right', face, i)) for i in range(4)],
    'left': [mirrored(render(walk_turn('left', face, i))) for i in range(4)],
} for pose, face in FACES}
walk['awake']['up'] = [render(walk_back(i)) for i in range(4)]       # from behind the face does not show
assert all(code_eq for code_eq in [walk_face('calm', i).g == walk_front(i).g for i in range(4)]), 'calm walk is the approved walk'
sway = render(miyu_ga('calm', 'stand', 1))               # the tail tip swings over for one beat

every = [im for v in still.values() for im in v.values()] + [im for w in walk.values() for v in w.values() for im in v] + [sway]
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
    for y in range(32):
        row = [ink[px[x, y][:3]] if px[x, y][3] else '.' for x in range(32)]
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
palette = ','.join(f"{ch}:'#{r:02x}{g:02x}{b:02x}'" for (r, g, b), ch in ink.items())
lines = ['  // miyu-art:start  Written by 아트원본/주민도트/미유/export_miyu.py from the hand-placed grids there; draw her there, not here.',
         '  // Each frame carries its own outline. Rows are split by "/", a number repeats the next letter, "." is empty.',
         f'  const miyuInk={{{palette}}};',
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
lines.append(f'    sway:{q(code(sway))}')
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
    S = 6; grass = rgb('#8fd45a'); cols = 7
    sheet = Image.new('RGBA', (cols * 32 * S, 3 * 32 * S), grass)
    order = [still['front'][p] for p, _ in FACES] + [still['right']['awake'], mirrored(still['left']['awake']), still['up']['awake'], sway] + \
            walk['awake']['front'] + [mirrored(im) for im in walk['awake']['left']] + walk['awake']['up'][:2] + walk['happy']['right'] + walk['awake']['up'][2:]
    for k, im in enumerate(order[:3 * cols]):
        sheet.alpha_composite(scale(im, S), ((k % cols) * 32 * S, (k // cols) * 32 * S))
    sheet.save(sys.argv[2]); print('preview', sys.argv[2])
