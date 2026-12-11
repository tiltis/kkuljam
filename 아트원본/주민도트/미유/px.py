"""Hand-placed pixel sprites. A picture is a grid of palette letters put down run by run; the outline is added
afterwards and takes the dark tone of whatever it touches (fur, ribbon, cream), so no part gets a flat black line."""
from PIL import Image

def rgb(h, a=255): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (a,)

class Art:
    def __init__(self, w=32, h=32):
        self.w, self.h = w, h; self.g = [['.'] * w for _ in range(h)]
    def put(self, y, x, s):
        for i, ch in enumerate(s):
            if ch != ' ' and 0 <= x + i < self.w and 0 <= y < self.h: self.g[y][x + i] = ch
        return self
    def rows(self, y, x, lines):
        for i, s in enumerate(lines): self.put(y + i, x, s)
        return self
    def span(self, y, x0, x1, fill, left=None, right=None):
        # one row of a body: fill, with a lit pixel at the left end and shade at the right end
        for x in range(x0, x1 + 1): self.g[y][x] = fill
        if left: self.put(y, x0, left)
        if right: self.put(y, x1 - len(right) + 1, right)
        return self
    def copy(self):
        a = Art(self.w, self.h); a.g = [r[:] for r in self.g]; return a
    def shift(self, dx=0, dy=0):
        a = Art(self.w, self.h)
        for y in range(self.h):
            for x in range(self.w):
                if self.g[y][x] != '.' and 0 <= x + dx < self.w and 0 <= y + dy < self.h: a.g[y + dy][x + dx] = self.g[y][x]
        return a
    def over(self, other):
        a = self.copy()
        for y in range(self.h):
            for x in range(self.w):
                if other.g[y][x] != '.': a.g[y][x] = other.g[y][x]
        return a
    def mirror(self):
        a = Art(self.w, self.h)
        for y in range(self.h): a.g[y] = self.g[y][::-1]
        return a
    def render(self, pal, lines, default_line):
        im = Image.new('RGBA', (self.w, self.h), (0, 0, 0, 0)); px = im.load()
        for y in range(self.h):
            for x in range(self.w):
                ch = self.g[y][x]
                if ch != '.': px[x, y] = rgb(pal[ch]); continue
                for dx, dy in ((0, 1), (1, 0), (0, -1), (-1, 0)):
                    xx, yy = x + dx, y + dy
                    if 0 <= xx < self.w and 0 <= yy < self.h and self.g[yy][xx] != '.':
                        px[x, y] = rgb(lines.get(self.g[yy][xx], default_line)); break
        return im

def scale(im, s): return im.resize((im.width * s, im.height * s), Image.NEAREST)
