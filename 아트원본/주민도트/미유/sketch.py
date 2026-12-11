"""Miyu, third pass, from a hand sketch by the team (2026-12-11): a wide round head with pointed ears at its top corners,
big round eyes, a tiny nose and a small 'ㅅ' mouth, a slim body standing on two legs, and a long tail that climbs up
her right-hand side (the viewer's right) above her head and hooks over at the tip.
Made cuter and slyer (앙큼): big shiny eyes whose pupils glance a little to one side under a small lash flick.
Every picture is a grid of palette letters (see px.py); the outline is added when it is rendered."""
from px import Art

PAL = {
    'f': '#3e3a70', 'l': '#5c57a0', 'L': '#8a84cc', 'd': '#2a2650', 'e': '#c07ab0', 'E': '#e3a3cf',
    'k': '#1b1633',
    'v': '#6a4cc0', 'i': '#9a7ff0', 'j': '#cdbcff', 'p': '#1f1640', 'g': '#ffffff',
    'n': '#f2a1c4', 'm': '#cdb7e8', 'b': '#e47fb0', 't': '#ffffff',
    'r': '#b2468a', 'R': '#e682be', 'q': '#74265a', 'c': '#fff4dc', 'C': '#e6d0a6', 's': '#d8dcf0'}
LINES = {'r': '#4a1638', 'R': '#4a1638', 'q': '#4a1638', 'c': '#7a6650', 'C': '#7a6650', 'e': '#3a1f38', 'E': '#3a1f38'}
LINE = '#13102a'

def rows(a, y0, spans, lit='l', shade='d'):
    for k, (x0, x1) in enumerate(spans):
        a.span(y0 + k, x0, x1, 'f'); a.put(y0 + k, x0, lit); a.put(y0 + k, x1, shade)

# ---------- front ----------
def head(a, top=0, inner_ears=True):
    """A wide round head, centred on x 15, ears pointing up at its top corners."""
    for k, (x0, x1) in enumerate([(6, 6), (5, 7), (5, 8), (5, 9), (4, 10)]):          # her right ear (viewer's left)
        a.span(1 + k + top, x0, x1, 'f'); a.put(1 + k + top, x0, 'L')
    for k, (x0, x1) in enumerate([(24, 24), (23, 25), (22, 25), (21, 25), (20, 26)]):  # her left ear
        a.span(1 + k + top, x0, x1, 'f'); a.put(1 + k + top, x1, 'd')
    if inner_ears:
        for k, (x0, x1) in enumerate([(6, 6), (6, 7), (6, 8)]): a.span(3 + k + top, x0, x1, 'e'); a.span(3 + k + top, 30 - x1, 30 - x0, 'e')
        a.put(4 + top, 6, 'E'); a.put(4 + top, 24, 'E')
    rows(a, 6 + top, [(6, 24), (4, 26), (3, 26), (3, 26), (3, 26), (3, 26), (3, 26), (3, 26), (4, 25), (5, 24), (7, 22), (10, 19)])
    a.put(7 + top, 9, 'LLLL'); a.put(8 + top, 6, 'LL'); a.put(7 + top, 18, 'LL')      # light on the crown

# Eyes are 7 wide and 7 tall: a dark lid on top, iris down the sides, a big pupil and two shines.
EYES = {
    'calm':      ['.kkkkk.', 'kggvvvk', 'kggvppk', 'viipppv', 'viippgv', 'jiiiiij', '.jjjjj.'],   # glancing to her left: sly
    'surprised': ['.kkkkk.', 'kggvvvk', 'kggiiik', 'viippiv', 'viippiv', 'jiiiiij', '.jjjjj.'],
    'shy':       ['.......', '.kkkkk.', 'kvvvvvk', 'vgiiiiv', 'vippiiv', 'jpppjjj', '.jjjjj.'],   # lids lowered, looking down
    'sulky':     ['.......', '.......', '.......', 'kkkkkkk', 'vggvppv', 'jiiippj', '.jjjjj.'],   # half shut, a side glance
    'sad':       ['.......', '.....kk', '...kkgk', '.kkvvgk', 'viippiv', 'jiiggij', '.jjjjj.'],   # the inner end lifted, wet
}
def eyes(a, kind='calm', top=0):
    L, R, y = 5, 19, 9 + top
    if kind in EYES:
        for k, row in enumerate(EYES[kind]):
            a.put(y + k, L, row.replace('.', ' '))
            a.put(y + k, R, (row[::-1] if kind == 'sad' else row).replace('.', ' '))
        lift = {'calm': 0, 'surprised': None, 'shy': 1, 'sulky': 3, 'sad': None}[kind]
        if lift is not None:                   # the lash flicks up at the outer corners
            a.put(y + lift, L - 1, 'k'); a.put(y + lift - 1, L - 1, 'k'); a.put(y + lift, R + 7, 'k'); a.put(y + lift - 1, R + 7, 'k')
    elif kind == 'pleased':
        for x in (L, R): a.put(y + 3, x + 1, 'kkkkk'); a.put(y + 4, x, 'k'); a.put(y + 4, x + 6, 'k')
        a.put(y + 2, L - 1, 'k'); a.put(y + 2, R + 7, 'k')
    elif kind == 'sleep':
        for x in (L, R): a.put(y + 4, x, 'k'); a.put(y + 4, x + 6, 'k'); a.put(y + 5, x + 1, 'kkkkk')

