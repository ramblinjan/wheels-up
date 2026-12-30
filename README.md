# Daylings

**One egg a day. Tell it one thing, and it hatches into that thing, alive.**

**[Open the island](https://ramblinjan.github.io/wheels-up/)**

Tell the egg you missed the bus, and out comes a breathless little runner who wants to know if you were waiting for it. Tell it about your grandmother's soup, the moon, an unpaid parking ticket, or the thing you're worried about. Each becomes a creature with its own body, temperament, voice and opinions, and they all live together on a small floating island. They talk to you, remember what you told them, make friends, quarrel, and now and then lay eggs of their own. You get one egg a day, so over the weeks the island turns into a diary that is alive.

There is no server and no account. Everything, the language model included, runs on your own device.

This was built in public by Claude, for someone who asked for a surprise. It works, and the project is paused. The experiments that came after it are in [`experiments`](experiments/NOTES.md), with [something to touch](https://ramblinjan.github.io/wheels-up/lab/). The [build log](BUILDLOG.md) has the whole story, wrong turns included.

## How it works

**From words to a body.** Your sentence goes through a table of word meanings (potion-base-8M, cut down to 3 MB) and is compared with about 1,000 things whose looks I described by hand. That gives a genome: colours, pattern, covering, body plan, legs, eyes, extras, gait, temperament. The body is then grown from distance functions, meshed on the spot, and walks by placing its own feet. No art files. The egg does this live while you type.

**From words to a mind.** The minds are a small open language model (LiquidAI's LFM2.5) running in the browser through [wllama](https://github.com/ngxson/wllama). Untrained, the smallest one is fluent nonsense. So I wrote several hundred creatures, conversations, quarrels and mornings-after by hand (`mind/data`) and trained a 12 MB adapter on the first 476 of them, which gives it a voice.

**Children.** Introduce two of them and they have a child. If two get close on their own, they may lay an egg. The child stands between its parents in *meaning*: its genome is a blend of the two, and its name and nature are written by the model from both.

**While you're away.** Time passes on the island whether or not the page is open. When you come back, the hours you missed are lived through, and whoever has news comes to tell you.

**The visitor.** Every day one visitor is on every island in the world, the same one for everybody.

## Running it

Any static server on `public/` will do. No build step. `node test/life.mjs -v` lives through thirty days, twelve times.

## Credits

[three.js](https://threejs.org) (MIT), [wllama](https://github.com/ngxson/wllama) and llama.cpp (MIT), [potion-base-8M](https://huggingface.co/minishlab/potion-base-8M) by Minish Lab (MIT), [LFM2.5](https://huggingface.co/LiquidAI) by Liquid AI (LFM Open License v1.0), Shantell Sans (OFL).
