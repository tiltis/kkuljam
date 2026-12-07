"""화면 틀 도트 그림을 굽는다. 대화 상자, 단추, 입력 칸, 말풍선의 테두리가 여기서 나온다.

쓰는 법: python 아트원본/화면틀/틀_굽기.py
결과: 앱_웹시제품/art/ui/*.png 과 미리 보기 아트원본/화면틀/틀_견본.png

그림 한 칸은 화면에서 2픽셀이다(pixel.css 의 --px). 틀은 가운데가 한 가지 색이라 아홉 조각으로 늘여 쓴다.
외곽선은 검정이 아니라 칠보다 어두운 갈색이고, 위와 왼쪽에 밝은 줄, 아래와 오른쪽에 어두운 줄을 한 칸씩 둔다.
"""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / '앱_웹시제품' / 'art' / 'ui'
HERE = pathlib.Path(__file__).resolve().parent
CLEAR = (0, 0, 0, 0)


def rgba(c, a=255):
    c = c.lstrip('#')
    return (int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16), a)


def body(w, h, r, top=0, bottom=0):
    """모서리를 r칸 깎은 덩어리. top, bottom 은 위아래로 비워 두는 줄 수."""
    cells = set()
    for y in range(top, h - bottom):
        for x in range(w):
            dx = min(x, w - 1 - x)
            dy = min(y - top, h - bottom - 1 - y)
            if dx + dy >= r:
                cells.add((x, y))
    return cells


def shrink(cells):
    """여덟 방향 이웃이 모두 덩어리 안인 칸만 남긴다. 계단 모서리가 한 칸 두껍게 남는다."""
    near = [(-1, -1), (0, -1), (1, -1), (-1, 0), (1, 0), (-1, 1), (0, 1), (1, 1)]
    return {(x, y) for (x, y) in cells if all((x + a, y + b) in cells for a, b in near)}


def frame(name, size, r, line, fill, light=None, dark=None, side=0, side_fill=None, top=0, shade=None):
    """line 외곽선, fill 면, light 위·왼쪽 안줄, dark 아래·오른쪽 안줄,
    side 아래로 보이는 옆면의 줄 수(단추 두께), top 위로 비워 둔 줄 수(눌린 단추), shade 바닥 그림자 한 줄."""
    w = h = size
    im = Image.new('RGBA', (w, h), CLEAR)
    shadow_rows = 1 if shade else 0
    whole = body(w, h, r, top, shadow_rows)
    if shade:
        for (x, y) in whole:
            if (x, y + 1) not in whole and y + 1 < h:
                im.putpixel((x, y + 1), rgba(*shade))
    inner = shrink(whole)
    for p in whole:
        im.putpixel(p, rgba(line))
    face = set(inner)
    if side:
        low = max(y for _, y in inner)
        edge = {(x, y) for (x, y) in inner if y > low - side}
        for p in edge:
            im.putpixel(p, rgba(side_fill))
        face -= edge
    for p in face:
        im.putpixel(p, rgba(fill))
    for (x, y) in face:
        up, left = (x, y - 1) not in face, (x - 1, y) not in face
        down, right = (x, y + 1) not in face, (x + 1, y) not in face
        if light and (up or left) and not (down or right):
            im.putpixel((x, y), rgba(light))
        elif dark and (down or right) and not (up or left):
            im.putpixel((x, y), rgba(dark))
    OUT.mkdir(parents=True, exist_ok=True)
    im.save(OUT / (name + '.png'), optimize=True)
    return im


def tail(name, line, fill, dark=None):
    """말풍선 꼬리. 풍선 아래 외곽선 줄을 덮고 내려오는 계단이다. 위가 풍선 쪽."""
    rows = ['#fffff#', '.#fff#.', '..#f#..', '...#...']
    im = Image.new('RGBA', (7, 4), CLEAR)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '#':
                im.putpixel((x, y), rgba(line))
            elif ch == 'f':
                im.putpixel((x, y), rgba(fill))
    im.save(OUT / (name + '.png'), optimize=True)
    return im