def mouth(a, kind='calm', top=0):
    y = 15 + top
    a.put(y, 15, 'n')                                              # a tiny nose
    if kind in ('calm', 'pleased', 'sleep'):                       # the small ㅅ mouth
        a.put(y + 1, 15, 'm'); a.put(y + 2, 14, 'm'); a.put(y + 2, 16, 'm')
        if kind == 'calm': a.put(y + 1, 17, 'm')                   # one corner tucked up: the sly little smile
    elif kind == 'shy': a.put(y + 1, 14, 'm m'); a.put(y + 2, 15, 'm')
    elif kind == 'surprised': a.put(y + 1, 15, 'k'); a.put(y + 2, 15, 'k')
    elif kind == 'sad': a.put(y + 1, 15, 'm'); a.put(y + 2, 14, 'm'); a.put(y + 2, 16, 'm'); a.put(y + 1, 13, ' ')
    elif kind == 'sulky': a.put(y + 1, 16, 'mm')
    if kind == 'shy':
        a.put(y + 1, 3, 'bbbb'); a.put(y + 2, 4, 'bbb'); a.put(y + 1, 24, 'bbbb'); a.put(y + 2, 24, 'bbb'); a.put(y + 1, 4, 'E'); a.put(y + 1, 25, 'E')
    else:
        a.put(y + 1, 4, 'bbb'); a.put(y + 1, 24, 'bbb')

def bow(a, top=0):
    """The velvet bow at the base of her left ear (the viewer's right), a pearl in its knot."""
    y = 2 + top
    a.put(y, 17, 'RR rr'); a.put(y + 1, 17, 'Rrcrq'); a.put(y + 2, 17, 'rq rq')

def body(a, step='stand'):
    """A slim body standing on two legs, a little gap between them."""
    rows(a, 18, [(11, 19), (10, 20), (10, 20), (10, 20), (10, 20), (10, 20), (11, 20), (11, 20)])
    a.put(19, 13, 'ssss'); a.put(20, 14, 'cC')                       # necklace and pearl
    a.put(22, 12, 'll'); a.put(23, 12, 'l')
    left_up, right_up = step == 'left', step == 'right'
    for x0, up in ((11, left_up), (17, right_up)):
        a.put(26 - up, x0, 'lfd'); a.put(27 - up, x0, 'lfd'); a.put(28 - up, x0, 'ddd')
        if up: a.put(28, x0, '...')
    a.put(26, 14, '...'); a.put(27, 14, '...')

def tail(a, sway=0):
    """Out from her lower back on the viewer's right, a soft S up beside her head, and over at the tip like a hook."""
    pts = [(25, 20, 'ffd'), (24, 21, 'ffd'), (23, 22, 'fffd'), (22, 23, 'lffd'), (21, 24, 'lffd'), (20, 25, 'lffd'), (19, 26, 'lffd'), (18, 27, 'lfd'),
           (17, 28, 'lfd'), (16, 28, 'lfd'), (15, 28, 'lfd'), (14, 28, 'lfd'), (13, 28, 'lfd'), (12, 28, 'lfd'), (11, 28, 'lfd'), (10, 28, 'lfd'),
           (9, 28, 'lfd'), (8, 28, 'lfd'), (7, 28, 'Lfd'), (6, 28, 'Lfd'), (5, 28, 'Lfd'), (4, 27, 'LLfd'), (3, 26, 'LLLf'), (4, 26, 'L')]
    for y, x, s in pts: a.put(y, x + (sway if y < 10 else 0), s)

