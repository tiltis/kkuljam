"""Soft clay for the residents: shapes are distance fields that melt into each other, then become a mesh.

A piece is built from a few rounded forms (ellipsoids, tapering limbs, rings) joined with a blend radius,
so a cheek runs into a head and a shoulder into a body without a seam. The surface is taken from the
field with marching cubes, each vertex is pulled exactly onto the surface, and its normal is the field's
own gradient. Needs numpy and scikit-image.
"""
import math
import numpy as np
from skimage import measure

PI = math.pi
TAU = math.tau


def V(x):
    return np.asarray(x, dtype=float)


def euler(x=0.0, y=0.0, z=0.0):
    """Rotation matrix for the same angle order the joints use (see quat() in build_residents)."""
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return rx @ ry @ rz


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.clip(.5 + .5 * (b - a) / k, 0, 1)
    return b * (1 - h) + a * h - k * h * (1 - h)


# ---- forms: each returns f(points Nx3) -> signed distance, negative inside ----
def ball(c, r):
    c = V(c)
    return lambda P: np.linalg.norm(P - c, axis=1) - r


def ell(c, r, rot=None):
    c = V(c); r = V(r); R = None if rot is None else euler(*rot)
    rmin = float(r.min())
    def f(P):
        q = P - c
        if R is not None:
            q = q @ R
        k0 = np.linalg.norm(q / r, axis=1); k1 = np.linalg.norm(q / (r * r), axis=1)
        return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -rmin)
    return f


def limb(a, b, ra, rb):
    """A rounded limb from a to b whose thickness runs from ra to rb."""
    a = V(a); b = V(b); ab = b - a; L2 = float(ab @ ab) or 1e-9
    def f(P):
        t = np.clip(((P - a) @ ab) / L2, 0, 1)
        return np.linalg.norm(P - (a + np.outer(t, ab)), axis=1) - (ra + (rb - ra) * t)
    return f


def strand(points, radii):
    """Limbs joined end to end along a path."""
    parts = [limb(points[i], points[i + 1], radii[i], radii[i + 1]) for i in range(len(points) - 1)]
    def f(P):
        d = parts[0](P)
        for s in parts[1:]:
            d = np.minimum(d, s(P))
        return d
    return f


def ring(c, R, r, axis=(0, 1, 0)):
    c = V(c); n = V(axis) / np.linalg.norm(axis)
    def f(P):
        q = P - c; h = q @ n
        return np.hypot(np.linalg.norm(q - np.outer(h, n), axis=1) - R, h) - r
    return f


def slab(c, half, r, rot=None):
    """A box with rounded edges."""
    c = V(c); half = V(half) - r; R = None if rot is None else euler(*rot)
    def f(P):
        q = P - c
        if R is not None:
            q = q @ R
        d = np.abs(q) - half
        return np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(axis=1), 0) - r
    return f


def above(y):
    """Everything above height y (used to cut a flat base)."""
    return lambda P: y - P[:, 1]


def below(y):
    return lambda P: P[:, 1] - y


def squeezed(f, scale, centre=(0, 0, 0)):
    """The same form squeezed along the axes (scale < 1 makes it thinner on that axis)."""
    s = V(scale); c = V(centre); k = float(s.min())
    return lambda P: f((P - c) / s + c) * k


def turned(f, rot, pivot=(0, 0, 0)):
    R = euler(*rot); p = V(pivot)
    return lambda P: f((P - p) @ R + p)


def moved(f, by):
    t = V(by)
    return lambda P: f(P - t)


class Blend:
    """Forms joined (add), carved (cut) or trimmed (keep) with a blend radius k in metres."""
    def __init__(self, first=None):
        self.parts = [] if first is None else [(1, first, 0.0)]

    def add(self, f, k=0.0):
        self.parts.append((1, f, k)); return self

    def cut(self, f, k=0.0):
        self.parts.append((-1, f, k)); return self

    def keep(self, f, k=0.0):
        self.parts.append((0, f, k)); return self

    def __call__(self, P):
        d = None
        for s, f, k in self.parts:
            v = f(P)
            if d is None:
                d = v
            elif s == 1:
                d = smin(d, v, k)
            elif s == -1:
                d = -smin(-d, v, k)
            else:
                d = -smin(-d, -v, k)
        return d


def gradient(f, P, e=8e-4):
    g = np.empty_like(P)
    for i in range(3):
        d = np.zeros(3); d[i] = e
        g[:, i] = (f(P + d) - f(P - d)) / (2 * e)
    return g


