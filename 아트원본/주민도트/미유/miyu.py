"""Miyu, the black cat: three design candidates drawn by hand as game sprites (32x32).
ga: sleek, a velvet bow at one ear, pearl at the throat, a long raised tail with a curled tip.
na: fluffy cheeks and a cream bib, a crescent charm, heavy-lidded eyes, a plume tail swept round the feet.
da: large ears, a big bow behind the neck, a crescent pin, round bright eyes, a tightly curled tail."""
import sys
from px import Art, rgb, scale
from PIL import Image

PAL = {  # blue-violet black fur: never pure black, so the form shows at night
    'f': '#3b3660', 'l': '#5d5890', 'L': '#8983bd', 'd': '#29253f', 'e': '#b56a9c',
    'w': '#e6dcff', 'i': '#b79cf5', 'p': '#1a1630', 'g': '#ffffff', 'n': '#f0a3c0', 'm': '#c9b3d6', 'b': '#a85a8c',
    'r': '#a2437f', 'R': '#d977ae', 'q': '#6f2c58', 'c': '#fff2d8', 'C': '#e3cfa8', 's': '#d5dbee', 'S': '#9aa3c4',
    'y': '#ffe9a6', 'Y': '#f2c66a'}
LINES = {'r': '#4a1c3c', 'R': '#4a1c3c', 'q': '#4a1c3c', 'c': '#8a7460', 'C': '#8a7460', 's': '#5a6182', 'S': '#5a6182', 'e': '#3a1f38', 'y': '#8a6a30', 'Y': '#8a6a30'}
LINE = '#15122a'
PAL_NA = dict(PAL, f='#42345c', l='#66538a', L='#9480b8', d='#2c2340', w='#e9e6f5', i='#c4c8e6')     # warmer violet fur, silver eyes
PAL_DA = dict(PAL, f='#343a5e', l='#56609a', L='#8690c6', d='#242842', w='#fff4c8', i='#f6d27a')     # bluer fur, cream-gold eyes

def body_ga():
    a = Art()
    # ears: pointed, the tips rounded off
    a.put(2, 10, 'L'); a.put(2, 21, 'l')
    a.put(3, 9, 'Lff'); a.put(3, 20, 'lfd')
    a.put(4, 9, 'lfef'); a.put(4, 19, 'fefd')
    a.put(5, 8, 'Lfeef'); a.put(5, 19, 'feefd')
    # head: small and round, wider at the cheeks
    a.span(6, 9, 22, 'f', 'LL', 'd'); a.put(6, 10, 'ef'); a.put(6, 20, 'fe')
    a.span(7, 8, 23, 'f', 'L', 'd')
    for y in range(8, 13): a.span(y, 7, 24, 'f', 'L' if y < 10 else 'l', 'dd')
    a.span(13, 8, 23, 'f', 'l', 'dd'); a.span(14, 10, 21, 'f', 'l', 'ddd'); a.span(15, 12, 19, 'd')
    a.put(7, 10, 'lll'); a.put(8, 8, 'll')                    # light on the brow
    # body: narrow chest, a little wider at the hips, front paws together
    for y in (17, 18, 19): a.span(y, 13, 18, 'f', 'l', 'd')
    for y in (20, 21, 22, 23): a.span(y, 12, 19, 'f', 'l', 'd')
    for y in (24, 25): a.span(y, 11, 20, 'f', 'l', 'dd')
    a.span(26, 11, 20, 'f', 'd', 'dd')
    for y in range(22, 27): a.put(y, 15, 'dd')                # the line between the front legs
    # throat ribbon with a pearl drop
    a.put(16, 13, 'Rrrrrq'); a.put(17, 15, 'cC')
    return a

def feet(kind='stand'):
    a = Art(); up = {'stand': (0, 0), 'left': (1, 0), 'right': (0, 1)}[kind]
    for x0, lifted, lit in ((12, up[0], 'l'), (17, up[1], 'f')):
        a.put(27, x0, lit + 'fd')
        if not lifted: a.put(28, x0, 'dfd')
    return a

