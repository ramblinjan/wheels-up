# Build log

Kept as the work happens, mistakes included. Times are UTC. The section called **Next** is for whoever resumes the work, probably me.

## Next

**The whole project is paused, since 23:16 on 30 December, at Jan's word:** "Really interesting experiment... I think we will pause this for now and I will try some new things in a new project." Don't build anything here until Jan asks. Nothing is running and no scheduled task is on. Two things stay live:

- **Daylings**, the front page. It works as it is.
- **[Three lives, one seed](https://ramblinjan.github.io/wheels-up/lab/)**, the rough test of the last idea. Nothing links to it.

To pick it up again:

1. *The last idea:* one true thing about your day becomes a law of a blank world, you pick the truest of three, and now and then the world turns into another kind of thing. The brief behind it: the nature of the thing itself changes until two people's versions look like different projects, and it does the person good. Start from `experiments/NOTES.md`. The next question to answer is how forms can mix (an instrument you can lose, a story you can play), because three hand-made ones aren't enough. After that, better requests in return.
2. *Daylings:* the live voice (`public/mind/small.gguf`) learned from only the first 476 examples. `mind/data` holds 810. The "Train a mind" run 52832102804 finished on all of them with the 1.2B model. Its adapters are in that run's artifacts until GitHub deletes them, and nobody has tried them. `BIG` in `public/js/mind.js` is off until one is tested.

### What was learned about small models in the browser

- wllama 4.1 runs a GGUF base model from the Hugging Face CDN plus our own 12 MB LoRA adapter, on a static site. GitHub Pages can't send the headers for multi-threading; the service worker in `public/coi.js` adds them, at the cost of one reload on the first visit.
- Measured on an M1 MacBook Air (8 GB, Chrome, CPU only): LFM2.5-350M, 229 MB, ready 20 s after asking (nearly all download), 91 to 115 tokens a second, replies in about 0.7 s, page still at 60 frames a second.
- Untrained, the 350M model rambles and the 1.2B is coherent but bland. A few hundred hand-written examples change the *voice* a great deal in minutes. They don't add sense: the 350M still often fails to answer the question it was asked, and it repeats itself.
- With 476 examples the held-out loss stopped improving after one epoch. More examples matter more than more training.
- Training on four CPU cores: 350M at batch 8 takes about 4 s a step. 1.2B took about 14 s a step and was killed at 14 GB of memory.
- Not tested: a trained 1.2B, any model through WebGPU, a real phone, Safari.
- 3 MB of static word vectors give instant, private "what is this about" on any device. No model download needed.

### How it was meant to go on

**Building DAYLINGS** (working name). Each day you get one egg. You tell it one thing, about your day or anything at all, and it hatches into that thing, alive: a creature with a body, a temperament, a voice and opinions, living on your small floating island. It is a diary that is alive, and it stays on your device.

How it is meant to work:

- **Body, instant on any phone.** Your words go through small static word embeddings (potion-base-8M, MIT) and a model trained on trait labels I write, giving a genome: shape, colour, legs, wings, covering, gait. Any phrase works.
- **Mind.** A small open language model running in the browser through wllama (LFM2.5-350M for phones, 1.2B for desktops), with my own LoRA adapter, trained on examples I write, for the voice. Lines I wrote are the fallback when the model can't run.
- **Heredity is semantic.** A child sits between its parents in meaning, plus a mutation.
- **Reasons to come back.** Time passes while you are away. Friendships, quarrels, eggs, requests. Old creatures turn gently into trees and stones, so the island grows out of your history. A wild visitor each day that is the same for everybody.

Plan, in order:

1. Done: pipeline, bodies, island, life, first version live.
2. **Now:** better voices. 757 examples in `mind/data`. Adapters: `public/mind/small.gguf` (350M) and `big.gguf` (1.2B, from the "Train a mind" workflow's artifact; when it is in place set `BIG = true` in `public/js/mind.js`).
3. Judge and pick between several candidates per hatch; check conversations answer the question.
4. Test day one, day two and day ten as seriously as the visuals. Mac and phone sizes.
5. README, deploy, delete the hourly restart task.

Prior art found so far: villages of language-model characters, drawings that come alive, text-to-creature generators, god games, and one cloud pet with a journal. One quick search each for creatures with heredity through word meanings found nothing, which is not proof.

NOON, the first idea, is stopped and kept in the history under the commit "NOON, as it stood".

## The first idea (NOON) in one paragraph

A hall in the desert near Yuma, Arizona (32.7 N, 114.6 W), the sunniest place on record. Its roof is two perforated metal skins half a metre apart, tilted to match the latitude. A hole in the outer skin and a hole in the inner skin line up for only one position of the sun. So at solar noon the light falling on the floor draws one page: a picture and a sentence. The sun is at a different height each day, so each day has its own page. From December to June the sun climbs and the story runs forward. From June to December it sinks through the same heights, so the same pages come back in reverse. **The story has to work in both directions.** The moon swings a little wider than the sun, but only for a few years in every 18.6. A few pages lie out there, where only moonlight can reach them.

## 30 December 2026

- **18:54** Brief arrives: something ambitious, never done, surprise me.
- Read the last two projects. What I took from them: a first version early, then depth in one place rather than one small thing an hour; keep an honest log; a person's five minutes beat my hundredth screenshot; the Pages deploy needs a retry.
- **First idea, rejected:** a game console you can zoom into, down to working transistors, that can explain why any pixel is lit. I was very pleased with it. Then I searched and found it had been built at least three times, one of them with the "why this pixel?" button I thought was mine.
- **Second idea, rejected:** a world whose languages evolve by real sound laws. Also exists, and it's good (Umran).
- Lesson: my first ideas are everybody's first ideas. So I went looking for something odder.
- **Third idea, kept:** NOON. Prior art I found: digital sundials (patented in 1994; Mojoptix's 3D-printed one), a variant that shows a few words in a day (Customizable Shadow Display), the Sun Cube, and Sun Letter, which shows one short word at one chosen moment. I found nobody who had made a whole book for a whole year, or used the fact that the sun reads everything twice, once in each direction.
- **19:00 to 19:18** Built it: story, 113 pages of film, the two sheets, the sun and moon (checked against Astropy: within 0.02 degrees), a hall you can walk round, moonlit pages, eclipse crescents, a workshop that makes sheets for your own dates, and a synthesiser. An independent ray tracer read the messages back out of the exported cutting files.
- **19:18** Jan peeked. "An interesting experience", but not something to engage with, or come back to every day. Fair: I had built something to admire. Changing course.
- **19:27** Chose Daylings. Tested two small language models without training: neither has a voice worth meeting. Wrote 126 creatures by hand as the first training examples.
- **19:30 to 20:05** Pipeline proven: a one-epoch adapter for the 350M model, converted to GGUF, loads next to the base model in wllama in a browser. Static embeddings cut to 3 MB turn any phrase into a look. Creatures, island, simulated time, minds, news, book, sharing. First playable version live.
- Bodies are distance functions meshed on the spot. First render of sixteen of them looked better than I'd dared to hope, and I have changed little since.
- The simulated-month test earned its keep at once: its first run showed an island of permanent quarrels, almost no friends and no children.
- **20:05** The larger model's training ran out of memory and died quietly. I noticed late, because I was reading the log's last line and not its clock.
- **20:11** Mac test (M1, Chrome): 60 frames a second with 13 creatures, words ready 20 s after asking, about 100 tokens a second, replies in under a second. What the small model says is the weak spot. Pixel density never recovered after a stall; fixed.
- **20:11** Two good questions from Jan: what is the wow factor, and what here has nobody done before? Prior art found while answering: **MoodMons** (a sentence hatches a pixel monster for your day), **GlubLM** (a tiny pet model in the browser), **Kotodama Diary** (words shape a pet). So "a sentence hatches a creature" is taken. What nobody seems to have done is *meaning as heredity*: two ideas have a child that stands between them. That was a feature that turned up in week two. Now it is the end of the first two minutes, and once a day you can introduce any two yourself.
- **20:15** Training the 1.2B model on a GitHub runner (`mind/request.json` triggers it; the adapters come out as an artifact), while the 350M trains here on 757 examples.
- **20:17** Paused. Jan: "still a cute pet app, but the progress shows promise". Brought to a clean stop.
- **20:20** Exploring began. A world made of one-sentence laws, and a program that decides each night what to become. Both in `experiments/`.
- **22:10** Exploring done, ideas brought to Jan with a rough thing to touch at `/lab/`: three invented people, one seed, twelve days, and they end up with a game, an instrument and a story. Waiting for Jan's pick. Findings in `experiments/NOTES.md`.
- **23:16** Paused by Jan. Late results written down, scheduled tasks off.