def front(kind='calm', step='stand', sway=0, bob=0):
    a = Art(); tail(a, sway)
    b = Art(); body(b, step)
    h = Art(); head(h); eyes(h, kind); mouth(h, kind); bow(h)
    if bob: h = h.shift(0, bob)
    return a.over(b).over(h)

FACES = ('calm', 'pleased', 'sleep', 'shy', 'surprised', 'sad', 'sulky')

# ---------- side, facing right ----------
SIDE_EYES = {
    'calm': ['.kkkk', 'kggvk', 'kgvpp', 'vippp', 'viipg', 'jiiij', '.jjj.'],
    'surprised': ['.kkkk', 'kggvk', 'kgiik', 'viipi', 'viipi', 'jiiij', '.jjj.'],
    'shy': ['.....', '.kkkk', 'kvvvk', 'vgiiv', 'vippi', 'jppjj', '.jjj.'],
    'sulky': ['.....', '.....', '.....', 'kkkkk', 'vggpp', 'jiipj', '.jjj.'],
    'sad': ['.....', 'kk...', 'kgkk.', 'kgvvk', 'viipi', 'jiggj', '.jjj.'],
}
def side_head(a, kind='calm', bob=0):
    t = bob
    for k, (x0, x1) in enumerate([(19, 19), (18, 20), (18, 21), (17, 22)]): a.span(2 + k + t, x0, x1, 'd')        # far ear
    for k, (x0, x1) in enumerate([(9, 9), (8, 10), (8, 11), (8, 12), (7, 13)]):                                  # near ear
        a.span(1 + k + t, x0, x1, 'f'); a.put(1 + k + t, x0, 'L')
    for k, (x0, x1) in enumerate([(9, 9), (9, 10), (9, 11)]): a.span(3 + k + t, x0, x1, 'e')
    rows(a, 6 + t, [(8, 22), (6, 24), (5, 25), (5, 26), (5, 27), (5, 27), (5, 27), (5, 26), (6, 25), (7, 24), (9, 22), (12, 19)])
    a.put(7 + t, 10, 'LLL'); a.put(8 + t, 7, 'LL')
    y, x = 9 + t, 19
    if kind in SIDE_EYES:
        for k, row in enumerate(SIDE_EYES[kind]): a.put(y + k, x, row.replace('.', ' '))
        lift = {'calm': 0, 'shy': 1, 'sulky': 3}.get(kind)
        if lift is not None: a.put(y + lift, x - 1, 'k'); a.put(y + lift - 1, x - 1, 'k')
    elif kind == 'pleased':
        a.put(y + 3, x, 'kkkk'); a.put(y + 4, x - 1, 'k'); a.put(y + 4, x + 4, 'k'); a.put(y + 2, x - 1, 'k')
    elif kind == 'sleep':
        a.put(y + 4, x - 1, 'k'); a.put(y + 4, x + 4, 'k'); a.put(y + 5, x, 'kkkk')
    a.put(14 + t, 27, 'n'); a.put(15 + t, 26, 'm'); a.put(16 + t, 25, 'm')
    if kind == 'calm': a.put(15 + t, 24, 'm')
    if kind == 'shy': a.put(15 + t, 15, 'bbbb'); a.put(16 + t, 16, 'bbb')
    else: a.put(15 + t, 16, 'bbb')

def side_body(a, step=0, bob=0):
    rows(a, 18 + bob, [(11, 20), (10, 21), (10, 21), (10, 21), (10, 21), (10, 21), (11, 20), (11, 20)])
    a.put(19 + bob, 15, 'ssss'); a.put(20 + bob, 18, 'c')
    hind = {0: 11, 1: 10, 2: 12, 3: 13}[step]; fore = {0: 17, 1: 19, 2: 17, 3: 16}[step]
    for x0, up in ((hind, step == 1), (fore, step == 3)):
        a.put(26 - up, x0, 'lfd'); a.put(27 - up, x0, 'lfd'); a.put(28 - up, x0, 'ddd')
        if up: a.put(28, x0, '...')
    a.put(26, 14, '..'); a.put(27, 14, '..')

