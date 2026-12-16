// Recorded voices: every long text that can be listened to. Used by the book (core/listen.js) and by gemini-voices.html (the prompts).
// Recording of a text: audio/voices/<id>.mp3 (or .m4a, .wav, .mp4). Without the file the browser voice reads it.
// If a text changes in index.html, change it here too and record it again.
window.VOICES = [
  {
    id: 'rl-read-a', spread: 'rl-read', title: 'Healthy relationships p. 77 · A Mia', where: 'testimonianza', into: '.rl-voices article:nth-of-type(1) h3',
    cast: { Mia: { voice: 'Autonoe', male: false, style: "Mia, a teenage girl, confused: she smiles when she talks about the good moments and gets quieter and unsure about the cold ones. American accent, natural, clear, a little slower than native speed (A2-B1 learners)." } },
    turns: [
      ["Mia","At school he’s the funniest, kindest boy. Everybody loves him. When we’re alone, he can turn cold in one second. Yesterday he laughed at my drawings and called them “baby stuff”. An hour later he brought me my favorite snack and hugged me. Which one is the real him? I can’t understand."],
    ],
  },
  {
    id: 'rl-read-b', spread: 'rl-read', title: 'Healthy relationships p. 77 · B Jade', where: 'testimonianza', into: '.rl-voices article:nth-of-type(2) h3',
    cast: { Jade: { voice: 'Aoede', male: false, style: "Jade, a teenage girl: dreamy at the start, then tense and hurried; the last question is doubtful, as if she wants to be reassured. American accent, natural, clear, a little slower than native speed (A2-B1 learners)." } },
    turns: [
      ["Jade","In September he wrote me poems. He said nobody had ever understood him like me. Now, if I don’t answer in five minutes, I get twenty messages. I can’t go to the gym in peace. He says it’s only because he loves me so much. That’s a good thing… isn’t it?"],
    ],
  },
  {
    id: 'rl-read-c', spread: 'rl-read', title: 'Healthy relationships p. 77 · C Nora', where: 'testimonianza', into: '.rl-voices article:nth-of-type(3) h3',
    cast: { Nora: { voice: 'Kore', male: false, style: "Nora, a teenage girl, calm, relaxed and sure of herself, honest about small problems, a little curious at the end. American accent, natural, clear, a little slower than native speed (A2-B1 learners)." } },
    turns: [
      ["Nora","Last Saturday I wanted to go to a party, and my boyfriend wanted to watch a film with me. He was a bit sad, and he told me. Then he said, “Have fun! See you tomorrow.” Sometimes we argue, but nobody calls names, I still have my friends and my volleyball, and I can say no. Is that enough? In films, love is much more dramatic."],
    ],
  },
  {
    id: 'rl-read-d', spread: 'rl-read', title: 'Healthy relationships p. 77 · D Sara', where: 'testimonianza', into: '.rl-voices article:nth-of-type(4) h3',
    cast: { Sara: { voice: 'Achernar', male: false, style: "Sara, a shy teenage girl, soft and fragile voice, hesitant, blaming herself. When she quotes her boyfriend, sound cold and mocking. American accent, natural, clear, a little slower than native speed (A2-B1 learners)." } },
    turns: [
      ["Sara","He never shouts. He just smiles and says, “Here we go, the drama queen.” Then I cry, and he says, “See? You’re crazy.” Now I write things down, because I’m not sure I remember them well. Maybe I should try to be less sensitive?"],
    ],
  },
  {
    id: 'rl-read-e', spread: 'rl-read', title: 'Healthy relationships p. 77 · E Leo', where: 'testimonianza', into: '.rl-voices article:nth-of-type(5) h3',
    cast: { Leo: { voice: 'Iapetus', male: true, style: "Leo, a kind and easy-going teenage boy, speaking about his girlfriend with affection and understanding, as if it is all quite normal; only a little unsure in the last sentence. American accent, natural, clear, a little slower than native speed (A2-B1 learners)." } },
    turns: [
      ["Leo","My girlfriend’s ex cheated on her, so she likes to check my phone. When I go to basketball practice, she feels lonely and sends me sad messages, so sometimes I leave early. I don’t see my friends as much as before. If I’m patient, she might calm down."],
    ],
  },
  {
    id: 's84-ch1', title: '1984 · Chapter 1', where: 'storia · narratore', at: { x: 82, y: 10.6 },
    cast: { Narrator: { voice: 'Charon', male: true, style: 'A calm adult storyteller reading a dystopian novel to teenage learners of English. American accent. Slow and very clear, a quiet, uneasy atmosphere. Lower your voice on "BIG BROTHER IS WATCHING YOU".' } },
    turns: [
      ["Narrator","It was a bright, cold day in April. Winston Smith pulled his coat up around his face to protect himself from the cold wind. He reached the apartment building where he lived and quickly went in through the glass doors."],
      ["Narrator","The corridor smelled of cabbage. At one end, there was a huge, colorful poster with a big face on it, more than a meter wide. It was the face of a man about forty-five years old, handsome with a black mustache."],
      ["Narrator","Winston started going up the stairs to the seventh floor. He rested several times because he was always coughing and he had an ulcer on his leg. On each floor, there was the same poster of the enormous face. The eyes seemed to follow him. The words on the poster read, “BIG BROTHER IS WATCHING YOU.”"],
      ["Narrator","Inside his apartment, a voice was reading a list of military victories. The voice came from a screen in the wall, called a telescreen. Winston turned down the volume but it was not possible to switch it off completely."],
      ["Narrator","Winston sat down by the window. He was a very thin man. His hair was light and the skin on his face was rough from the bad-quality soap he used. He was wearing the uniform of the Outer Party, which was blue."],
      ["Narrator","Outside, the world looked cold. There seemed to be no color in anything, except the posters. The huge face of the Party leader looked down from every street corner. “BIG BROTHER IS WATCHING YOU,” the words on the posters said, the dark eyes seeming to look into Winston’s own. He could see a helicopter, moving down between the buildings. It was the police, spying into people’s windows. But the police didn’t matter. Only the Thought Police mattered."],
      ["Narrator","Behind Winston’s back, the voice from the telescreen was still talking. At the same time, it was listening to him. And it was watching him as well. The Thought Police used the screens to spy on people."],
      ["Narrator","Winston sat with his back to the telescreen. It was safer that way but he knew that even your back can give the Thought Police information about you and how you’re feeling."],
    ],
  },
  {
    id: 'rj-balcony', title: 'Romeo and Juliet · The balcony', where: 'poesia a due voci', at: { x: 82, y: 29.4 },
    cast: {
      Juliet: { voice: 'Leda', male: false, style: 'Juliet, a young girl alone at night on her balcony: dreamy, then surprised and worried for Romeo. American accent. Speak the verse slowly and naturally, with feeling, without singing it.' },
      Romeo: { voice: 'Enceladus', male: true, style: 'Romeo, a young man in love, whispering up from the dark garden: warm, brave and tender. American accent. Speak the verse slowly and naturally.' },
    },
    turns: [
      ["Juliet","O Romeo, Romeo! Wherefore art thou Romeo?\nDeny thy father and refuse thy name.\n’Tis but thy name that is my enemy.\nWhat’s in a name? That which we call a rose\nBy any other word would smell as sweet."],
      ["Juliet","How camest thou hither, tell me, and wherefore?\nThe orchard walls are high and hard to climb,\nAnd the place death, considering who thou art,\nIf any of my kinsmen find thee here."],
      ["Romeo","With love's light wings did I o'erperch these walls,\nFor stony limits cannot hold love out;\nAnd what love can do, that dares love attempt.\nTherefore thy kinsmen are no stop to me."],
    ],
  },
  {
    // the script is in capitoli/invalsi/invalsi-data.js (key "skate")
    id: 'inv-skate', title: 'INVALSI listening · Saturday', where: 'dialogo ragazza e ragazzo', inv: 'skate',
    cast: {
      f: { name: 'Girl', voice: 'Aoede', male: false, style: 'A lively American teenage girl inviting a friend. Natural everyday conversation, clear, a little slower than native speed (A2 learners).' },
      m: { name: 'Boy', voice: 'Puck', male: true, style: 'A friendly American teenage boy, curious and cheerful. Natural everyday conversation, clear, a little slower than native speed (A2 learners).' },
    },
  },
];
