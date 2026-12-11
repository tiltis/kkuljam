"""Jadu (자두), the flower deer: lovely and fond of dressing things up, Miyu's best friend.
Rosy fawn fur with cream spots, little antler nubs wound with a flower crown, ears that stick out sideways,
big sparkling eyes with lashes, a cream muzzle, and a mint ribbon at her neck. Same grid method as Miyu (px.py)."""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent / '미유'))
from px import Art

PAL = {
    'f': '#d99a78', 'l': '#ebb594', 'L': '#f6d2b4', 'd': '#b9775c', 'D': '#9a5f4a',
    'c': '#fff1dc', 'C': '#f1d9bd',                       # cream spots, muzzle and belly
    'e': '#f3a9b3', 'a': '#a77d5f', 'A': '#c99c78',       # inner ear, antler, antler light
    'k': '#3a2626', 'i': '#8a5236', 'j': '#c98a5a', 'p': '#2b1a1a', 'g': '#ffffff',
    'n': '#7a4038', 'm': '#a0645a', 'b': '#f59aa6',
    'P': '#f48fb1', 'Q': '#ffd0e0', 'Y': '#ffd86a', 'W': '#ffffff', 'G': '#7fbf7a',   # the crown: pink, light pink, yellow, white, leaf
    's': '#8fd3c0', 'S': '#c4efe3', 'T': '#5fa894',       # mint ribbon
    'h': '#6f4a3e'}
LINES = {'P': '#9a4a63', 'Q': '#9a4a63', 'Y': '#9a7a30', 'W': '#8a7a70', 'G': '#4a7a48', 's': '#3e7a6a', 'S': '#3e7a6a', 'T': '#3e7a6a',
         'c': '#8a6a52', 'C': '#8a6a52', 'e': '#8a4a50', 'a': '#5a3e2e', 'A': '#5a3e2e', 'h': '#3a2420'}
LINE = '#5a3428'

def rows(a, y0, spans, lit='l', shade='d'):
    for k, (x0, x1) in enumerate(spans):
        a.span(y0 + k, x0, x1, 'f'); a.put(y0 + k, x0, lit); a.put(y0 + k, x1, shade)

FACES = ('calm', 'pleased', 'sleep')