def eyes_moon(a, kind='calm'):
    # half-moon eyes: flat lid on top, round below, a small wing at the outer corner; the pupil is a slit
    L, R = 10, 18
    if kind == 'calm':
        a.put(9, L, 'wgpw'); a.put(10, L, 'iipi'); a.put(11, L + 1, 'ii'); a.put(8, L - 1, 'L')
        a.put(9, R, 'gpww'); a.put(10, R, 'ipii'); a.put(11, R + 1, 'ii'); a.put(8, R + 4, 'L')
    elif kind == 'pleased':     # closed in a smile, drawn light on dark fur
        a.put(9, L + 1, 'LL'); a.put(10, L, 'L  L'); a.put(9, R + 1, 'LL'); a.put(10, R, 'L  L')
    elif kind == 'shy':         # looking away
        a.put(9, L, 'pgww'); a.put(10, L, 'piii'); a.put(11, L + 1, 'ii'); a.put(9, R, 'pgww'); a.put(10, R, 'piii'); a.put(11, R + 1, 'ii')
    elif kind == 'surprised':   # round and wide, the slit gone small
        a.put(8, L, 'wwww'); a.put(9, L, 'wgww'); a.put(10, L, 'wpwi'); a.put(11, L, 'iiii'); a.put(8, R, 'wwww'); a.put(9, R, 'wgww'); a.put(10, R, 'ipww'); a.put(11, R, 'iiii')
    elif kind == 'sleepy':      # lids nearly shut
        a.put(10, L, 'LLLL'); a.put(11, L + 1, 'ii'); a.put(10, R, 'LLLL'); a.put(11, R + 1, 'ii')
    elif kind == 'sad':         # the inner lid lifted, eyes wet
        a.put(9, L + 2, 'ww'); a.put(10, L, 'wgpw'); a.put(11, L, 'iiii'); a.put(9, R, 'ww'); a.put(10, R, 'wpgw'); a.put(11, R, 'iiii')
    elif kind == 'sleep':       # asleep: shut lids curving down, the opposite of the pleased arc
        a.put(10, L, 'L  L'); a.put(11, L + 1, 'LL'); a.put(10, R, 'L  L'); a.put(11, R + 1, 'LL')

def face_ga(kind='calm'):
    a = Art(); eyes_moon(a, kind)
    a.put(12, 15, 'nn')
    if kind == 'pleased': a.put(13, 14, 'm  m'); a.put(14, 15, 'mm')
    elif kind == 'surprised': a.put(13, 15, 'pp')
    elif kind == 'sad': a.put(13, 15, 'mm'); a.put(14, 14, 'm  m')
    elif kind == 'shy': a.put(13, 15, 'm')
    elif kind == 'calm': a.put(13, 17, 'm')                  # one corner lifted: the small smirk
    elif kind == 'sleep': a.put(13, 15, 'mm')
    if kind == 'shy': a.put(12, 8, 'bbb'); a.put(12, 21, 'bbb'); a.put(13, 9, 'bbb'); a.put(13, 20, 'bbb')
    else: a.put(12, 8, 'bb'); a.put(12, 22, 'bb')
    return a

def bow_ear(x=21, y=3):
    a = Art(); a.put(y, x, 'RR rr'); a.put(y + 1, x, 'Rrcrq'); a.put(y + 2, x, 'rq rq'); return a

def tail_ga(sway=0):
    a = Art()
    pts = [(26, 21, 'fd'), (25, 22, 'ffd'), (24, 24, 'fd'), (23, 25, 'fd'), (22, 26, 'fd'), (21, 26, 'lfd'), (20, 27, 'fd'), (19, 27, 'lfd'), (18, 28, 'fd'),
           (17, 28, 'lfd'), (16, 29, 'fd'), (15, 29, 'fd'), (14, 27, 'Lff'), (15, 26, 'Lf'), (16, 26, 'd')]
    for y, x, s in pts: a.put(y, x + (sway if y < 20 else 0), s)
    return a

def miyu_ga(face='calm', step='stand', sway=0, bob=0):
    top = body_ga().over(face_ga(face)).over(bow_ear())
    return tail_ga(sway).over(feet(step)).over(top.shift(0, bob) if bob else top)

# ---------- na: fluffy ----------
def miyu_na(face='calm'):
    a = Art()
    a.put(3, 9, 'L'); a.put(3, 22, 'l')
    a.put(4, 8, 'Lff'); a.put(4, 21, 'ffd'); a.put(5, 8, 'lfef'); a.put(5, 20, 'fefd'); a.put(6, 7, 'Lfeeff'); a.put(6, 19, 'ffeefd')
    a.span(7, 7, 24, 'f', 'LL', 'd'); a.span(8, 7, 24, 'f', 'L', 'd')
    a.span(9, 6, 25, 'f', 'L', 'dd'); a.span(10, 5, 26, 'f', 'L', 'dd'); a.span(11, 6, 25, 'f', 'l', 'dd')
    a.span(12, 4, 27, 'f', 'L', 'dd'); a.span(13, 6, 25, 'f', 'l', 'dd'); a.span(14, 8, 23, 'f', 'l', 'dd'); a.span(15, 10, 21, 'f', 'd', 'ddd')   # cheek tufts at rows 10 and 12
    a.put(8, 9, 'lll')
    # lidded half-moons: two rows only, a long wing
    a.put(10, 10, 'wgpw'); a.put(11, 11, 'ii'); a.put(9, 8, 'LL'); a.put(10, 18, 'gpww'); a.put(11, 19, 'ii'); a.put(9, 22, 'LL')
    a.put(12, 15, 'nn'); a.put(13, 8, 'bb'); a.put(13, 22, 'bb')
    for y in (17, 18): a.span(y, 11, 20, 'f', 'l', 'd')
    for y in range(19, 27): a.span(y, 10, 21, 'f', 'l', 'dd')
    # thin silver collar, a crescent charm on the dark fur, a small cream bib under it
    a.put(16, 12, 'sSSSSSSs'); a.put(17, 15, 'Yy'); a.put(18, 14, 'Y'); a.put(19, 15, 'Yy')
    a.put(21, 14, 'cccC'); a.put(22, 13, 'cccccC'); a.put(23, 14, 'cccC'); a.put(24, 15, 'cC')
    for y in range(25, 27): a.put(y, 15, 'dd')
    a.put(27, 10, 'lffd'); a.put(28, 10, 'dffd'); a.put(27, 18, 'fffd'); a.put(28, 18, 'dffd')
    # plume tail swept round to the front
    t = Art()
    for y, x, s in ((22, 22, 'fd'), (23, 22, 'ffd'), (24, 22, 'fffd'), (25, 21, 'lfffd'), (26, 19, 'Llffffd'), (27, 17, 'Llfffffd'), (28, 16, 'lfffffd'), (29, 17, 'ddddd')): t.put(y, x, s)
    return a.over(t)

