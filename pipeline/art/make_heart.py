"""Builds site/assets/heart.b64.txt (base64 of the binary mesh, so static hosts serve it as text): the glass heart.
Base shape: CC0 heart by OpenGameArt (opengameart.org/content/human-heart), decoded from its .blend and smoothed into heart.json (kept only as input).
Steps: cap the open vessels, voxelise to a distance field, add the vena cava, pulmonary veins and coronary arteries,
hollow it like blown glass, reopen the vessel ends, marching cubes, decimate to 140k triangles.
Needs: numpy scipy scikit-image trimesh networkx fast-simplification.  Run: python3 prototypes/orbit/make_heart.py"""
import json, numpy as np, trimesh, networkx as nx
from collections import Counter
from scipy import ndimage
from skimage.measure import marching_cubes
rng = np.random.default_rng(7)
h = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'heart_base.json')))
m = trimesh.Trimesh(np.array(h[0]['p']).reshape(-1,3), np.array(h[0]['i']).reshape(-1,3)); m.merge_vertices()
# cap the open vessel ends (remember them: they become openings again later)
e = Counter(tuple(sorted(x)) for x in m.edges); G = nx.Graph(); G.add_edges_from(k for k,v in e.items() if v==1)
ends = []; V = list(m.vertices); F = list(m.faces)
for comp in nx.connected_components(G):
    cyc = nx.cycle_basis(G.subgraph(comp))[0]; P = m.vertices[cyc]; c = P.mean(0); ci = len(V); V.append(c)
    for a, b in zip(cyc, cyc[1:] + cyc[:1]): F.append([a, b, ci])
    u,s,vt = np.linalg.svd(P - c); n = vt[2]
    if np.dot(n, c - m.centroid) < 0: n = -n                        # pointing out of the heart
    ends.append((c, n, np.linalg.norm(P - c, axis=1).mean()))
m = trimesh.Trimesh(np.array(V), np.array(F))
PITCH = .045; lo = m.bounds[0] - .6; hi = m.bounds[1] + .6
shape = np.ceil((hi - lo) / PITCH).astype(int) + 1
vox = m.voxelized(PITCH); filled = vox.copy().fill().matrix
inside = np.zeros(shape, bool); off = np.round((vox.translation - lo) / PITCH).astype(int)
sl = tuple(slice(o, o + s) for o, s in zip(off, filled.shape)); inside[sl] = filled
sdf = (ndimage.distance_transform_edt(~inside) - ndimage.distance_transform_edt(inside)) * PITCH
sdf = ndimage.gaussian_filter(sdf, 2.2)
X, Y, Z = np.meshgrid(*[lo[i] + np.arange(shape[i]) * PITCH for i in range(3)], indexing='ij')
def at(p):  # interpolate the field at points
    idx = ((np.atleast_2d(p) - lo) / PITCH).T; return ndimage.map_coordinates(sdf, idx, order=1, mode='nearest')
def grad(p, eps=.05):
    p = np.atleast_2d(p); g = np.stack([(at(p + eps*np.eye(3)[i]) - at(p - eps*np.eye(3)[i])) / (2*eps) for i in range(3)], 1)
    return g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
def smin(a, b, k):
    hh = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b * (1 - hh) + a * hh - k * hh * (1 - hh)
def capsule_into(field, a, b, r, k, mode='union'):
    pad = (max(r) if isinstance(r, tuple) else r) + k + .1; mn = np.floor((np.minimum(a, b) - pad - lo) / PITCH).astype(int).clip(0); mx = np.ceil((np.maximum(a, b) + pad - lo) / PITCH).astype(int) + 1
    s = tuple(slice(i, j) for i, j in zip(mn, mx)); P = np.stack([X[s], Y[s], Z[s]], -1)
    ba = b - a; t = np.clip(((P - a) @ ba) / (ba @ ba), 0, 1); d = np.linalg.norm(P - a - t[..., None] * ba, axis=-1) - (r[0] + (r[1] - r[0]) * t if isinstance(r, tuple) else r)
    field[s] = smin(field[s], d, k) if mode == 'union' else np.maximum(field[s], -d)
# extra vessels the base model lacks: inferior vena cava and four pulmonary veins (outer walls)
extra = [((-1.9, -.4, -.9), (-2.0, -3.0, -1.3), .5), ((.9, .9, -2.0), (2.9, 1.3, -2.6), .26), ((.8, .3, -2.1), (2.8, .1, -2.7), .26),
         ((-.2, .9, -2.1), (-1.6, 1.4, -3.0), .26), ((-.2, .3, -2.2), (-1.5, -.1, -3.1), .26)]
