"""Train the Daylings LoRA. usage: train.py <hf model dir> <out dir> [epochs] [lr] [rank]"""
import sys, glob, json, random, time, torch
from transformers import AutoTokenizer, AutoModelForCausalLM
from peft import LoraConfig, get_peft_model
import importlib, os; sys.path += [os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'experiments')]
examples = importlib.import_module(os.environ.get('DATA', 'data')).examples   # DATA=lawdata trains the laws experiment
src, out = sys.argv[1:3]
epochs = float(sys.argv[3]) if len(sys.argv) > 3 else 4
lr = float(sys.argv[4]) if len(sys.argv) > 4 else 2e-4
rank = int(sys.argv[5]) if len(sys.argv) > 5 else 16
torch.manual_seed(1); random.seed(1)
torch.set_num_threads(int(__import__('os').environ.get('THREADS', 4)))
tok = AutoTokenizer.from_pretrained(src)
model = AutoModelForCausalLM.from_pretrained(src, dtype=torch.float32)
model.config.use_cache = False
model = get_peft_model(model, LoraConfig(r=rank, lora_alpha=rank * 2, lora_dropout=0.05, task_type='CAUSAL_LM',
    target_modules=['q_proj', 'k_proj', 'v_proj', 'out_proj', 'in_proj', 'w1', 'w2', 'w3']))
model.print_trainable_parameters()
def enc(turns):
    """turns: [(role, text)]; loss only on assistant turns"""
    ids, lab = [tok.bos_token_id], [-100]
    for role, text in turns:
        h = tok.encode(f'<|im_start|>{role}\n', add_special_tokens=False)
        b = tok.encode(f'{text}<|im_end|>', add_special_tokens=False)
        n = tok.encode('\n', add_special_tokens=False)
        ids += h + b + n
        lab += [-100] * len(h) + (b if role == 'assistant' else [-100] * len(b)) + [-100] * len(n)
    return ids, lab
ex = examples(); data = []; val = {}
for k, v in ex.items():   # every 12th example is held out
    data += [enc(t) for i, t in enumerate(v) if i % 12 != 5]; val[k] = [enc(t) for i, t in enumerate(v) if i % 12 == 5]
def evaluate():
    model.eval(); r = {}
    with torch.no_grad():
        for k, v in val.items():
            n = tot = 0
            for ids, lab in v:
                c = sum(x != -100 for x in lab); n += c
                tot += model(input_ids=torch.tensor([ids]), labels=torch.tensor([lab])).loss.item() * c
            r[k] = round(tot / n, 3)
    model.train(); return r
print(len(data), 'examples', sum(len(d[0]) for d in data), 'tokens', flush=True)
B = int(sys.argv[6]) if len(sys.argv) > 6 else 8
steps = int(epochs * len(data) / B)
opt = torch.optim.AdamW([p for p in model.parameters() if p.requires_grad], lr=lr, weight_decay=0.01)
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: min(1, (s + 1) / 10) * max(0.05, 1 - s / steps))
order = []; t0 = time.time(); model.train(); avg = None
for s in range(steps):
    while len(order) < B:
        e = list(range(len(data))); random.shuffle(e); order += e
    ix = [order.pop(0) for _ in range(B)]
    m = max(len(data[i][0]) for i in ix)
    ids = torch.tensor([data[i][0] + [0] * (m - len(data[i][0])) for i in ix])
    lab = torch.tensor([data[i][1] + [-100] * (m - len(data[i][1])) for i in ix])
    att = torch.tensor([[1] * len(data[i][0]) + [0] * (m - len(data[i][0])) for i in ix])
    loss = model(input_ids=ids, attention_mask=att, labels=lab).loss
    loss.backward(); torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
    opt.step(); sched.step(); opt.zero_grad()
    avg = loss.item() if avg is None else 0.9 * avg + 0.1 * loss.item()
    ep = len(data) // B
    if (s + 1) % ep == 0 or s == steps - 1:
        print('VAL', round((s + 1) / ep, 2), evaluate(), flush=True); model.save_pretrained(f'{out}/{round((s + 1) / ep)}')
    if s % 10 == 0 or s == steps - 1: print(f'{s}/{steps} loss {avg:.3f} {(time.time()-t0)/(s+1):.1f}s/step', flush=True)