def head(a, kind='calm', top=0):
    t = top
    # antler nubs, a little forked, behind the crown
    a.put(1 + t, 10, 'a'); a.put(2 + t, 9, 'aA'); a.put(3 + t, 10, 'aA'); a.put(1 + t, 21, 'a'); a.put(2 + t, 21, 'Aa'); a.put(3 + t, 20, 'Aa')
    a.put(2 + t, 12, 'a'); a.put(2 + t, 19, 'a')
    # ears out to the sides, pink inside
    for k, (x0, x1) in enumerate([(3, 6), (1, 7), (2, 7), (4, 7)]): a.span(8 + k + t, x0, x1, 'f'); a.put(8 + k + t, x0, 'l')
    for k, (x0, x1) in enumerate([(25, 28), (24, 30), (24, 29), (24, 27)]): a.span(8 + k + t, x0, x1, 'f'); a.put(8 + k + t, x1, 'd')
    a.put(9 + t, 3, 'eeee'); a.put(10 + t, 4, 'eee'); a.put(9 + t, 25, 'eeee'); a.put(10 + t, 25, 'eee')
    rows(a, 4 + t, [(11, 20), (9, 22), (8, 23), (7, 24), (7, 24), (7, 24), (7, 24), (7, 24), (7, 24), (8, 23), (8, 23), (9, 22), (11, 20), (13, 18)])
    a.put(6 + t, 10, 'LLL'); a.put(7 + t, 9, 'LL')
    # the flower crown across the top of the head
    a.put(3 + t, 10, 'QP'); a.put(4 + t, 10, 'PPG'); a.put(3 + t, 14, 'WW'); a.put(4 + t, 13, 'GWYW'); a.put(3 + t, 18, 'YY'); a.put(4 + t, 17, 'GYYG')
    a.put(5 + t, 9, 'G'); a.put(5 + t, 12, 'G'); a.put(5 + t, 16, 'G'); a.put(5 + t, 20, 'G'); a.put(4 + t, 21, 'P'); a.put(4 + t, 9, 'G')
    # cream muzzle
    a.put(14 + t, 13, 'cccc'); a.put(15 + t, 12, 'Cccccc'); a.put(16 + t, 12, 'CccccC'); a.put(17 + t, 13, 'CccC')
    # eyes: big, round, sparkling, a lash at the outer top
    y = 9 + t
    if kind == 'calm':
        for x in (9, 18):
            for k, r in enumerate(['.kkk.', 'kgiik', 'kgppk', 'ipppi', 'jiigj', '.jjj.']): a.put(y + k, x, r.replace('.', ' '))
        a.put(y, 8, 'k'); a.put(y - 1, 7, 'k'); a.put(y, 23, 'k'); a.put(y - 1, 24, 'k')
    elif kind == 'pleased':
        for x in (9, 18): a.put(y + 2, x + 1, 'kkk'); a.put(y + 3, x, 'k'); a.put(y + 3, x + 4, 'k')
        a.put(y + 1, 8, 'k'); a.put(y + 1, 23, 'k')
    elif kind == 'sleep':
        for x in (9, 18): a.put(y + 3, x, 'k'); a.put(y + 3, x + 4, 'k'); a.put(y + 4, x + 1, 'kkk')
        a.put(y + 3, 8, 'k'); a.put(y + 3, 23, 'k')
    # nose, smile, blush
    a.put(14 + t, 15, 'nn')
    if kind == 'pleased': a.put(15 + t, 14, 'm'); a.put(15 + t, 17, 'm'); a.put(16 + t, 15, 'mm')
    elif kind == 'sleep': a.put(16 + t, 15, 'mm')
    else: a.put(15 + t, 14, 'm'); a.put(16 + t, 15, 'mm'); a.put(15 + t, 17, 'm')
    a.put(15 + t, 8, 'bbb'); a.put(15 + t, 21, 'bbb')

def body(a, step='stand'):
    rows(a, 18, [(11, 20), (10, 21), (10, 21), (10, 21), (10, 21), (11, 20), (11, 20)])
    a.put(20, 13, 'CccC'); a.put(21, 13, 'cccc'); a.put(22, 14, 'cc')      # cream chest
    a.put(19, 11, 'c'); a.put(22, 20, 'c'); a.put(23, 11, 'c'); a.put(24, 19, 'c')   # spots
    a.put(18, 12, 'ssSsss'); a.put(19, 14, 'sTs'); a.put(20, 14, 's s')       # mint ribbon at the neck
    for x0, up in ((11, step == 'left'), (18, step == 'right')):
        a.put(25 - up, x0, 'lfd'); a.put(26 - up, x0, 'lfd'); a.put(27 - up, x0, 'fhd'); a.put(28 - up, x0, 'hhh')
        if up: a.put(28, x0, '...')
    a.put(25, 14, '....'); a.put(26, 14, '....'); a.put(27, 14, '....')
    a.put(21, 22, 'cC'); a.put(22, 22, 'C')                                # the white tuft of her tail

def front(kind='calm', step='stand', sway=0, bob=0):
    b = Art(); body(b, step)
    h = Art(); head(h, kind)
    if bob: h = h.shift(0, bob)
    if sway: b.put(21, 22 + sway, 'cC')
    return b.over(h)

