# Exploring: a project that becomes a different project for each person

Rough work, kept with its failures. None of it is on the live page.

The question: how much of itself can a program really change, using only a model on the visitor's own device? Not its content. Its nature: rules, looks, purpose.

1. `write.mjs`: can models that fit on a laptop write working little programs alone? Eight wishes, three tries each, tested by a stranger that pokes everything (`vital.mjs`).
2. `wild.mjs`: nobody asks for anything. Three invented people (`people.mjs`) get the same seed. Each night it reads what they said about their day, decides what to become, rewrites itself and has to survive.

Both run on GitHub's machines ("Explore" workflow), pushed by `request.json`.

## Findings

**Writing a law (Qwen3.5 4B, 2.6 GB).** Measured by behaviour, not by whether it crashes. 16 sentences, each with a small test that plays the world and looks (`obey.mjs`; every test was first checked against an answer I wrote, and against doing nothing).
- Told the vocabulary and shown one example: almost everything runs, but only **4 of 16** do what the sentence says. "Runs" is worthless as a measure.
- Gemma 4 E2B (3 GB) also breaks JavaScript itself: 3 of 24 laws never parsed in three tries.
- Shown 31 worked examples in the prompt instead of one: **9 of 16** on the first try.
- LFM2.5 8B (mixture of experts, 5 GB): could barely write JavaScript at all. 13 of 24 laws never parsed.

**Whole pages.** "Opens and reacts" on the first try: Gemma 4 E2B 8 of 8; Qwen2.5 Coder 7B 3 of 8; LFM2.5 8B 1 of 8. But looking at them with eyes, a page that passes can still be a brown rectangle. Small models can write rules. They can't be trusted to make something beautiful from nothing.

**Bodies** (`bodies.js`, `bodies.jpg`). So the beauty has to come from me and the rules from the model. One world, the same things in it, drawn five ways: lights on black water, cut paper, a comic, pure type, a working drawing. It stops looking like the same project at once. The model only has to choose the body, which it can't get wrong.

**What exists already** (30 December 2026)
- Software that rewrites itself: [EVOLV](https://github.com/ghazy2001/EVOLV) grows its own panels and tools and even "dreams" when idle. It is a workspace for an agent, with full access to the machine. Wabi makes and remixes small apps when asked.
- Diaries that become worlds: [City of You](https://devpost.com/software/city-of-you) scores entries in four categories and adds buildings. RPG Diary turns them into a story. The day becomes points or pictures, not rules.
- Sentences that become rules: [Real-Time World Crafting](https://arxiv.org/abs/2510.16952) (spells), [IF:CARGO](https://arxiv.org/pdf/2608.12195) (puzzles, large cloud model). Designed levels and spells, not one lifelong world.
- Not found: a world whose *rules* are made from what happened to you, on your own device, adding up until it is a different kind of thing for each person. (Not finding it isn't proof.)
