"""Turns the hand-written files in data/ into chat examples. The prompt shapes here must match public/js/mind.js."""
import os
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'data')
def lines(f):
    for l in open(f'{D}/{f}.txt'):
        l = l.rstrip('\n')
        if l.strip() and not l.startswith('#'): yield l
def cards(f='cards'):
    for l in lines(f): yield [x.strip() for x in l.split(' | ')]
    if f in ('cards', 'kids'):
        for l in lines(f + '2'): p = [x.strip() for x in l.split(' | ')]; yield p[:4] + [''] + p[4:]
def card_text(c):
    _, name, what, nature, body, loves, fears, first = c
    return f'Name: {name}\nWhat: {what}\nNature: {nature}\nLoves: {loves}\nFears: {fears}\nSays: {first}'
def persona(c, knows=None):
    origin, name, what, nature, body, loves, fears, first = c
    s = f'You are {name}, {what}. Hatched from: {origin}. Nature: {nature}. Loves: {loves}. Fears: {fears}.'
    return s + (f' Knows: {knows}.' if knows else '')
def short(c): return f'{c[1]}: {c[2]}. {c[3]}.'
def blocks(f):
    cur = None
    for l in lines(f):
        head = l.startswith('@') if f.startswith('talk') else (' ; ' in l and ((' + ' in l) if f.startswith('pairs') else cur is None or len(cur) > 1))
        if head:
            if cur: yield cur
            cur = [l.lstrip('@')]
        else: cur.append(l)
    if cur: yield cur
def examples():
    by = {c[1]: c for c in cards()}; out = {}
    out['hatch'] = [[('user', f'Hatch: {c[0]}'), ('assistant', card_text(c))] for c in cards()]
    out['child'] = []
    for c in cards('kids'):
        a, b = c[0].split(' + ')
        out['child'].append([('user', f'Child of {short(by[a])} And {short(by[b])}'), ('assistant', card_text(c))])
    out['talk'] = []
    for b in [*blocks('talk'), *blocks('talk2')]:
        n = b[0].split(' ; ')[0].strip(); k = b[0].split(' ; ')[1:]
        t = [('system', persona(by[n], '. '.join(x.strip() for x in k)))]
        t += [('user' if l[0] == '>' else 'assistant', l[2:]) for l in b[1:]]
        out['talk'].append(t)
    out['pair'] = []
    for b in [*blocks('pairs'), *blocks('pairs2')]:
        ab, what = b[0].split(' ; ', 1); x, y = ab.split(' + ')[:2]
        if x not in by or y not in by: continue
        out['pair'].append([('user', f'{short(by[x])}\n{short(by[y])}\nThey {what.strip()}.'), ('assistant', '\n'.join(b[1:]))])
    out['night'] = []
    L = [*lines('nights'), *lines('nights2')]
    for h, t in zip(L[::2], L[1::2]):
        n, ev = h.split(' ; ', 1)
        out['night'].append([('system', persona(by[n])), ('user', f'(Last night: {ev}.)'), ('assistant', t)])
    return out
if __name__ == '__main__':
    e = examples(); print({k: len(v) for k, v in e.items()})
    for k, v in e.items(): print('\n==', k, v[3])
