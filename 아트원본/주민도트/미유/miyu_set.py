"""Candidate ga in full: side and back, walking, tail and paw, six faces, and the talk portrait.
Every view is its own drawing; the bow stays on the cat's own left ear from every side."""
from px import Art, rgb, scale
from miyu import PAL, LINES, LINE, body_ga, feet, face_ga, bow_ear, tail_ga, miyu_ga

def side_base(step=0, bob=0, face='calm'):
    """Facing right. step: 0 standing, 1 front leg forward, 2 passing, 3 hind leg forward.
    face: calm, pleased (lid arched up) or sleep (lid curved down)."""
    a = Art()
    # the far ear first (darker), then the near ear
    a.put(3, 20, 'd'); a.put(4, 19, 'ddd'); a.put(5, 19, 'dddd')
    a.put(2, 15, 'L'); a.put(3, 14, 'Lff'); a.put(4, 13, 'lfef'); a.put(5, 13, 'Lfeef')
    a.span(6, 12, 22, 'f', 'LL', 'd'); a.span(7, 11, 23, 'f', 'L', 'd')
    for y in (8, 9, 10): a.span(y, 10, 24, 'f', 'L' if y < 10 else 'l', 'd')
    for y in (11, 12): a.span(y, 10, 25, 'f', 'l', 'd')          # the muzzle steps out
    a.span(13, 11, 24, 'f', 'l', 'dd'); a.span(14, 12, 22, 'f', 'l', 'ddd'); a.span(15, 14, 20, 'd')
    a.put(7, 13, 'lll'); a.put(8, 11, 'll')
    # one half-moon eye, its wing toward the back of the head
    if face == 'pleased': a.put(9, 20, 'LL'); a.put(10, 19, 'L  L')
    elif face == 'sleep': a.put(10, 19, 'L  L'); a.put(11, 20, 'LL')
    else: a.put(9, 19, 'wgpw'); a.put(10, 19, 'iipi'); a.put(11, 20, 'ii'); a.put(8, 18, 'L')
    a.put(11, 25, 'n'); a.put(13, 23, 'm'); a.put(12, 16, 'bb')
    a = a.shift(0, bob)
    b = Art()
    # hind leg, body, front leg
    hind = {0: 12, 1: 11, 2: 13, 3: 14}[step]; front = {0: 18, 1: 20, 2: 18, 3: 17}[step]
    lift_h = step == 1; lift_f = step == 3
    b.put(27 - lift_h, hind, 'dfd');
    if not lift_h: b.put(28, hind, 'dfd')
    for y in (17, 18, 19): b.span(y + bob, 14, 20, 'f', 'l', 'd')
    for y in (20, 21, 22, 23): b.span(y + bob, 12, 21, 'f', 'l', 'd')
    for y in (24, 25, 26): b.span(y + bob, 11, 21, 'f', 'l', 'dd')
    b.put(27 - lift_f, front, 'lfd')
    if not lift_f: b.put(28, front, 'dfd')
    for y in range(22, 27): b.put(y + bob, 17, 'd')
    b.put(16 + bob, 14, 'Rrrrrq'); b.put(17 + bob, 20, 'c')
    # the tail rises behind and curls at the tip
    t = Art(); sway = (0, 1, 0, -1)[step]
    for y, x, s in ((25, 9, 'ff'), (24, 8, 'lf'), (23, 7, 'lf'), (22, 6, 'lf'), (21, 6, 'lf'), (20, 5, 'lf'), (19, 5, 'Lf'), (18, 4, 'lf'), (17, 4, 'Lf'), (16, 3, 'lf'), (15, 3, 'Lf'), (14, 4, 'Lff'), (15, 6, 'fd'), (16, 7, 'd')):
        t.put(y, x + (sway if y < 20 else 0), s)
    return t.over(b).over(a)

def side(facing='right', step=0, bob=0, face='calm'):
    a = side_base(step, bob, face)
    if facing == 'right':
        # we see the cat's right side: the bow is on the far ear and only its loops show behind it
        return Art().put(2 + bob, 20, 'RR').put(3 + bob, 21, 'Rrq').put(4 + bob, 22, 'rq').over(a) if False else a.over(Art().put(2 + bob, 21, 'Rr').put(3 + bob, 21, 'crq').put(4 + bob, 22, 'rq'))
    m = a.mirror()
    # we see the cat's left side: the bow sits whole on the near ear
    return m.over(Art().put(2 + bob, 17, 'rR RR').put(3 + bob, 17, 'qrcrR').put(4 + bob, 17, 'qr qr'))