def mark(name, rows, colours):
    im = Image.new('RGBA', (len(rows[0]), len(rows)), CLEAR)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in colours:
                im.putpixel((x, y), rgba(colours[ch]))
    im.save(OUT / (name + '.png'), optimize=True)
    return im


INK = '#4f3d36'      # 큰 틀의 외곽선: 주민 그림의 선과 같은 계열의 어두운 갈색
made = {}
# 대화 상자와 창: 양피지
made['panel'] = frame('panel', 14, 3, INK, '#fbf2d9', light='#fffaea', dark='#e9d9b4')
# 이름표: 대화 상자 위에 걸치는 작은 판
made['tab'] = frame('tab', 10, 2, INK, '#f2d9a2', light='#fbe9bf', dark='#dcbd82')
# 단추 세 가지. 아래로 두 칸 두께가 보이고, 누르면 한 칸 내려앉는다.
for key, fill, light, dark, side in (
        ('leaf', '#6c9774', '#8fb593', '#5b8565', '#41654f'),
        ('wood', '#ddb986', '#efd3a6', '#cda672', '#a27d52'),
        ('paper', '#f8eccd', '#fff8e4', '#e8d8b0', '#c9b388')):
    made['plate-' + key] = frame('plate-' + key, 12, 2, INK, fill, light=light, dark=dark, side=2, side_fill=side)
    made['plate-' + key + '-down'] = frame('plate-' + key + '-down', 12, 2, INK, fill, light=dark, dark=light, side=1, side_fill=side, top=1)
# 입력 칸: 안으로 들어간 면
made['field'] = frame('field', 10, 2, '#8a745c', '#fffcf0', light='#e4d6b5', dark='#fffcf0')
# 말풍선: 주민은 양피지, 나는 풀빛. 외곽선은 칠보다 한 단계 어두운 색.
made['bubble-in'] = frame('bubble-in', 12, 2, '#a88f6a', '#fdf5e0', light='#fffbee', dark='#efe1bf', shade=('#6b5a45', 70))
made['bubble-out'] = frame('bubble-out', 12, 2, '#7d9c7e', '#dcebd2', light='#ecf5e3', dark='#c6dcbd', shade=('#4d6650', 70))
made['tail-panel'] = tail('tail-panel', INK, '#fbf2d9')
# 표시: 고르는 화살표, 뒤로, 접고 펴기, 체크
made['mark-go'] = mark('mark-go', ['#...', '##..', '###.', '####', '###.', '##..', '#...'], {'#': INK})
made['mark-go-leaf'] = mark('mark-go-leaf', ['#...', '##..', '###.', '####', '###.', '##..', '#...'], {'#': '#3f6b52'})
made['mark-back'] = mark('mark-back', ['...#', '..##', '.###', '####', '.###', '..##', '...#'], {'#': '#3f6b52'})
made['mark-down'] = mark('mark-down', ['#######', '.#####.', '..###..', '...#...'], {'#': '#6e5f50'})
made['mark-up'] = mark('mark-up', ['...#...', '..###..', '.#####.', '#######'], {'#': '#6e5f50'})
made['mark-check'] = mark('mark-check', ['......#', '.....##', '#...##.', '##.##..', '.###...', '..#....'], {'#': '#fffbee'})

# 미리 보기: 네 배로 키워 한 장에
scale, pad = 4, 6
width = sum(im.width * scale + pad for im in made.values()) + pad
height = max(im.height for im in made.values()) * scale + pad * 2
sheet = Image.new('RGBA', (width, height), rgba('#cbbf9d'))
x = pad
for im in made.values():
    big = im.resize((im.width * scale, im.height * scale), Image.NEAREST)
    sheet.alpha_composite(big, (x, pad))
    x += big.width + pad
sheet.save(HERE / '틀_견본.png')
print('구운 틀', len(made), '장:', ', '.join(made))
