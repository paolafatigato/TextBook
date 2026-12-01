// The paper version of the Conversation Game: the question cards to print and cut out
// ([print-conversation-cards], 16 per page). The questions are those of game-questions.js; the answer at
// the bottom of a card is for the player who reads it.
(() => {
  const pages = [...document.querySelectorAll('[data-cg-cards]')];
  if (!pages.length || typeof GAME_QUESTIONS === 'undefined') return;

  // the answers of the open questions (the others have theirs in game-questions.js), in the order of the file
  const OPEN = [
    // join with 's or '
    "the boys' bikes", "my parents' car", "the teacher's purse", "Emily's brother", "the twins' bedroom",
    // possessive form
    "Luca's dog", "the girls' shoes", "my brother's bedroom", "your dad's bike", "Maria's friends", "the babies' toys",
    // 3rd person singular
    'runs, studies, watches', 'carries, fixes, washes', 'flies, teaches, cries',
    // negative
    "I don't like horror films.", "She doesn't play the piano every day.", "We don't read books in English.",
    "My dog doesn't sleep on my bed.", "Tom doesn't eat vegetables.", "Anna doesn't study French.",
    "My baby brother doesn't cry at night.",
    // affirmative
    'They play tennis.', 'He watches cartoons.',
    // interrogative
    'Do you like music?', 'Does she play the piano?', 'Do they live in Milan?', 'Do we go to the same gym?',
    'Do you go to bed at 10?', 'Does he have a dog?',
    // possessive adjectives
    'her', 'its (his / her)', 'His / My / Her', 'our', 'their', 'Her / My',
  ];

  let n = 0;
  const cards = GAME_QUESTIONS.map(q => {
    const open = typeof q === 'string';
    const text = open ? q : q.text;
    // "WRITE THE POSSESSIVE FORM: THE DOG OF LUCA" → the task small, the words big
    const cut = open ? text.indexOf(': ') : -1;
    return {
      task: cut > 0 ? text.slice(0, cut + 1) : '',
      text: cut > 0 ? text.slice(cut + 2) : text,
      options: open ? [] : q.options,
      answer: open ? OPEN[n++] || '' : q.answer,
    };
  });

  const cardHTML = (c, i) => `<div class="cgc-card">
    <span class="cgc-n">? ${i + 1}</span>
    <div class="cgc-q">${c.task ? `<small>${c.task}</small>` : ''}<p>${c.text}</p>
      ${c.options.length ? `<ul>${c.options.map(o => `<li>${o}</li>`).join('')}</ul>` : ''}</div>
    <p class="cgc-a">✔ ${c.answer}</p></div>`;
  // the places left on the last sheet: cards for the pupils' own questions
  const blankHTML = i => `<div class="cgc-card blank">
    <span class="cgc-n">? ${i + 1}</span>
    <div class="cgc-q"><small>YOUR QUESTION:</small><i></i><i></i><i></i></div>
    <p class="cgc-a">✔ <i></i></p></div>`;

  pages.forEach((box, p) => {
    box.innerHTML = Array.from({ length: 16 }, (_, k) => {
      const i = p * 16 + k;
      return cards[i] ? cardHTML(cards[i], i) : blankHTML(i);
    }).join('');
  });
})();
