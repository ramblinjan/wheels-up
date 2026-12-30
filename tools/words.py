"""Shrinks potion-base-8M (MIT, Minish Lab) to the part this site needs: 96 dimensions, 8 bits, no unused or non-latin tokens.
usage: words.py <potion dir>"""
import json, sys, re, struct, numpy as np, safetensors.numpy as st
d = sys.argv[1]; D = 96
E = st.load_file(f'{d}/model.safetensors')['embeddings']
V = json.load(open(f'{d}/tokenizer.json'))['model']['vocab']
keep = [(t, i) for t, i in sorted(V.items(), key=lambda x: x[1]) if re.fullmatch(r"(##)?[a-z0-9!?'&+%$£€-]+", t)]
M = E[[i for _, i in keep]][:, :D]
print(len(keep), 'tokens; variance kept', (M**2).sum() / (E[[i for _, i in keep]]**2).sum())
s = np.abs(M).max(axis=1, keepdims=True); Q = np.round(M / s * 127).astype(np.int8)
voc = '\n'.join(t for t, _ in keep).encode()
voc += b' ' * (-len(voc) % 4)
open('public/data/words.bin', 'wb').write(struct.pack('<III', len(keep), D, len(voc)) + voc + s.astype('<f4').tobytes() + Q.tobytes())
