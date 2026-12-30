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

**Training.** LFM2.5 350M, taught 113 hand-written laws with nouns swapped (653 pairs): 0 of 16 before, 2 of 16 after. Too small, whatever the training loss says (it looked wonderful: 0.06, because swapped nouns leak between the two halves).

**More whole pages, first try:** Qwen3.5 4B 1 of 8, Qwen3.5 2B 0 of 8, LFM2.5 2.6B 1 of 8. Gemma 4 E2B stays the exception at 8 of 8, on a test that doesn't look at beauty.

**A day becomes a law** (three invented people, twelve days, nobody ever asks for anything)
- `lives.mjs`: the 4B model writes the law freely, then the code. Failed. "Moles are not a real thing" became "When a student looks at a printed page, the ink turns into helium and floats away." Pretty, and nothing you can do on a screen.
- `lives2.mjs`: I wrote a grammar (`grammar.js`): 11 kinds of *when*, 17 kinds of *then*, 9 ways to move. All 187 combinations were run and all fire. The program deals 14 random laws made from today's things, and the model only picks the truest. That works, and it is touching:
  - "Got 31% on the mock. Told nobody." became *When you say something, the mole runs away.*
  - "Got one note out. The dog left the room." became *When you say something, the dog runs away.*
  - "I held the phone so his son could say goodbye." became *When you touch where nothing is, the phone repeats the last thing you said.*
- It costs about 200 tokens a day. That is a few seconds on a laptop's graphics chip.
- Weak spots: the model picks "night" as the look for everybody; its "law for you tomorrow" is often clumsy, and once got a sad fact wrong (it thought Ines had phoned "the boy"). Colours came out grey, so `bake.mjs` chooses colours and drawings by fixed rules. The three bodies in the lab page are my choice.
- Better idea for the real thing: show the person the best three and let *them* pick the truest. That fixes the model's mistakes, and choosing what your day really was is the part that does you good.

**Molting** (`natures.js`, live at `/lab/`, not linked from anywhere). Different bodies made the three worlds look like different projects, but they still played alike: things to touch. So a world can now also change what it is *for*. The things and the laws stay. As an instrument, everything is a note where it stands. As a game, the thing you mentioned most is what you catch. As a story, there is no picture at all, and the laws write themselves down as they happen ("The sister has gone as far as it can. The sister grows a little."). After that, the three really do look like different projects.
- Honest limits: I wrote the three natures and chose who got which. A real version needs many more, and natures that breed (an instrument you can lose, a story you can play), or people will meet each other's worlds again.

**Late results** (in after the ideas went to Jan)
- *Training a bigger model works somewhat.* LFM2.5 1.2B: 0 of 16 before. After one pass over the 113 laws, 4 of 16 on the first try and 6 of 16 within four. After two passes, 2 and 8. That is still behind the untrained 4B model with good examples in front of it (9 on the first try).
- *Rewriting itself every night* (`wild.mjs`, Qwen3.5 4B, 36 nights, up to four tries a night): on 28 nights something opened and reacted. So it survives more often than the whole-page test suggested. What it becomes is the trouble. It circles the same few objects for days (stuck valves, a cereal bowl) and drifts into poems about folding paper that aren't programs at all. I read the descriptions only, not the pages: the files are in run 52834666326's artifacts, which this machine couldn't download.

## Where this leads
1. **Recommended:** one true thing a day becomes a law; you pick the truest of three; every week or so it molts. Proven in rough form above.
2. **You write the laws yourself, in any words.** 9 of 16 obeyed with a 2.6 GB model and examples. Good as a power you earn later, not as the start.
3. **It rewrites itself from nothing every night.** The purest version of the brief. Small models can't do it well yet: single pages mostly break, and over the weeks it goes round in circles.