def back(step='stand', sway=0, bob=0):
    a = Art()
    a.put(2, 10, 'L'); a.put(2, 21, 'l'); a.put(3, 9, 'Lff'); a.put(3, 20, 'lfd'); a.put(4, 9, 'lfdf'); a.put(4, 19, 'fdfd'); a.put(5, 8, 'Lfddf'); a.put(5, 19, 'fddfd')
    a.span(6, 9, 22, 'f', 'LL', 'd'); a.span(7, 8, 23, 'f', 'L', 'd')
    for y in range(8, 13): a.span(y, 7, 24, 'f', 'L' if y < 10 else 'l', 'dd')
    a.span(13, 8, 23, 'f', 'l', 'dd'); a.span(14, 10, 21, 'f', 'l', 'ddd'); a.span(15, 12, 19, 'd')
    a.put(7, 10, 'lll'); a.put(8, 8, 'll')
    for y in (17, 18, 19): a.span(y, 13, 18, 'f', 'l', 'd')
    for y in (20, 21, 22, 23): a.span(y, 12, 19, 'f', 'l', 'd')
    for y in (24, 25): a.span(y, 11, 20, 'f', 'l', 'dd')
    a.span(26, 11, 20, 'f', 'd', 'dd')
    a.put(16, 13, 'Rrrrrq'); a.put(17, 15, 'rq'); a.put(18, 14, 'r  q')     # the ribbon is tied at the back
    a = a.over(Art().put(3, 6, 'rr RR').put(4, 6, 'qrcrR').put(5, 6, 'qr qr'))   # the bow, on the left as seen from behind
    a = a.shift(0, bob)
    # the tail comes down the back and lifts to the cat's left
    t = tail_ga(sway).mirror()
    t.put(26, 13, 'lff'); t.put(25, 11, 'ff')
    return feet(step).over(a).over(t)

def walk_front(f):
    step = ('left', 'stand', 'right', 'stand')[f]; bob = (0, -1, 0, -1)[f]; sway = (0, 1, 0, -1)[f]
    return miyu_ga('calm', step, sway, bob)
def walk_back(f):
    step = ('left', 'stand', 'right', 'stand')[f]; bob = (0, -1, 0, -1)[f]; sway = (0, 1, 0, -1)[f]
    return back(step, sway, bob)
def walk_side(facing, f): return side(facing, (1, 2, 3, 2)[f], (0, -1, 0, -1)[f])

def groom(f):
    """At the mirror: a paw lifted to the cheek, then smoothing the ear with the bow."""
    a = miyu_ga('pleased' if f else 'calm')
    if f == 0: a.put(13, 21, 'lfd'); a.put(14, 21, 'lfd'); a.put(15, 20, 'ffd'); a.put(16, 19, 'ffd'); a.put(17, 19, 'fd')
    else: a.put(7, 24, 'lfd'); a.put(8, 25, 'lfd'); a.put(9, 25, 'fd'); a.put(10, 25, 'fd'); a.put(11, 24, 'ffd'); a.put(12, 24, 'fd'); a.put(13, 23, 'ffd'); a.put(14, 22, 'ffd'); a.put(15, 20, 'fffd'); a.put(16, 19, 'ffd')
    return a

def render(a): return a.render(PAL, LINES, LINE)

