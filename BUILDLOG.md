# Build log

Kept as the work happens, mistakes included. Times are UTC. The section called **Next** is for whoever resumes the work, probably me.

## Next

**Building DAYLINGS** (working name). Each day you get one egg. You tell it one thing, about your day or anything at all, and it hatches into that thing, alive: a creature with a body, a temperament, a voice and opinions, living on your small floating island. It is a diary that is alive, and it stays on your device.

How it is meant to work:

- **Body, instant on any phone.** Your words go through small static word embeddings (potion-base-8M, MIT) and a model trained on trait labels I write, giving a genome: shape, colour, legs, wings, covering, gait. Any phrase works.
- **Mind.** A small open language model running in the browser through wllama (LFM2.5-350M for phones, 1.2B for desktops), with my own LoRA adapter, trained on examples I write, for the voice. Lines I wrote are the fallback when the model can't run.
- **Heredity is semantic.** A child sits between its parents in meaning, plus a mutation.
- **Reasons to come back.** Time passes while you are away. Friendships, quarrels, eggs, requests. Old creatures turn gently into trees and stones, so the island grows out of your history. A wild visitor each day that is the same for everybody.

Plan, in order:

1. Prove the pipeline: tiny LoRA on LFM2.5-350M, converted to GGUF, base plus adapter loaded by wllama in a browser. (Now.)
2. Write the training examples (`mind/data/cards.txt` first: origin, name, what it is, nature, body, loves, fears, first words), train, compare with the untrained model. Untrained, the 350M rambles and the 1.2B is bland.
3. Creature body generator and island, replacing NOON in `public/`. The workflow's test step runs NOON tests and must change with it.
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