# ---------- da: big ears, neck bow ----------
def miyu_da(face='calm'):
    a = Art()
    a.put(1, 9, 'L'); a.put(1, 22, 'l'); a.put(2, 8, 'Lff'); a.put(2, 21, 'ffd'); a.put(3, 8, 'lfef'); a.put(3, 20, 'fefd')
    a.put(4, 7, 'Lfeeff'); a.put(4, 19, 'ffeefd'); a.put(5, 7, 'lfeeeff'); a.put(5, 18, 'ffeeefd')
    a.span(6, 8, 23, 'f', 'LL', 'd'); a.put(6, 9, 'ee'); a.put(6, 21, 'ee')
    for y in range(7, 14): a.span(y, 7, 24, 'f', 'L' if y < 10 else 'l', 'dd')
    a.span(14, 9, 22, 'f', 'l', 'dd'); a.span(15, 11, 20, 'd')
    a.put(7, 10, 'lll')
    # crescent pin at the base of one ear
    a.put(4, 12, 'Yy'); a.put(5, 12, 'Y'); a.put(6, 12, 'Yy')
    # round bright eyes glancing to one side
    for x in (10, 18): a.put(9, x, 'wwww'); a.put(10, x, 'wgpw'); a.put(11, x, 'iipi'); a.put(12, x + 1, 'ii')
    a.put(12, 15, 'n'); a.put(13, 15, 'nn'); a.put(14, 14, 'm  m'); a.put(13, 8, 'bb'); a.put(13, 22, 'bb')
    # the bow sits behind the neck and shows on both sides
    a.put(15, 7, 'RRr'); a.put(16, 6, 'Rrrrq'); a.put(17, 7, 'rqq'); a.put(15, 22, 'Rrq'); a.put(16, 21, 'rrrrq'); a.put(17, 22, 'rqq'); a.put(16, 12, 'rrrccrrr')
    for y in (17, 18, 19): a.span(y, 13, 18, 'f', 'l', 'd')
    for y in range(20, 24): a.span(y, 12, 19, 'f', 'l', 'd')
    for y in range(24, 27): a.span(y, 11, 20, 'f', 'l', 'dd')
    for y in range(22, 27): a.put(y, 15, 'dd')
    a.put(27, 12, 'lfd'); a.put(28, 12, 'dfd'); a.put(27, 17, 'ffd'); a.put(28, 17, 'dfd')
    # tail with a tight curl at the tip
    t = Art()
    for y, x, s in ((26, 21, 'fd'), (25, 22, 'fd'), (24, 23, 'fd'), (23, 24, 'fd'), (22, 25, 'fd'), (21, 25, 'lfd'), (20, 26, 'fd'), (19, 25, 'Lff fd'), (18, 25, 'Lf ffd'), (17, 25, 'Lffd'), (20, 28, 'fd'), (21, 28, 'd')): t.put(y, x, s)
    return t.over(a)

if __name__ == '__main__':
    S = 8; ims = [miyu_ga().render(PAL, LINES, LINE), miyu_na().render(PAL_NA, LINES, LINE), miyu_da().render(PAL_DA, LINES, LINE)]
    sheet = Image.new('RGBA', (3 * 32 * S, 32 * S + 32 * 2), rgb('#8fd45a'))
    for k, im in enumerate(ims):
        sheet.alpha_composite(scale(im, S), (k * 32 * S, 0)); sheet.alpha_composite(scale(im, 2), (k * 32 * S + 96, 32 * S))
    sheet.save(sys.argv[1] if len(sys.argv) > 1 else 'miyu_try.png'); print('ok')
