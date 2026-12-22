"""Base humana CC0 de MakeHuman/MPFB: se usa solo para las manos (con agarre) y como referencia."""
import numpy as np, gzip, json
D = '/tmp/src3d/mpfb2/src/mpfb/data/'
def load():
    V, F, g = [], [], None; UV = []; 
    for l in open(D + '3dobjs/base.obj'):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('g '): g = l.split()[1]
        elif l.startswith('f ') and g == 'body': F.append([int(x.split('/')[0]) - 1 for x in l.split()[1:]])
    return np.array(V), F
def target(V, name, w):
    for l in gzip.open(D + 'targets/' + name + '.target.gz', 'rt'):
        if l.strip() and l[0] != '#':
            a = l.split(); V[int(a[0])] += w * np.array([float(x) for x in a[1:4]])
def male():
    V, F = load(); target(V, 'macrodetails/caucasian-male-young', 1); target(V, 'macrodetails/universal-male-young-maxmuscle-averageweight', 1)
    target(V, 'macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions', .6); return V, F
def rig(): return json.load(open(D + 'rigs/standard/rig.default.json')), json.load(open(D + 'rigs/standard/weights.default.json'))
if __name__ == '__main__':
    V, F = male(); print(len(V), len(F), V.min(0), V.max(0)); r, w = rig()
    b = r.get('bones', r); print(len(b)); print([k for k in b if 'finger' in k and '.R' in k][:20], [k for k in b if 'wrist' in k or 'lowerarm' in k or 'metacarp' in k]); k = 'finger2-1.R'; print(json.dumps(b[k])[:700]); print(w.keys(), list(w['weights'])[:5])
