// Place Quest: the things, the characters and the levels.
// Every thing is one of the user's own drawings (img/place-quest/<img>.png). h = how tall it is on screen (px).
// top  = height of the part you can stand on (fraction of h), tx0/tx1 = where that part starts/ends (fraction of the width)
// under = the gap you crawl through: clear (fraction of h), x0/x1 (fraction of the width)
// inside = you can hide in it (jump while you stand in it)
const OBJ = {
  // forest
  apple:  { img: 'apple',  h: 330, name: 'the apple tree' },
  willow: { img: 'willow', h: 320, name: 'the willow' },
  cypress:{ img: 'cypress',h: 330, name: 'the tall tree' },
  pine:   { img: 'pine',   h: 340, name: 'the pine tree' },
  bare:   { img: 'bare',   h: 300, name: 'the dead tree' },
  log:    { img: 'log',    h: 92,  name: 'the log', top: .82, tx0: .07, tx1: .95 },
  rocks:  { img: 'rocks',  h: 125, name: 'the rocks', top: .86, tx0: .22, tx1: .56 },
  stump:  { img: 'stump',  h: 96,  name: 'the stump', top: .74, tx0: .08, tx1: .82 },
  fence:  { img: 'fence',  h: 125, name: 'the fence' },
  bush:   { img: 'bush',   h: 92,  name: 'the bush' },
  barrel: { img: 'barrel', h: 125, name: 'the barrel', top: .95, tx0: .05, tx1: .95, inside: true },
  crate:  { img: 'crate',  h: 112, name: 'the box', top: .84, tx0: .02, tx1: .98, inside: true },
  chest:  { img: 'chest',  h: 92,  name: 'the chest', top: .84, tx0: .1, tx1: .9 },
  sign:   { img: 'sign',   h: 175, name: 'the signpost' },
  grass:  { img: 'grass',  h: 44,  name: 'the grass', deco: true },
  stones: { img: 'stones', h: 56,  name: 'the stones', deco: true },
  // house
  door:     { img: 'door',     h: 330, name: 'the door' },
  bed:      { img: 'bed-a',    h: 190, name: 'the bed', top: .6, tx0: .1, tx1: .98, under: { clear: .2, x0: .1, x1: .9 } },
  bed2:     { img: 'bed-b',    h: 190, name: 'the bed', top: .6, tx0: .1, tx1: .98, under: { clear: .2, x0: .1, x1: .9 } },
  sofa:     { img: 'sofa',     h: 175, name: 'the sofa', top: .45, tx0: .15, tx1: .85 },
  armchair: { img: 'armchair', h: 165, name: 'the armchair', top: .42, tx0: .25, tx1: .75 },
  table:    { img: 'table',    h: 155, name: 'the table', top: .96, tx0: .0, tx1: 1, under: { clear: .86, x0: .1, x1: .9 } },
  bench:    { img: 'bench',    h: 112, name: 'the coffee table', top: .93, tx0: .0, tx1: 1, under: { clear: .84, x0: .1, x1: .9 } },
  wardrobe: { img: 'wardrobe', h: 290, name: 'the wardrobe', top: .98, tx0: 0, tx1: 1, inside: true },
  bookcase: { img: 'bookcase', h: 300, name: 'the bookcase' },
  nightstand:{ img: 'nightstand', h: 195, name: 'the bedside table' },
  chair:    { img: 'chair-a',  h: 135, name: 'the chair', top: .47, tx0: .05, tx1: .95 },
  chair2:   { img: 'chair-b',  h: 135, name: 'the chair', top: .42, tx0: .05, tx1: .95 },
  stool:    { img: 'stool',    h: 88,  name: 'the stool', top: .93, tx0: 0, tx1: 1 },
  dresser:  { img: 'dresser',  h: 155, name: 'the chest of drawers', top: .96, tx0: 0, tx1: 1 },
  book:     { img: 'book',     h: 64,  name: 'the book', svg: true },
  // the drawings of the Home chapter (img/home)
  hbed:      { src: '../img/home/bed-2.png', h: 220, name: 'the bed', top: .6, tx0: .1, tx1: .95, under: { clear: .17, x0: .12, x1: .9 } },
  hwardrobe: { src: '../img/home/wardrobe-2.png', h: 280, name: 'the wardrobe', top: .99, tx0: 0, tx1: 1, inside: true },
  hwardrobe2:{ src: '../img/home/wardrobe.png', h: 300, name: 'the tall wardrobe', top: .99, tx0: 0, tx1: 1, inside: true },
  hbookcase: { src: '../img/home/bookcase.png', h: 270, name: 'the bookcase' },
  harmchair: { src: '../img/home/armchair.png', h: 150, name: 'the armchair', top: .45, tx0: .2, tx1: .8 },
  hoffice:   { src: '../img/home/chair.png', h: 170, name: 'the office chair' },
  hchair:    { src: '../img/home/chair-2.png', h: 160, name: 'the chair' },
  hrock:     { src: '../img/home/rocking-chair.png', h: 150, name: 'the rocking chair' },
  hstool:    { src: '../img/place-quest/home-stool.png', h: 66, name: 'the stool', top: .94, tx0: .1, tx1: .9 },
  hside:     { src: '../img/home/side-table.png', h: 100, name: 'the side table', top: .94, tx0: 0, tx1: 1 },
  hpouf:     { src: '../img/home/pouf.png', h: 70, name: 'the pouf', top: .92, tx0: .05, tx1: .95 },
  hfloorlamp:{ src: '../img/home/floor-lamp.png', h: 250, name: 'the floor lamp', switch: true },
  hbedlamp:  { src: '../img/home/bedside-table-2.png', h: 190, name: 'the bedside lamp', switch: true },
  hplant:    { src: '../img/home/plant.png', h: 190, name: 'the plant' },
  hfridge:   { src: '../img/home/fridge.png', h: 260, name: 'the fridge' },
  hcooker:   { src: '../img/home/cooker.png', h: 190, name: 'the cooker' },
  hsink:     { src: '../img/home/sink.png', h: 170, name: 'the sink' },
  hbin:      { src: '../img/home/bin.png', h: 120, name: 'the bin', inside: true },
  hdesk:     { src: '../img/home/table-2.png', h: 150, name: 'the desk', top: .96, tx0: 0, tx1: 1, under: { clear: .74, x0: .08, x1: .92 } },
  hcoffee:   { src: '../img/home/table.png', h: 85, name: 'the coffee table', top: .98, tx0: 0, tx1: 1, under: { clear: .82, x0: .1, x1: .9 } },
  hbath:     { src: '../img/home/bath.png', h: 100, name: 'the bath', inside: true },
  htoilet:   { src: '../img/home/toilet-2.png', h: 120, name: 'the toilet' },
  hshower:   { src: '../img/home/shower.png', h: 260, name: 'the shower' },
  hmirror:   { src: '../img/home/mirror.png', h: 200, name: 'the mirror' },
  hcomputer: { src: '../img/home/computer.png', h: 120, name: 'the computer' },
};