def extent(f, lo=(-1.0, -.7, -1.0), hi=(1.0, 1.4, 1.0), step=.03):
    """A tight box around the form."""
    axes = [np.arange(lo[i], hi[i] + step, step) for i in range(3)]
    G = np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 3)
    inside = G[f(G) < step * .9]
    if not len(inside):
        raise ValueError('nothing inside the search box')
    return inside.min(0) - step * 1.5, inside.max(0) + step * 1.5


def surface(f, voxel=.016, lo=None, hi=None):
    """Vertices on the surface, unit normals and triangles."""
    if lo is None:
        lo, hi = extent(f)
    lo = V(lo); hi = V(hi)
    n = np.maximum(2, np.ceil((hi - lo) / voxel).astype(int) + 1)
    axes = [lo[i] + voxel * np.arange(n[i]) for i in range(3)]
    G = np.stack(np.meshgrid(*axes, indexing='ij'), -1).reshape(-1, 3)
    D = f(G).reshape(n)
    v, tris, _, _ = measure.marching_cubes(D, 0.0, spacing=(voxel,) * 3, gradient_direction='ascent')
    v = v + lo
    for _ in range(4):
        g = gradient(f, v); d = f(v)
        v = v - g * (d / np.maximum((g * g).sum(1), 1e-12))[:, None]
    nrm = gradient(f, v)
    nrm /= np.maximum(np.linalg.norm(nrm, axis=1), 1e-12)[:, None]
    # Counter-clockwise seen from outside, so a double-sided material lights the outer face with the outward normal.
    return v, nrm, tris[:, ::-1]


class Skin:
    """Where the front of a piece is, seen from a child joint that sits `at` inside it.

    skin(x, y) gives the depth z of the surface in the child's own coordinates, skin.normal(x, y) the
    way it faces. Eyes, cheeks and mouths are laid on it so they follow the curve of the face."""
    def __init__(self, field, at=(0, 0, 0), reach=.7):
        self.f = field; self.at = V(at); self.reach = reach

    def depth(self, xy):
        xy = np.atleast_2d(V(xy)); n = len(xy)
        lo = np.full(n, self.at[2]); hi = np.full(n, self.at[2] + self.reach)
        P = np.column_stack([xy[:, 0] + self.at[0], xy[:, 1] + self.at[1], lo])
        for _ in range(34):
            mid = (lo + hi) / 2; P[:, 2] = mid
            inside = self.f(P) < 0
            lo = np.where(inside, mid, lo); hi = np.where(inside, hi, mid)
        return (lo + hi) / 2 - self.at[2]

    def __call__(self, x, y):
        return float(self.depth([[x, y]])[0])

    def points(self, xy, lift=0.0):
        xy = np.atleast_2d(V(xy)); z = self.depth(xy)
        P = np.column_stack([xy[:, 0], xy[:, 1], z])
        g = gradient(self.f, P + self.at)
        g /= np.maximum(np.linalg.norm(g, axis=1), 1e-12)[:, None]
        return P + g * lift, g


# ---- flat outlines for things painted on a face ----
def oval(cx, cy, rx, ry, power=2.0, n=28, tilt=0.0):
    """power 2 is an ellipse; 3 to 4 is a soft rounded rectangle."""
    out = []
    for i in range(n):
        t = TAU * i / n; c, s = math.cos(t), math.sin(t)
        x = rx * math.copysign(abs(c) ** (2 / power), c); y = ry * math.copysign(abs(s) ** (2 / power), s)
        out.append((cx + x * math.cos(tilt) - y * math.sin(tilt), cy + x * math.sin(tilt) + y * math.cos(tilt)))
    return out


def drop(cx, cy, w, h, n=26):
    """A teardrop, point up."""
    out = []
    for i in range(n):
        t = TAU * i / n; s = math.sin(t / 2)
        out.append((cx + w * .5 * math.sin(t) * s, cy + h * (.5 - s * s) + h * .0))
    return out


def smooth_path(points, per=7):
    """A curve through the points (Catmull-Rom)."""
    p = [V(q) for q in points]
    if len(p) < 3:
        return [tuple(p[0] + (p[-1] - p[0]) * i / per) for i in range(per + 1)]
    ext = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(ext) - 2):
        a, b, c, d = ext[i - 1], ext[i], ext[i + 1], ext[i + 2]
        for k in range(per):
            t = k / per
            out.append(tuple(.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)))
    out.append(tuple(p[-1]))
    return out