def side_tail(a, step=0):
    sway = (0, 1, 0, -1)[step]
    pts = [(24, 8, 'fff'), (23, 7, 'lff'), (22, 6, 'lff'), (21, 5, 'lff'), (20, 4, 'lff'), (19, 3, 'lfd'), (18, 3, 'lfd'), (17, 2, 'lfd'),
           (16, 2, 'lfd'), (15, 2, 'lfd'), (14, 2, 'lfd'), (13, 2, 'lfd'), (12, 2, 'lfd'), (11, 2, 'lfd'), (10, 2, 'Lfd'), (9, 2, 'Lfd'),
           (8, 2, 'Lfd'), (7, 3, 'LLd'), (6, 4, 'LLf'), (7, 6, 'L')]
    for y, x, s in pts: a.put(y, x + (sway if y < 12 else 0), s)

def side(facing='right', kind='calm', step=0, bob=0):
    a = Art(); side_tail(a, step)
    b = Art(); side_body(b, step, bob)
    h = Art(); side_head(h, kind, bob)
    pic = a.over(b).over(h)
    if facing == 'right':      # her right side: the bow sits on the far ear, only its loops show
        return pic.over(Art().put(1 + bob, 19, 'Rr').put(2 + bob, 20, 'crq'))
    m = pic.mirror()           # her left side: the bow sits whole on the near ear
    return m.over(Art().put(0 + bob, 18, 'RR rr').put(1 + bob, 18, 'Rrcrq').put(2 + bob, 18, 'rq rq'))

# ---------- back ----------
def back(step='stand', sway=0, bob=0):
    h = Art(); head(h, inner_ears=False)
    for y in range(1, 6):                       # the backs of the ears
        for x in range(0, 32):
            if h.g[y][x] in 'Ee': h.g[y][x] = 'd'
    h.put(15, 6, 'ddddddddddddddddddd'); h.put(16, 8, 'ddddddddddddddd')       # shade at the nape
    h = h.over(Art().put(2, 9, 'rr RR').put(3, 9, 'qrcrR').put(4, 9, 'qr qr'))   # her left ear is on the left from behind
    if bob: h = h.shift(0, bob)
    b = Art(); body(b, step)
    for y in range(18, 26):
        for x in range(0, 32):
            if b.g[y][x] in 'scC': b.g[y][x] = 'f'
    b.put(18, 14, 'sss'); b.put(19, 15, 'r')
    t = Art(); tail(t, sway); t = t.mirror().shift(-1, 0)
    return t.over(b).over(h)

def walk_front(face, f):
    step = ('left', 'stand', 'right', 'stand')[f]; bob = (0, -1, 0, -1)[f]; sway = (0, 1, 0, -1)[f]
    return front(face, step, sway, bob)
def walk_back(f):
    step = ('left', 'stand', 'right', 'stand')[f]; bob = (0, -1, 0, -1)[f]; sway = (0, 1, 0, -1)[f]
    return back(step, sway, bob)
def walk_side(facing, face, f): return side(facing, face, (1, 2, 3, 2)[f], (0, -1, 0, -1)[f])