# ---------- side, facing right ----------
def side_head(a, kind='calm', bob=0):
    t = bob
    a.put(1 + t, 14, 'a'); a.put(2 + t, 13, 'aA'); a.put(3 + t, 14, 'A'); a.put(2 + t, 17, 'a'); a.put(3 + t, 17, 'a')     # antlers
    for k, (x0, x1) in enumerate([(6, 9), (5, 11), (6, 11)]): a.span(8 + k + t, x0, x1, 'f'); a.put(8 + k + t, x0, 'l')  # ear swept back
    a.put(9 + t, 6, 'eeee')
    rows(a, 4 + t, [(12, 19), (10, 21), (9, 22), (9, 23), (9, 25), (9, 26), (9, 26), (9, 26), (10, 26), (10, 25), (11, 23), (12, 21), (14, 19)])
    a.put(6 + t, 12, 'LLL')
    a.put(3 + t, 13, 'QPG'); a.put(4 + t, 12, 'GWYG'); a.put(3 + t, 17, 'YW'); a.put(4 + t, 16, 'GYG')                     # crown
    a.put(12 + t, 21, 'ccccc'); a.put(13 + t, 20, 'cccccc'); a.put(14 + t, 20, 'Ccccc')                                 # muzzle
    a.put(11 + t, 26, 'n'); a.put(14 + t, 24, 'mm')
    y = 8 + t
    if kind == 'calm':
        for k, r in enumerate(['.kk.', 'kgik', 'kppk', 'jppj', '.jj.']): a.put(y + k, 17, r.replace('.', ' '))
        a.put(y, 20, 'k'); a.put(y - 1, 20, 'k')
    elif kind == 'pleased': a.put(y + 2, 17, 'kkk'); a.put(y + 3, 16, 'k'); a.put(y + 3, 20, 'k')
    else: a.put(y + 3, 16, 'k'); a.put(y + 3, 20, 'k'); a.put(y + 4, 17, 'kkk')
    a.put(13 + t, 16, 'bb')

def side_body(a, step=0, bob=0):
    rows(a, 17 + bob, [(9, 21), (8, 22), (8, 22), (8, 22), (8, 22), (9, 21)])
    a.put(18 + bob, 11, 'c'); a.put(19 + bob, 15, 'c'); a.put(18 + bob, 18, 'c'); a.put(20 + bob, 12, 'c')                 # spots
    a.put(21 + bob, 15, 'CccC')
    a.put(17 + bob, 18, 'sSs'); a.put(18 + bob, 20, 'T')
    legs = {0: (9, 12, 17, 20), 1: (8, 13, 18, 21), 2: (10, 12, 17, 19), 3: (11, 11, 16, 19)}[step]
    for i, x0 in enumerate(legs):
        up = (step == 1 and i in (0, 3)) or (step == 3 and i in (1, 2))
        a.put(23 - up, x0, 'fd'); a.put(24 - up, x0, 'fd'); a.put(25 - up, x0, 'fd'); a.put(26 - up, x0, 'hh')
        if up: a.put(26, x0, '..')
    a.put(17 + bob, 7, 'cC'); a.put(16 + bob, 7, 'c')                                                                    # tail tuft

def side(facing='right', kind='calm', step=0, bob=0):
    b = Art(); side_body(b, step, bob)
    h = Art(); side_head(h, kind, bob)
    pic = b.over(h)
    return pic if facing == 'right' else pic.mirror()

def back(step='stand', sway=0, bob=0):
    a = Art(); body(a, step)
    for y in range(18, 25):
        for x in range(0, 32):
            if a.g[y][x] in 'cC' and not (y in (21, 22) and x >= 22): a.g[y][x] = 'f'
    a.put(19, 12, 'c'); a.put(21, 17, 'c'); a.put(23, 13, 'c'); a.put(20, 19, 'c'); a.put(18, 12, 'ssssss'); a.put(19, 15, 'TT')
    a.put(24, 15, 'cC'); a.put(23, 15, 'cc')                         # her tail from behind
    h = Art(); head(h, 'sleep')
    for y in range(5, 19):
        for x in range(5, 27):
            if h.g[y][x] in 'kmnbcC': h.g[y][x] = 'f'
    for y in range(8, 12):
        for x in range(0, 32):
            if h.g[y][x] == 'e': h.g[y][x] = 'd'
    h.put(15, 9, 'dddddddddddddd')
    if bob: h = h.shift(0, bob)
    return a.over(h)

def walk_front(face, f):
    step = ('left', 'stand', 'right', 'stand')[f]; bob = (0, -1, 0, -1)[f]
    return front(face, step, 0, bob)
def walk_back(f):
    step = ('left', 'stand', 'right', 'stand')[f]; bob = (0, -1, 0, -1)[f]
    return back(step, 0, bob)
def walk_side(facing, face, f): return side(facing, face, (1, 2, 3, 2)[f], (0, -1, 0, -1)[f])