// the words that make the sentence: Stand / Hide / Climb + a preposition + the thing
const PREP = { on: 'on', in: 'in', under: 'under', behind: 'behind', front: 'in front of', next: 'next to', between: 'between' };

// nine characters, from the video: the first one is free, one more every time you finish a level
const CHARS = ['Cowboy', 'Propeller', 'Chef', 'Party', 'Witch', 'Top Hat', 'Bucket', 'Pirate', 'Beanie'];

// steps: [verb, preposition, thing]  ·  between: [verb, 'between', thing, thing]
// mode 'guide': one instruction at a time, the thing is marked.  mode 'mission': a list in a chest / book, then you must remember it.
const LEVELS = [
  { id: 1, title: 'The Forest Path', scene: 'forest', mode: 'guide', width: 2800, start: 120,
    objs: [['sign', 520], ['apple', 940], ['rocks', 1330], ['log', 1700], ['stump', 2060], ['bush', 2440], ['grass', 720], ['grass', 1960], ['stones', 2650]],
    story: { outro: 'In the bush there is a crumpled paper: “Dear Frank, I took your English homework, all eight pages! You are always on your phone, so now you must run and look for them. Page 1 is on the Old Farm. Love, Mia.” Mia is Frank’s little sister… and tomorrow there is a lesson!' },
    steps: [
      ['Stand', 'next', 'sign'], ['Hide', 'behind', 'apple'], ['Stand', 'front', 'rocks'],
      ['Climb', 'on', 'log'], ['Jump', 'on', 'stump'], ['Hide', 'behind', 'bush'],
    ] },
  { id: 2, title: 'The Old Farm', scene: 'farm', mode: 'mission', width: 3400, start: 120,
    story: {
      intro: 'Mia, Frank’s little sister, has hidden his English homework all over the village. “You look at your phone all day, big brother!” she says. Tomorrow there is a lesson, so Frank must find all eight pages. Page 1 is somewhere on the Old Farm, and Mia’s first plan is in the chest near the signpost.',
      outro: 'Frank hides page 1 on the stump, where Mia cannot steal it again. Under it there is a new clue in pink pen: “Hungry? Page 2 is where we make pancakes. Mia.”' },
    page: { t: 'Page 1: IN', x: 'IN = inside something. The cat is in the box. The pencil is in the bag.' },
    objs: [['sign', 300], ['barrel', 1000], ['crate', 1260], ['fence', 1680], ['pine', 2080], ['willow', 2480], ['stump', 2880], ['bush', 3200], ['grass', 700], ['stones', 1500], ['grass', 2300]],
    stages: [
      { mission: ['chest', 480], title: 'The chest says…', steps: [
        { v: 'Jump', p: 'in', o: 'barrel', fx: ['find'] }, { v: 'Climb', p: 'on', o: 'crate' }, { v: 'Hide', p: 'behind', o: 'pine' } ] },
      { mission: ['chest', 2300], title: 'A second chest! It says…', steps: [
        { v: 'Stand', p: 'next', o: 'bush' }, { v: 'Climb', p: 'on', o: 'stump', fx: ['hide'] } ] },
    ] },
  { id: 3, title: 'The Kitchen', scene: 'kitchen', mode: 'mission', width: 3400, start: 120,
    story: {
      intro: 'Page 2 is in the kitchen. Mia left her clues in the recipe book, and every action has a reason: if you know why, it is easy to remember.',
      outro: 'Page 2 is safe on the stool. In the plant pot Frank finds a pink note: “Not on your phone? Wow! Page 3 is in your bedroom. It is dark there, so look for a lamp. Mia”' },
    page: { t: 'Page 2: ON', x: 'ON = on the top of something, touching it. The book is on the table. The cat is on the sofa.' },
    objs: [['hfridge', 900], ['hcooker', 1150], ['hsink', 1560], ['hdesk', 1980], ['hstool', 2350], ['hbin', 2700], ['hchair', 2200], ['hplant', 3100]],
    deco: [['kwindow', 620, 70], ['klamps', 1050, 0], ['kshelf', 1500, 120], ['kclock', 2000, 70], ['klamps', 2250, 0]],
    stages: [
      { mission: ['book', 480], title: 'The recipe book says…', steps: [
        { v: 'Jump', p: 'in', o: 'hbin', fx: ['find'], why: 'page 2 is in there, under the old newspapers.' },
        { v: 'Stand', p: 'between', o: 'hfridge', o2: 'hcooker', why: 'the page is wet. The cooker is hot and the fridge is cold: the middle is the best place to dry it.' },
        { v: 'Hide', p: 'behind', o: 'hsink', why: 'Mum is coming, and she throws away all the old papers.' } ] },
      { mission: ['book', 1700], title: 'Another recipe, in Mia’s handwriting…', steps: [
        { v: 'Slide', p: 'under', o: 'hdesk', why: 'Mum is at the door with the broom, and she cannot see Frank under the table.' },
        { v: 'Climb', p: 'on', o: 'hstool', fx: ['hide'], why: 'the page must stay high and dry, and Mum never looks up.' },
        { v: 'Stand', p: 'next', o: 'hplant', why: 'Mum’s next message is in the plant pot.' } ] },
    ] },
  { id: 4, title: 'The Bedroom at Night', scene: 'bedroom', dark: true, mode: 'mission', width: 3500, start: 120,
    story: {
      intro: 'It is night and the bedroom is dark. Mia hid page 3 in here, and she wants Frank to look for it without his phone torch! Frank has to find the page under the bed, switch on the lamp to read it and then hide it on the wardrobe. A book on the floor gives the plan: first Frank finds the page, then…',
      outro: 'Frank gives the milk and goes to bed with page 3 safe. In the morning there is a light under the door and a drawing of a sleeping Grandma: “Page 4 is here. Shhh! Mia”' },
    page: { t: 'Page 3: UNDER', x: 'UNDER = lower than something, with a space between. The ball is under the chair. The shoes are under the bed.' },
    objs: [['hbed', 1050], ['hbedlamp', 1480], ['dresser', 1900], ['hwardrobe', 2150], ['hchair', 2620], ['door', 3150], ['stool', 2850]],
    deco: [['nightwindow', 640, 80], ['frame', 1700, 100], ['rug', 1050, 0], ['nightwindow', 2900, 80]],
    stages: [
      { mission: ['book', 500], title: 'The book says…', steps: [
        { v: 'Slide', p: 'under', o: 'hbed', fx: ['find'], why: 'Mia pushed page 3 under it.' },
        { v: 'Switch on', p: 'use', o: 'hbedlamp', fx: ['light', 'read'], why: 'the room is dark and Frank cannot read the page.' },
        { v: 'Climb', p: 'on', o: 'hwardrobe', fx: ['hide'], why: 'Mia cannot reach the top. (Use the chest of drawers like stairs!)' } ] },
      { mission: ['book', 2400], title: 'A second book, under the pillow…', steps: [
        { v: 'Hide', p: 'behind', o: 'hchair', why: 'Frank hears a noise and he does not want to be seen.' },
        { v: 'Stand', p: 'next', o: 'door', why: 'it is Grandma, and she is bringing a hot milk.' },
        { v: 'Jump', p: 'on', o: 'stool', why: 'the stool is the right height to take the tray from her.' } ] },
    ] },
  { id: 5, title: 'The Living Room', scene: 'living', mode: 'mission', width: 3600, start: 120,
    story: {
      intro: 'Mia hid page 4 in the living room, in the middle of Grandma’s things. Grandma is sleeping in the armchair. Shhh! Read the plan in the book and do not wake her up.',
      outro: 'Page 4 is behind the plant. Grandma opens one eye: “Mia was here. She said: the bathroom!” Then she sleeps again.' },
    page: { t: 'Page 4: BEHIND', x: 'BEHIND = at the back of something. The dog is behind the door. The moon is behind the clouds.' },
    objs: [['sofa', 950], ['harmchair', 1400], ['hpouf', 1700], ['hcoffee', 2000], ['hfloorlamp', 2380], ['hbookcase', 2700], ['hplant', 3000], ['hrock', 3300]],
    deco: [['window', 680, 80], ['frame', 1500, 110], ['clock', 2100, 90], ['rug', 2000, 0]],
    stages: [
      { mission: ['book', 500], title: 'The book says…', steps: [
        { v: 'Slide', p: 'under', o: 'hcoffee', fx: ['find'], why: 'Mia pushed page 4 under it.' },
        { v: 'Switch on', p: 'use', o: 'hfloorlamp', fx: ['light', 'read'], why: 'the letters on the page are tiny.' },
        { v: 'Stand', p: 'between', o: 'sofa', o2: 'harmchair', why: 'Grandma is there, and the page says: “Look at her blanket”.' } ] },
      { mission: ['book', 1900], title: 'A note on Grandma’s blanket…', steps: [
        { v: 'Jump', p: 'on', o: 'hpouf', why: 'it is a soft way to cross the room without noise.' },
        { v: 'Stand', p: 'front', o: 'hbookcase', why: 'the next clue is a book with a red cover.' },
        { v: 'Hide', p: 'behind', o: 'hplant', fx: ['hide'], why: 'Grandma wakes up and Frank does not want her to see the page.' } ] },
    ] },
  { id: 6, title: 'The Bathroom', scene: 'bathroom', mode: 'mission', width: 3500, start: 120,
    story: {
      intro: 'Page 5 is wet! Mia dropped it in the bath (she says it was an accident). Frank must save it, dry it and hide it. Dad is at home too! If he stops and says “Hmm?”, hide, or he will take the page. This list is longer, but every action has a reason: the reasons will help you remember.',
      outro: 'Page 5 is dry and safe. On the mirror there is a message in soap: “Mia was here. Page 6 is in the attic!”' },
    page: { t: 'Page 5: IN FRONT OF', x: 'IN FRONT OF = at the front of something. The girl is in front of the mirror. The car is in front of the house.' },
    objs: [['hbath', 900], ['hmirror', 1300], ['hshower', 1700], ['hside', 2050], ['htoilet', 2400], ['hbookcase', 2800], ['hplant', 3200], ['hstool', 1050]],
    guard: { who: 'dad', x0: 1500, x1: 3300, penalties: [
      { text: 'Dad: “What is this wet paper? Homework in the bathroom? I will put it on the bookcase to dry!” He takes the page and puts it on a shelf.', steps: [
        { v: 'Stand', p: 'next', o: 'hbookcase', why: 'Dad put the page on one of its shelves.' },
        { v: 'Climb', p: 'on', o: 'hside', why: 'it is the only high thing near the bookcase.' },
        { v: 'Stand', p: 'front', o: 'hbookcase', fx: ['find'], why: 'Frank takes the page back, quietly.' } ] },
      { text: 'Dad: “A paper in the bath? It is a pirate map! The treasure is hidden in this bathroom…” He takes the page and invents a long story.', steps: [
        { v: 'Stand', p: 'front', o: 'hmirror', why: 'the story says: “the treasure waves at you in the mirror”.' },
        { v: 'Hide', p: 'behind', o: 'hshower', why: '“…then it runs away behind the waterfall!”' },
        { v: 'Climb', p: 'on', o: 'hstool', fx: ['find'], why: '“…and it falls asleep on the highest stool.” Frank takes the page back.' } ] } ] },
    deco: [['window', 700, 80], ['clock', 1300, 40], ['frame', 2000, 110], ['rug', 2400, 0]],
    stages: [
      { mission: ['book', 480], title: 'The book says…', steps: [
        { v: 'Jump', p: 'in', o: 'hbath', fx: ['find'], why: 'page 5 is floating in the water.' },
        { v: 'Stand', p: 'front', o: 'hmirror', why: 'there is ink on Frank’s nose, and the mirror shows it.' },
        { v: 'Hide', p: 'behind', o: 'hshower', why: 'it is time for Dad’s shower, and he does not like papers in the bathroom.' },
        { v: 'Climb', p: 'on', o: 'hside', why: 'it is next to the window, so the sun can dry the page.' } ] },
      { mission: ['book', 2250], title: 'A second book, on the toilet seat…', steps: [
        { v: 'Stand', p: 'next', o: 'htoilet', why: 'the soap message says: “Do not touch the toilet!”' },
        { v: 'Climb', p: 'on', o: 'hstool', fx: ['hide'], why: 'high places stay dry, and the bath water cannot reach it.' },
        { v: 'Stand', p: 'next', o: 'hplant', why: 'plants love water, and the next message is on a leaf.' } ] },
    ] },
  { id: 7, title: 'The Dark Attic', scene: 'attic', dark: true, mode: 'mission', width: 4000, start: 120,
    story: {
      intro: 'Page 6 is in the attic, and the attic is full of old things. It is dark too, and Mia is afraid of the dark… so she was very brave! Frank finds an old chest at the top of the stairs. The plan has seven actions in two lists. Remember the reasons!',
      outro: 'Page 6 is behind the chair. In the dust Mia wrote: “I was brave! Pages 7 and 8 are in the room where you study. Do you still love your phone?”' },
    page: { t: 'Page 6: NEXT TO', x: 'NEXT TO = at the side, very near. The lamp is next to the bed. My house is next to the school.' },
    objs: [['barrel', 1000], ['crate', 1280], ['hfloorlamp', 1700], ['table', 2150], ['bed', 2700], ['chair', 3150], ['wardrobe', 3550], ['hplant', 780]],
    deco: [['roundwindow', 700, 70], ['bunting', 1500, 40], ['roundwindow', 3000, 70]],
    stages: [
      { mission: ['chest', 480], title: 'The chest says…', steps: [
        { v: 'Jump', p: 'in', o: 'barrel', fx: ['find'], why: 'page 6 is in it, under the old apples.' },
        { v: 'Switch on', p: 'use', o: 'hfloorlamp', fx: ['light', 'read'], why: 'the page is a map of the attic, and Frank needs light to read it.' },
        { v: 'Stand', p: 'between', o: 'barrel', o2: 'crate', why: 'the map has a big X right in the middle.' },
        { v: 'Climb', p: 'on', o: 'table', why: 'the map says: “Look from above”.' } ] },
      { mission: ['chest', 2450], title: 'A second chest, with a key inside…', steps: [
        { v: 'Slide', p: 'under', o: 'bed', why: 'the key of the next door fell there.' },
        { v: 'Hide', p: 'behind', o: 'chair', fx: ['hide'], why: 'a mouse is running in the attic and Frank wants the page to be safe.' },
        { v: 'Stand', p: 'next', o: 'wardrobe', why: 'the door of the secret room is on its side.' } ] },
    ] },
  { id: 8, title: 'The Study', scene: 'study', mode: 'mission', width: 3900, start: 120,
    story: {
      intro: 'Mia hid page 7 in the study, between the old books. Dad is working here: if he stops and says “Hmm?”, hide or he will take the page. This list is long, so the book gives a reason for every action. Understand the story and you will not forget it!',
      outro: 'Page 7 is with the others. Only one page is missing, and the last note says: “Go home, Frank. Your room. I am waiting there. Mia”' },
    page: { t: 'Page 7: BETWEEN', x: 'BETWEEN = in the middle of two things. The cat is between the sofa and the armchair.' },
    objs: [['hbookcase', 900], ['hdesk', 1300], ['hoffice', 1700], ['hcomputer', 1300], ['hfloorlamp', 2150], ['harmchair', 2550], ['hplant', 2900], ['hrock', 3250], ['hstool', 3600]],
    deco: [['window', 600, 80], ['frame', 1900, 110], ['clock', 2800, 80], ['rug', 1500, 0]],
    guard: { who: 'dad', x0: 1500, x1: 3700, penalties: [
      { text: 'Dad: “Homework in my study? Old books are for old people. I will put it between two books on my bookcase!”', steps: [
        { v: 'Stand', p: 'front', o: 'hbookcase', why: 'Dad put the page between two old books.' },
        { v: 'Climb', p: 'on', o: 'harmchair', why: 'from the armchair Frank can see the shelf.' },
        { v: 'Stand', p: 'next', o: 'hbookcase', fx: ['find'], why: 'Frank takes the page back before Dad comes.' } ] },
      { text: 'Dad: “This page is from a secret society! Its first rule: nobody reads it under the lamp.” He takes it and tells an endless story.', steps: [
        { v: 'Slide', p: 'under', o: 'hdesk', why: 'the story says: “the secret society meets under the table”.' },
        { v: 'Hide', p: 'behind', o: 'hoffice', why: '“…and its president hides behind a chair!”' },
        { v: 'Stand', p: 'between', o: 'hplant', o2: 'hrock', fx: ['find'], why: '“…the page waits between two quiet friends.” Frank takes it back.' } ] } ] },
    stages: [
      { mission: ['book', 500], title: 'The book says…', steps: [
        { v: 'Slide', p: 'under', o: 'hdesk', fx: ['find'], why: 'page 7 is there, next to Dad’s old shoes.' },
        { v: 'Hide', p: 'behind', o: 'hoffice', why: 'Dad is working and he must not see the page.' },
        { v: 'Stand', p: 'front', o: 'hbookcase', why: 'the page has a title and Frank wants to find the same book.' },
        { v: 'Switch on', p: 'use', o: 'hfloorlamp', fx: ['light', 'read'], why: 'the title is written in very small letters.' } ] },
      { mission: ['book', 2300], title: 'A second book, with a red cover…', steps: [
        { v: 'Climb', p: 'on', o: 'harmchair', why: 'from there Frank can see the top of the bookcase.' },
        { v: 'Stand', p: 'between', o: 'hplant', o2: 'hrock', why: 'the book says: “The last clue is between two quiet friends”.' },
        { v: 'Jump', p: 'on', o: 'hstool', fx: ['hide'], why: 'it is the highest place Frank can reach, and Dad cannot see it.' } ] },
    ] },
  { id: 9, title: 'Frank’s House', scene: 'bedroom', mode: 'mission', width: 4400, start: 120,
    story: {
      intro: 'Page 8 is in Frank’s own room. It is the last one! There are eight actions in two lists, but they tell one story: Frank wants to read the last page in secret, and Mia is spying on him! Are you ready?',
      outro: 'All the eight pages are together! Mia comes out from behind the door: “Sorry, Frank. I only want to play with you. Phone off?” Frank puts his phone in the drawer and reads his notes: in, on, under, behind, in front of, next to, between. Tomorrow he will be the best in the class. Well done!' },
    page: { t: 'Page 8: ALL TOGETHER', x: 'Now you know them all: IN, ON, UNDER, BEHIND, IN FRONT OF, NEXT TO, BETWEEN. Where is the cat?' },
    objs: [['bed2', 900], ['nightstand', 1230], ['wardrobe', 1650], ['dresser', 2050], ['armchair', 2500], ['hfloorlamp', 2900], ['sofa', 3350], ['bookcase', 3800], ['hplant', 760]],
    deco: [['window', 640, 80], ['frame', 1450, 110], ['clock', 2250, 90], ['rug', 900, 0], ['window', 3050, 80]],
    stages: [
      { mission: ['book', 500], title: 'The book says…', steps: [
        { v: 'Slide', p: 'under', o: 'bed2', fx: ['find'], why: 'the last page is there, with the dust.' },
        { v: 'Hide', p: 'in', o: 'wardrobe', why: 'Mia is checking all the rooms and cannot see Frank.' },
        { v: 'Switch on', p: 'use', o: 'hfloorlamp', fx: ['light', 'read'], why: 'now Mia is gone and Frank can read in secret.' },
        { v: 'Stand', p: 'between', o: 'bed2', o2: 'nightstand', why: 'the page says: “Your treasure is in the middle”.' } ] },
      { mission: ['book', 2250], title: 'A second book, with a golden cover…', steps: [
        { v: 'Jump', p: 'on', o: 'dresser', why: 'it is the first step to see the whole house.' },
        { v: 'Hide', p: 'behind', o: 'armchair', why: 'Mia is coming back and she is looking for the page.' },
        { v: 'Stand', p: 'next', o: 'bookcase', why: 'Dad’s old books are there, and Frank needs one to finish his notes.' },
        { v: 'Climb', p: 'on', o: 'sofa', fx: ['hide'], why: 'it is the softest bed for a hero who finished his quest.' } ] },
    ] },
];
