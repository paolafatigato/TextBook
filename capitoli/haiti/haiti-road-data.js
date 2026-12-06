// CLIL: The Haitian Revolution, [ht-road]: "The Night Road", a decision game for small groups (5 invented people, night of 22–23 August 1791).
// No dice and no points: a choice has a price, written in the scene. Three things can run out: SUPPLIES (food, water, strength), SILENCE (how well
// the group stays hidden) and TRUST (how well the group stays together). The items the group took change what a choice costs.
// Pure data + two small functions (resolve, ending), so the pop-up (haiti.js) and the teacher's page (build script) use the same text.
(function (root) {
  const MAX = 6, START = 5;
  const METERS = [
    { id: 'su', name: 'Supplies', ico: '🥖', color: 'var(--pal-lime)' },
    { id: 'si', name: 'Silence', ico: '🤫', color: 'var(--pal-aqua)' },
    { id: 'tr', name: 'Trust', ico: '🤝', color: 'var(--pal-salmon)' },
  ];
  const ITEMS = [
    { id: 'machete', ico: '🔪', name: 'A machete', desc: 'A big blade from the cane fields.' },
    { id: 'rope', ico: '🪢', name: 'Rope', desc: 'Ten meters of strong cane rope.' },
    { id: 'food', ico: '🍚', name: 'Cassava bread', desc: 'Food for three days.' },
    { id: 'water', ico: '💧', name: 'A water gourd', desc: 'About two liters.' },
    { id: 'plants', ico: '🌿', name: 'Healing plants', desc: 'Leaves and roots for fever and wounds.' },
    { id: 'dark', ico: '🌑', name: 'Dark clothes', desc: 'Black cloth to cover your body and face.' },
    { id: 'conch', ico: '🐚', name: 'A conch shell', desc: 'It makes a loud sound: a signal.' },
    { id: 'papers', ico: '📜', name: 'Forged papers', desc: 'Badly written “freedom papers”.' },
    { id: 'flint', ico: '🔥', name: 'Flint and steel', desc: 'You can make a fire, even in the rain.' },
    { id: 'guide', ico: '🧭', name: 'A guide', desc: 'One of you knows every path of the region.' },
  ];
  // a choice: base = what happens; alt = [{ any: [item ids], d, t }] what happens instead when the group has one of those items
  const SCENES = [
    {
      id: 'river', ico: '🌊', title: 'The river',
      text: 'After an hour you reach a river. It is about twenty meters wide and the current is strong. There is no bridge. Behind you, the sky is red from the fires.',
      q: 'How do you cross?',
      note: 'Rivers, hills and forests were dangerous, but people who knew them well had a great advantage. Local knowledge was a precious resource.',
      choices: [
        { t: 'Tie a rope across the river and cross one by one', d: { su: -1, tr: -1 }, r: 'You have no rope. You try with a long vine, and it breaks. One bag falls into the water and people argue about who goes first.', alt: [{ any: ['rope'], d: { tr: 1 }, r: 'The rope holds. You cross one by one, and the strongest people help the others. Nobody is lost.' }] },
        { t: 'Walk along the bank to look for a shallow place', d: { si: -1 }, r: 'It takes an hour, and you hear voices far behind you.', alt: [{ any: ['guide'], d: {}, r: 'Your guide knows an old crossing, a line of flat stones under the water. You cross in a few minutes.' }] },
        { t: 'Wait for the morning light', d: { si: -2 }, r: 'The sun rises and you can see the river. But riders on the road can see you too.' },
      ],
    },
    {
      id: 'checkpoint', ico: '💂', title: 'The checkpoint',
      text: 'At a crossroads, six armed men stop everybody who walks at night. They are tired, but they look at every face and every paper.',
      q: 'How do you get past the soldiers?',
      note: '“Freedom papers” proved that a person was free. People who escaped sometimes tried to use false ones.',
      choices: [
        { t: 'Show your forged freedom papers', d: { si: -3 }, r: 'The papers are bad. The soldiers do not believe you and they search your bags.', alt: [{ any: ['papers'], d: { tr: 1 }, r: 'A soldier looks at the papers for a long time, yawns and lets you pass. Nobody breathes until you are far away.' }] },
        { t: 'Go around, through the cane field', d: { si: -2 }, r: 'The leaves cut your arms and make a lot of noise.', alt: [{ any: ['dark', 'guide'], d: {}, r: 'You move between the tall canes, quiet and almost invisible. The soldiers never see you.' }] },
        { t: 'Wait in the cane until the soldiers go to sleep', d: { si: -1 }, r: 'You lose two hours. It is cold, and your food is smaller, but nobody sees you.' },
      ],
    },
    {
      id: 'fever', ico: '🤒', title: 'Fever in the night',
      text: 'Two people in your group wake up with a high fever. Their skin is burning and they cannot walk fast. Malaria and other fevers were common in the lowlands of the island.',
      q: 'What do you do?',
      note: 'Healers in enslaved communities knew many plants. They taught what they knew to the next generation.',
      choices: [
        { t: 'Make a tea from healing plants', d: { su: -1, tr: -1 }, r: 'You are not sure which plants are the right ones. The tea is bitter, and some people begin to doubt your decisions.', alt: [{ any: ['plants'], d: { tr: 1 }, r: 'The tea cools the fever. In your group, someone knows exactly which leaves and roots to use.' }] },
        { t: 'Rest for one hour', d: { si: -1 }, r: 'You rest, but every sound in the forest makes you jump.' },
        { t: 'Carry the sick people and keep walking', d: { si: -1, tr: 1 }, r: 'You carry them in turns. You are slow and tired, but nobody is left behind.' },
      ],
    },
    {
      id: 'dogs', ico: '🐕', title: 'The dogs',
      text: 'In the distance you hear dogs. Planters and the mounted police, the maréchaussée, used dogs to follow people who escaped. The barking is getting closer.',
      q: 'How do you lose the dogs?',
      note: 'Escaping was called marronage. The people who escaped were called maroons. Some left for a few days, others for ever.',
      choices: [
        { t: 'Walk in the stream to hide your smell', d: { su: -1 }, r: 'The water is cold and your food bags get wet. But the dogs lose the trail.' },
        { t: 'Climb up the rocks', d: { si: -1, tr: -1 }, r: 'Somebody slips and cries out. The dogs hear it and the barking changes.', alt: [{ any: ['rope'], d: {}, r: 'You pull each other up with the rope. The dogs stop at the foot of the rocks and cannot follow.' }] },
        { t: 'Run!', d: { si: -2, tr: -1 }, r: 'You run through the forest. Branches hit your faces and the group separates for a while.' },
      ],
    },
    {
      id: 'strangers', ico: '🌑', title: 'Strangers in the dark',
      text: 'Four people come out of the darkness. They look as tired as you. Are they friends, or are they spies who work for the planters?',
      q: 'What do you decide?',
      note: 'Messages passed by drums and conch shells. The colonial authorities were afraid of drums and tried to forbid them.',
      choices: [
        { t: 'Share some food and ask their names', d: { su: -1, tr: 2 }, r: 'They are escaping too. They tell you the safest path up the mountain, and your group feels stronger.', alt: [{ any: ['guide'], d: { su: -1, tr: 2, si: 1 }, r: 'Your guide recognizes one of them: a cousin from the next plantation. They add their knowledge to yours, and the way is clearer.' }] },
        { t: 'Hide and let them pass', d: { tr: -1 }, r: 'They pass without seeing you. But some of you ask: “And if they needed help?”' },
        { t: 'Give the rebel signal with a conch shell', d: { tr: -1 }, r: 'You make a noise, but they do not know any signal. They look at you with suspicion and walk away.', alt: [{ any: ['conch'], d: { tr: 1, si: -1 }, r: 'They answer with the same signal: they are friends. But the sound of the shell can travel far.' }] },
      ],
    },
    {
      id: 'mountain', ico: '⛰️', title: 'The mountain path',
      text: 'The path goes up a steep wall of rock. One person in your group twists an ankle badly. Dawn is not far, and the camp is near.',
      q: 'What do you do?',
      note: 'In the mountains, communities of people who had escaped lived for decades. In 1791 many of them joined the uprising.',
      choices: [
        { t: 'Make a stretcher with branches and cloth', d: { su: -1, si: -1 }, r: 'You make a poor stretcher from two branches and a shirt. It takes time, and it is noisy.', alt: [{ any: ['rope'], d: { tr: 1 }, r: 'With the rope and two branches you carry the injured person up. Everybody helps, and nobody complains.' }] },
        { t: 'Leave the person here with some water and promise to come back', d: { tr: -3 }, r: 'You leave them under a rock. The group moves faster, but nobody speaks. You will remember this decision for a long time.' },
        { t: 'Slow down and share the weight', d: { si: -1, tr: 1 }, r: 'You walk slowly. It is almost dawn when you reach the top, and everybody is exhausted.' },
      ],
    },
  ];
  const ENDINGS = {
    together: { title: 'You reach the camp together', bad: false, t: 'At the fire, people give you water and a place to sit. Nobody knows what will happen tomorrow, but you are not alone.' },
    cost: { title: 'You reach the camp, but at a price', bad: false, t: 'You arrive, but not in good shape. Look at your three numbers: what did the night cost you?' },
    su: { title: 'You cannot go on', bad: true, t: 'Hunger, thirst and fever are too much. You stop in a cave and hope that friends find you before the patrols do.' },
    si: { title: 'The patrol finds you', bad: true, t: 'At dawn, soldiers and dogs surround you. Some of you run into the forest, others are caught. Being caught meant a cruel punishment.' },
    tr: { title: 'The group splits', bad: true, t: 'After too many arguments, the group divides in two. Each part continues alone, and nobody knows who will arrive.' },
  };
  const FINAL_NOTE = 'In 1791, thousands of people made nights like this one. Many were caught. Many others reached the hills and joined the uprising. Most of their names were never written down.';
  const clamp = v => Math.max(0, Math.min(MAX, v));
  const start = items => ({ su: clamp(START + (items.includes('food') ? 1 : 0)), si: START, tr: START });
  // which version of a choice happens for a group with these items
  const resolve = (choice, items) => { const a = (choice.alt || []).find(x => x.any.some(i => items.includes(i))); return a ? { d: a.d, r: a.r, item: a.any.find(i => items.includes(i)) } : { d: choice.d, r: choice.r, item: null }; };
  const apply = (state, d) => { const n = { ...state }; Object.keys(d).forEach(k => { n[k] = clamp(n[k] + d[k]); }); return n; };
  const ending = state => {
    const zero = ['si', 'su', 'tr'].find(k => state[k] <= 0);
    if (zero) return { key: zero, ...ENDINGS[zero] };
    return state.su >= 3 && state.si >= 3 && state.tr >= 3 ? { key: 'together', ...ENDINGS.together } : { key: 'cost', ...ENDINGS.cost };
  };
  const api = { MAX, START, METERS, ITEMS, SCENES, ENDINGS, FINAL_NOTE, start, resolve, apply, ending, clamp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HT_ROAD = api;
})(typeof window !== 'undefined' ? window : this);
