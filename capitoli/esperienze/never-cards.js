// Experiences: the cards of the game Never have I ever (never-game.js).
// Rewritten from the first sketch of the game (sentences.js, 156 cards): American spelling (traveled, gotten), nothing that is not for school
// (no kissing, gambling, nudity, tattoos, jobs…), and every card has a topic so the class can choose.
// Each card:  topic | infinitive | past participle | the rest of the sentence   →  "Never have I ever ___ (infinitive) the rest."
window.XP_CARD_TOPICS = [
  ['travel', '✈️', 'Travel'],
  ['adventure', '🧗', 'Adventure & sport'],
  ['accident', '💥', 'Accidents'],
  ['food', '🍕', 'Food'],
  ['school', '📚', 'School'],
  ['feelings', '😳', 'Feelings & funny'],
  ['creative', '🎨', 'Music & art'],
  ['social', '👥', 'Friends & family'],
  ['weird', '🌟', 'Strange'],
];
window.XP_CARDS = ([
  // travel
  'travel|fly|flown|in a helicopter', 'travel|fly|flown|alone', 'travel|travel|traveled|to another continent', 'travel|visit|visited|more than five countries',
  'travel|visit|visited|a castle', 'travel|see|seen|a famous monument', 'travel|see|seen|the ocean', 'travel|see|seen|a sunrise from a mountain',
  'travel|take|taken|a night train', 'travel|sleep|slept|in a tent', 'travel|sleep|slept|on a plane', 'travel|miss|missed|a plane or a train',
  'travel|get|gotten|lost in a big city', 'travel|lose|lost|my luggage', 'travel|try|tried|food from another country', 'travel|speak|spoken|English to a tourist',
  'travel|swim|swum|in the sea in winter', 'travel|send|sent|a postcard',
  // adventure & sport
  'adventure|ride|ridden|a horse', 'adventure|ride|ridden|a roller coaster', 'adventure|ride|ridden|a motorcycle', 'adventure|climb|climbed|a mountain',
  'adventure|run|run|a race', 'adventure|swim|swum|with fish', 'adventure|ski|skied|down a mountain', 'adventure|skate|skated|on ice',
  'adventure|jump|jumped|into a lake', 'adventure|fall|fallen|off a bike', 'adventure|win|won|a medal', 'adventure|hide|hidden|in a really good place',
  'adventure|catch|caught|a fish', 'adventure|row|rowed|a boat',
  // accidents
  'accident|break|broken|a bone', 'accident|break|broken|a phone screen', 'accident|drop|dropped|my phone in water', 'accident|lose|lost|my keys',
  'accident|trip|tripped|in front of the class', 'accident|spill|spilled|a drink on someone', 'accident|forget|forgotten|my backpack', 'accident|forget|forgotten|a friend’s birthday',
  'accident|walk|walked|into a glass door', 'accident|cut|cut|my finger', 'accident|burn|burned|dinner', 'accident|lock|locked|myself out of the house',
  'accident|get|gotten|stuck in an elevator', 'accident|miss|missed|the bus',
  // food
  'food|eat|eaten|sushi', 'food|eat|eaten|something really spicy', 'food|eat|eaten|insects', 'food|eat|eaten|a whole pizza by myself',
  'food|drink|drunk|milk from the bottle', 'food|cook|cooked|dinner for my family', 'food|bake|baked|a cake', 'food|taste|tasted|a food I hated',
  'food|try|tried|a strange ice cream flavor', 'food|make|made|pasta from scratch', 'food|eat|eaten|breakfast for dinner', 'food|grow|grown|my own vegetables',
  // school
  'school|fall|fallen|asleep in class', 'school|be|been|late for school', 'school|lose|lost|my school diary', 'school|laugh|laughed|so hard in class that I couldn’t stop',
  'school|write|written|a note to a friend in class', 'school|read|read|a whole book in English', 'school|give|given|a presentation', 'school|sleep|slept|through my alarm',
  'school|wear|worn|my shirt inside out', 'school|get|gotten|a perfect score on a test', 'school|copy|copied|a classmate’s homework', 'school|pretend|pretended|to be sick to stay home',
  // feelings & funny
  'feelings|cry|cried|at the movies', 'feelings|cry|cried|from laughing', 'feelings|scream|screamed|at a scary movie', 'feelings|laugh|laughed|at the wrong moment',
  'feelings|be|been|afraid of the dark', 'feelings|feel|felt|homesick', 'feelings|say|said|the wrong name', 'feelings|call|called|my teacher “Mom”',
  'feelings|wave|waved|at someone who wasn’t waving at me', 'feelings|send|sent|a message to the wrong person', 'feelings|sing|sung|the wrong words very loudly', 'feelings|hide|hidden|my real feelings',
  // music & art
  'creative|write|written|a poem', 'creative|write|written|a song', 'creative|draw|drawn|a portrait', 'creative|paint|painted|a wall',
  'creative|sing|sung|in front of an audience', 'creative|sing|sung|karaoke', 'creative|dance|danced|in the rain', 'creative|learn|learned|to play an instrument',
  'creative|play|played|in a band', 'creative|make|made|a video', 'creative|take|taken|a photo I was really proud of', 'creative|build|built|something with my own hands',
  'creative|invent|invented|a game', 'creative|act|acted|in a play',
  // friends & family
  'social|meet|met|a famous person', 'social|talk|talked|to a stranger on the bus', 'social|give|given|a speech', 'social|tell|told|a lie to be nice',
  'social|keep|kept|a secret for a year', 'social|make|made|a new friend on vacation', 'social|help|helped|a stranger', 'social|share|shared|my lunch with someone',
  'social|babysit|babysat|a baby', 'social|win|won|an argument', 'social|surprise|surprised|someone with a party', 'social|write|written|a letter by hand',
  // strange
  'weird|see|seen|a ghost', 'weird|talk|talked|to myself', 'weird|wake|woken|up in a place I didn’t recognize', 'weird|find|found|money on the street',
  'weird|dream|dreamed|the same dream twice', 'weird|meet|met|someone with the same birthday as me', 'weird|hold|held|a snake', 'weird|stay|stayed|up all night',
  'weird|win|won|a prize at a fair', 'weird|ride|ridden|a camel', 'weird|get|gotten|a letter from a famous person', 'weird|walk|walked|barefoot in the snow',
]).map(s => { const [topic, inf, pp, rest] = s.split('|'); return { topic, inf, pp, rest, irregular: !/ed$/.test(pp) }; });