# ---------- the talk portrait, 48x48 ----------
P_EYES = {
    'calm': ['..kkkkkk..', '.kkvvvvkk.', 'kgggvvvvvk', 'kgggvvpppk', 'vggivppppv', 'viiiippppv', 'viiiipppgv', 'jiiiiippij', '.jjiiiijj.', '..jjjjjj..'],
    'surprised': ['..kkkkkk..', '.kkvvvvkk.', 'kgggvvvvvk', 'kgggiiiiik', 'vggiippiiv', 'viiipppiiv', 'viiiippiiv', 'jiiiiiiiij', '.jjiiiijj.', '..jjjjjj..'],
    'shy': ['..........', '..........', '..kkkkkk..', '.kkvvvvkk.', 'kgggvvvvvk', 'vgpppiiiiv', 'jppppiiiij', '.jjjjjjjj.', '..jjjjjj..', '..........'],
    'sulky': ['..........', '..........', '..........', '..........', 'kkkkkkkkkk', 'vgggvppppv', 'jiiiipppij', '.jjjjjjjj.', '..........', '..........'],
    'sad': ['..........', '........kk', '......kkgk', '....kkvvgk', '..kkvvvvvk', 'vgiivppppv', 'viiiippppv', 'jiiiiippij', '.jjigiijj.', '..jjjgjj..'],
}
def portrait(kind='calm'):
    a = Art(48, 48)
    def ellipse(cx, cy, rx, ry):
        for y in range(48):
            xs = [x for x in range(48) if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1]
            if xs: yield y, xs[0], xs[-1]
    for y, x0, x1 in ellipse(21, 52, 15, 12):
        if y < 48: a.span(y, x0, x1, 'f'); a.put(y, x0, 'l'); a.put(y, x1, 'd')
    a.put(42, 15, 'ssssssssssss'); a.put(43, 20, 'cC'); a.put(44, 20, 'cC')
    for i in range(10):                         # ears at the top corners
        w = 1 + i * 8 // 9
        a.span(2 + i, 7 - i // 3, 7 - i // 3 + w, 'f'); a.put(2 + i, 7 - i // 3, 'L')
        a.span(2 + i, 35 + i // 3 - w, 35 + i // 3, 'f'); a.put(2 + i, 35 + i // 3, 'd')
        if 3 <= i <= 8: a.span(2 + i, 9 - i // 3, 7 - i // 3 + w - 2, 'e'); a.span(2 + i, 35 + i // 3 - w + 2, 33 + i // 3, 'e')
    for y, x0, x1 in ellipse(21, 23, 19.5, 14):
        a.span(y, x0, x1, 'f'); a.put(y, x0, 'l'); a.put(y, x0 + 1, 'l'); a.put(y, x1, 'd'); a.put(y, x1 - 1, 'd')
    for k in range(4): a.put(11 + k, 12 - k * 2, 'LLL')
    L, R, y = 6, 26, 15
    if kind in P_EYES:
        for k, row in enumerate(P_EYES[kind]):
            a.put(y + k, L, row.replace('.', ' ')); a.put(y + k, R, (row[::-1] if kind == 'sad' else row).replace('.', ' '))
        lift = {'calm': 1, 'shy': 3, 'sulky': 4}.get(kind)
        if lift is not None:
            a.put(y + lift, L - 1, 'k'); a.put(y + lift - 1, L - 2, 'k'); a.put(y + lift, R + 10, 'k'); a.put(y + lift - 1, R + 11, 'k')
    elif kind == 'pleased':
        for x in (L, R): a.put(y + 4, x + 2, 'kkkkkk'); a.put(y + 5, x + 1, 'k'); a.put(y + 5, x + 8, 'k'); a.put(y + 6, x, 'k'); a.put(y + 6, x + 9, 'k')
        a.put(y + 3, L - 1, 'k'); a.put(y + 3, R + 10, 'k')
    elif kind == 'sleep':
        for x in (L, R): a.put(y + 5, x, 'k'); a.put(y + 5, x + 9, 'k'); a.put(y + 6, x + 1, 'k'); a.put(y + 6, x + 8, 'k'); a.put(y + 7, x + 2, 'kkkkkk')
    a.put(26, 20, 'nn')                         # nose and the small ㅅ mouth
    if kind in ('calm', 'pleased', 'sleep'):
        a.put(27, 20, 'mm'); a.put(28, 19, 'm'); a.put(28, 22, 'm'); a.put(29, 18, 'm'); a.put(29, 23, 'm')
        if kind == 'calm': a.put(28, 23, 'm'); a.put(27, 24, 'm')
    elif kind == 'shy': a.put(28, 17, 'm'); a.put(29, 18, 'm'); a.put(28, 19, 'mm'); a.put(29, 21, 'm'); a.put(28, 22, 'mm'); a.put(29, 24, 'm')
    elif kind == 'surprised': a.put(28, 19, 'kkkk'); a.put(29, 19, 'kmmk'); a.put(30, 19, 'kkkk')
    elif kind == 'sad': a.put(29, 18, 'm'); a.put(28, 19, 'mmmm'); a.put(29, 23, 'm')
    elif kind == 'sulky': a.put(28, 21, 'mmm'); a.put(27, 24, 'm')
    if kind == 'shy':
        for k in range(3): a.put(26 + k, 3, 'bbbbbb'); a.put(26 + k, 33, 'bbbbbb')
        for x in (4, 6, 34, 36): a.put(26, x, 'E')
    else: a.put(27, 4, 'bbbbb'); a.put(27, 33, 'bbbbb')
    for k, r in enumerate([' RRRr rrrq', 'RRrrrcrrrq', 'Rrrrrccrrq', ' rrrq qrq ', '  rq   q  ']): a.put(1 + k, 23, r)
    return a