# ---------- the talk portrait, 48x48 ----------
def portrait(kind='calm'):
    a = Art(48, 48)
    # ears: tall, the tips rounded
    for i in range(15):
        w = 1 + i * 11 // 14; x0 = 9 - i * 4 // 14
        a.span(2 + i, x0, x0 + w, 'f', 'L', 'd' if i > 3 else None); a.span(2 + i, 38 - w + i * 4 // 14, 38 + i * 4 // 14, 'f', 'l' if i > 3 else None, 'd')
        if 4 <= i <= 13: a.span(2 + i, x0 + 2, x0 + w - 2, 'e'); a.span(2 + i, 38 - w + i * 4 // 14 + 2, 38 + i * 4 // 14 - 2, 'e')
    a.put(2, 9, 'L'); a.put(2, 38, 'l')
    # head: round, a tuft at each cheek
    for y in range(11, 44):
        xs = [x for x in range(48) if ((x + .5 - 24) / 19.5) ** 2 + ((y + .5 - 27.5) / 16.5) ** 2 <= 1]
        if xs: a.span(y, xs[0], xs[-1], 'f', 'LL' if y < 26 else 'll', 'ddd' if y > 20 else 'dd')
    a.put(31, 3, 'L'); a.put(33, 3, 'l'); a.put(31, 44, 'd'); a.put(33, 44, 'd')
    for y in range(14, 19): a.put(y, 13 - (y - 14), 'lll')
    # eyes: wide half-moons, light above and deeper below, a slit pupil, a wing at the outer corner
    def eye(x, right, rows):
        for i, r in enumerate(rows): a.put(24 + i, x, (r[::-1] if right else r))
    calm = ['wwwwwwwww', 'wggwppwww', 'wggwppwww', 'iiiippiii', ' iiippii ', '  iiiii  ']
    if kind == 'calm':
        for x in (8, 31):
            for i, r in enumerate(calm): a.put(24 + i, x, r)
        a.put(23, 7, 'L'); a.put(22, 6, 'L'); a.put(23, 40, 'L'); a.put(22, 41, 'L')
    elif kind == 'pleased':
        for x in (8, 31): a.put(25, x + 2, 'LLLLL'); a.put(26, x + 1, 'L     L'); a.put(27, x, 'L       L')
    elif kind == 'shy':
        for x in (8, 31):
            for i, r in enumerate(['wwwwwwwww', 'ppwggwwww', 'ppwggwwww', 'ppiiiiiii', ' piiiiii ', '  iiiii  ']): a.put(24 + i, x, r)
    elif kind == 'surprised':
        for x in (8, 31):
            for i, r in enumerate(['  wwwww  ', ' wwwwwww ', 'wwggwwwww', 'wwggpwwww', 'wwwwpwwww', 'iwwwwwwii', ' iiiiiii ', '  iiiii  ']): a.put(22 + i, x, r)
    elif kind == 'sleepy':
        for x in (8, 31): a.put(26, x, 'LLLLLLLLL'); a.put(27, x + 1, 'iiiiiii'); a.put(28, x + 2, 'iiiii')
    # nose, mouth, whiskers, cheeks
    a.put(32, 23, 'nnn'); a.put(33, 24, 'n')
    if kind == 'pleased': a.put(34, 21, 'm     m'); a.put(35, 22, 'mm mm'); a.put(34, 24, 'm')
    elif kind == 'surprised': a.put(35, 23, 'mmm'); a.put(36, 23, 'mpm'); a.put(37, 23, 'mmm')
    elif kind == 'shy': a.put(34, 24, 'm'); a.put(35, 23, 'mm')
    elif kind == 'sleepy': a.put(34, 24, 'm'); a.put(35, 23, 'mmm')
    else: a.put(34, 24, 'm'); a.put(35, 25, 'mmm'); a.put(34, 28, 'm'); a.put(33, 29, 'm')     # the smirk, one corner up
    blush = ['bbbbb', 'bbbbb'] if kind != 'shy' else ['bbbbbbb', 'bRbRbRb', 'bbbbbbb']
    for i, r in enumerate(blush): a.put(32 + i, 6 if kind != 'shy' else 5, r); a.put(32 + i, 37 if kind != 'shy' else 36, r)
    # the velvet bow at the ear, with its pearl
    for i, r in enumerate([' RRR   rrr ', 'RRRrr rrrrq', 'RRrrrccrrrq', 'Rrrrrccrrqq', ' rrrq qrrq ', ' rq     rq ']): a.put(7 + i, 33, r)
    # the ribbon at the throat
    a.put(44, 16, 'RRrrrrrrrrrrrrqq'); a.put(45, 19, 'rrrrccrrqq'); a.put(46, 23, 'cC'); a.put(47, 23, 'cC')
    return a
