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