for a, b, r in extra:
    a, b = np.array(a), np.array(b); a = a - grad(a)[0] * min(0, at(a)[0])      # start just inside the wall
    pts = np.linspace(a, b, 6)
    for p, q in zip(pts, pts[1:]): capsule_into(sdf, p, q, r, .25)
    ends.append((b, (b - a) / np.linalg.norm(b - a), r))
# coronary arteries: branching vessels that run over the surface, raised a little
def walk(p, d, n, r, depth):
    pts = [p]
    for i in range(n):
        g = grad(p)[0]; d = d - g * (d @ g); d += rng.normal(0, .14, 3); d -= g * (d @ g); d /= np.linalg.norm(d)
        q = p + d * .12; q = q - grad(q)[0] * at(q)[0]; pts.append(q); p = q
        if depth < 3 and i > 2 and rng.random() < .16:
            walk(p, d + rng.normal(0, .8, 3) + np.array([0, -.6, 0]), int(n * .5), r * .7, depth + 1)
    rr = np.linspace(r, r * .45, len(pts))
    for j in range(len(pts) - 1): capsule_into(sdf, pts[j], pts[j+1], (rr[j], rr[j+1]), .06)
for s, d in [((.2, .9, 1.2), (.3, -1, .1)), ((1.0, .7, .7), (.5, -1, -.4)), ((-1.3, .6, .9), (-.2, -1, .3)), ((-1.9, .3, .5), (-.4, -1, .3)),
             ((1.8, .2, -.8), (.1, -1, -.2)), ((.6, .2, -2.0), (0, -1, .2)), ((2.2, -.2, .2), (-.2, -1, .2))]:
    p = np.array(s, float); p = p - grad(p)[0] * at(p)[0]; walk(p, np.array(d, float), 34, .095, 0)
# the interventricular groove and soft folds in the muscle
sdf += .05 * np.exp(-((X * .8 + Y * .35 - .1) / .2) ** 2) * (Z > 0) * (Y < 1.3)
sdf += .022 * (np.sin(X * 4.1 + Y * 1.3) * np.sin(Z * 3.7 - Y * 2.2) + .5 * np.sin(X * 9 + Z * 7) * np.sin(Y * 8.5))
# hollow it out like blown glass: thin walls round the vessels, thicker round the ventricles, a septum between left and right
wall = .13 + .22 * np.clip((1.2 - Y) / 1.8, 0, 1)
lumen = sdf + wall
sep = np.abs(X * .8 + Y * .35 - .1) - .14; lumen = np.maximum(lumen, -sep * (Y < 1.0) * (sdf < -.4) - 1e3 * 0)
solid = np.maximum(sdf, -lumen)
# open every vessel end
for c, n, r in ends:
    c = np.array(c); capsule_into(solid, c - n * .5, c + n * .6, r * .62 if r > .3 else r * .5, 0, mode='cut')
verts, faces, _, _ = marching_cubes(solid, 0, spacing=(PITCH,) * 3); verts += lo
mesh = trimesh.Trimesh(verts, faces); mesh = max(mesh.split(only_watertight=False), key=lambda q: len(q.faces))
print('mc', len(mesh.faces))
import fast_simplification
v2, f2 = fast_simplification.simplify(mesh.vertices.astype(np.float32), mesh.faces.astype(np.int32), target_reduction=1 - 140000 / len(mesh.faces))
mesh = trimesh.Trimesh(v2, f2); print('final', len(mesh.faces), len(mesh.vertices))
# binary for the page: int16 positions (scaled), uint32 indices
sc = 32000 / np.abs(mesh.vertices).max()
with open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'heart.bin'), 'wb') as f:
    np.array([len(mesh.vertices), len(mesh.faces), 1 / sc], dtype=np.float32).tofile(f)
    np.round(mesh.vertices * sc).astype(np.int16).tofile(f); mesh.faces.astype(np.uint32).tofile(f)

import base64
open(__import__('os').path.join(__import__('os').path.dirname(__file__), '..', '..', 'site', 'assets', 'heart.b64.txt'), 'w').write(base64.b64encode(open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'heart.bin'), 'rb').read()).decode())
__import__('os').remove(__import__('os').path.join(__import__('os').path.dirname(__file__), 'heart.bin'))
