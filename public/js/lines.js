// What creatures say without a mind of their own: fallbacks for devices that can't run one. {x} is filled in.
const L = {
  hello: { warm: ['Oh, there you are. I kept your place.', 'You came back! I told the grass you would.', 'Hello, hello. Sit anywhere.'], cool: ['Oh. It\'s you.', 'I was busy. I\'ve stopped now.', 'You again. Good.'], quick: ['You\'re here! Look! Look at everything!', 'Quick, before I forget what I was going to say!', 'Hello! What are we doing?'], slow: ['Mm? Oh. Hello.', 'I was just about to be awake.', 'There\'s no rush. There never is.'] },
  reply: { warm: ['Tell me more. I like how you tell it.', 'I\'ll think about that when it gets dark.', 'That sounds like a lot to carry. Put some of it down here.', 'I\'m glad you told me and not the pond.'], cool: ['Hm. I\'d have done it differently.', 'I\'ll allow it.', 'And what did the other one say?', 'I have views on that. I\'m keeping them.'], quick: ['Really? REALLY? And then what?', 'Wait, say it again, but faster!', 'I love that. I don\'t understand it. I love it.', 'Let\'s go and tell everybody!'], slow: ['I heard you. I\'m just letting it settle.', 'Mm. Things do go like that.', 'We could sit with that for a bit.', 'I\'ll answer you tomorrow, if that\'s all right.'] },
  first: { warm: ['Hello. Are you mine, or am I yours?', 'Oh, it\'s bright. Oh, it\'s you.'], cool: ['Well. This is where we live, is it?', 'Nobody asked me, but here I am.'], quick: ['I\'m HERE! What did I miss?', 'Legs! Eyes! Sky! All at once!'], slow: ['Was that the egg? I liked the egg.', 'Give me a minute. I\'m new.'] },
  friends: ['I\'ve got a friend now. It\'s {b}. Don\'t make a fuss.', '{b} and I sat on the same bit of grass all day. On purpose.', 'I\'ve decided about {b}. Yes.'],
  quarrel: ['I\'m not talking to {b}. I\'ve told them so, twice.', '{b} knows what they did.', 'We had words, {b} and I. Some of mine were quite good.'],
  makeup: ['{b} said sorry. I said it louder. We\'re fine now.', 'I found {b} by the rocks. We didn\'t say anything. It\'s mended.'],
  meet: ['I met {b}. We looked at each other for quite a long time.', 'Have you seen {b}? They\'re real. I checked.'],
  egg: ['Don\'t shout. There\'s an egg. It\'s ours, {b}\'s and mine.', 'Something happened in the nest. Go and look. Quietly.'],
  born: ['I\'m new. Everything\'s very loud and I like it.', 'I was in there, and now I\'m out here. That\'s all I know so far.'],
  root: ['I\'ve stopped walking. It\'s all right. The view\'s come to me.', 'I sat down for a minute, and now I\'ve got leaves.'],
  solo: ['I {w}. That\'s all. I wanted you to know.', 'While you were out I {w}.', 'Guess who {w}. Me.', 'I {w}, and nobody saw, so I\'m telling you.'],
  wish: ['I\'d like to meet {w}. If you\'re thinking of hatching anything.', 'Do you know what we haven\'t got? {W}.'],
  granted: ['Is that for ME? You remembered!', 'That\'s it! That\'s exactly the thing!'],
};
const manner = t => t.warm > 0.62 ? 'warm' : t.lively > 0.62 ? 'quick' : t.lively < 0.4 ? 'slow' : t.warm < 0.42 ? 'cool' : t.lively > 0.5 ? 'quick' : 'warm';
export function line(kind, c, x = {}, r = Math.random) { let l = L[kind]; if (!Array.isArray(l)) l = l[manner(c.g.t)]; let s = l[Math.floor(r() * l.length)]; const w = (x.w || '').replace(/\bits\b/g, 'my'); return s.replace('{b}', x.b || 'somebody').replace('{w}', w).replace('{W}', w[0]?.toUpperCase() + w.slice(1)); }
