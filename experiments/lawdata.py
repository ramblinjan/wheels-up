"""Training pairs: a law in plain words -> the rule. Nouns are swapped so the model learns the shape, not the stones."""
import re, random, os
D = os.path.dirname(os.path.abspath(__file__)); SYS = 'Write this law as rules for the world.'
NOUNS = 'pebble lamp crow wasp button spoon ghostfish acrobat comet teapot beetle robot nurse sailor ember violet potato pigeon otter crab monk witch jellyfish toaster pear walnut raven ladybird tulip shell coin marble feather parcel ticket whistle needle anvil goose lizard cobweb biscuit planetoid umbrella pilot giant poet trumpet cloudlet thorn berry carrot barrel lantern stamp puppet raindrop candlestick gem hedgehog turnip compass locket button poppy eel badger magnet scarf acorn squid torch penguin toad ribbon cork medal zebra'.split()
def pairs():
    for f in ('examples.txt', 'examples2.txt'):
        for b in open(f'{D}/{f}').read().strip().split('\n---\n'):
            yield b.split('\n', 1)
def pl(n): return n + 'es' if n.endswith(('s', 'sh', 'ch', 'x')) else n[:-1] + 'ies' if n.endswith('y') and n[-2] not in 'aeiou' else n[:-2] + 'ves' if n.endswith('lf') else n
def examples(K=6):
    r = random.Random(4); out = []
    for law, code in pairs():
        used = set(re.findall(r"(?:all|near|first)\('(\w+)'\)|kind === '(\w+)'", code)); used = {a or b for a, b in used}; made = set(re.findall(r"make\('(\w+)'", code))
        vs = [(law, code, used - made)]
        ks = [k for k in used | made if re.search(rf'\b{k}(s|es)?\b', law, re.I) and k not in ('me', 'score', 'sky')]
        for _ in range(K if ks else 1):
            if not ks: break
            l, c, m = law, code, {}
            for k, n in zip(ks, r.sample(NOUNS, len(ks))): m[k] = n
            def sub(s, plural): 
                def f(x):
                    w = x.group(0); n = m[x.group(1).lower()]; many = plural and w.lower() != x.group(1).lower(); n = (pl(n) if pl(n) != n else n + 's') if many else n
                    return n.capitalize() if w[0].isupper() else n
                return re.sub(r'\b(' + '|'.join(sorted(ks, key=len, reverse=True)) + r')(s|es)?\b', f, s, flags=re.I)
            l = sub(l, True); l = re.sub(r'\b([Aa])n? (?=([a-z]))', lambda x: x.group(1) + ('n ' if x.group(2) in 'aeiou' else ' '), l)
            c = re.sub(r"'(\w+)'", lambda x: f"'{m.get(x.group(1), x.group(1))}'", c)
            vs.append((l, c, {m.get(k, k) for k in used - made}))
        for l, c, e in vs: out.append([('system', SYS), ('user', (f"These kinds already exist: {', '.join(sorted(e))}. " if e else '') + f'Law: "{l}"'), ('assistant', c)])
    r.shuffle(out); return {'law': out}
if __name__ == '__main__':
    e = examples()['law']; print(len(e), sum(len(x[2][1]) + len(x[1][1]) for x in e) / 3.3)
    for x in e[:9]: print('\n', x[1][1], '\n', x[2][1])
