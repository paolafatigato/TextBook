// Music ([mus-guess], [print-mus-clues], the pop-up "Name that tune" in music-game.js): the songs of the guessing competition.
// Adapted from the mechanics of the "sarabanda" site (guess the song, timer, 3 options when time is up, points for a quick answer),
// but with NO lyrics at all: every clue is written here, in simple English, from hard (1) to easy (3).
//   title / artist / year : the answer (facts only, checked)
//   clues                 : 3 clues, hardest first (a team that guesses after clue 1 scores 3 points, after clue 2 two, after clue 3 one)
//   it                    : the title translated word for word into Italian, for the round "Translate the title back" (null = no round)
// A song is a good idea here when it is known by teenagers, has nothing unsuitable and can be described without quoting it.
// The same file is read by the generator that writes the printed clue cards, so the page and the pop-up always agree.
const MUSIC_SONGS = [
  { id: 'happy', title: 'Happy', artist: 'Pharrell Williams', year: 2013,
    clues: ['This is a pop and soul song from the 2010s.', 'It is in the film “Despicable Me 2”, the one with the yellow Minions.', 'The video is 24 hours long: people dance in the street all day.'], it: 'Felice' },
  { id: 'shake', title: 'Shake It Off', artist: 'Taylor Swift', year: 2014,
    clues: ['This is an American pop hit from 2014.', 'It is on the album “1989”, which has the singer’s birth year as its name.', 'The title is an order: don’t care about the haters, just dance!'], it: 'Scrollatelo di dosso' },
  { id: 'letgo', title: 'Let It Go', artist: 'Idina Menzel', year: 2013,
    clues: ['This is a powerful song from an animated Disney film of 2013.', 'A young queen sings it alone on a snowy mountain.', 'The film is about two sisters and its title is “Frozen”.'], it: 'Lascia andare' },
  { id: 'bohemian', title: 'Bohemian Rhapsody', artist: 'Queen', year: 1975,
    clues: ['This is a rock song by a British band, from 1975.', 'It is almost six minutes long and it has a part like an opera.', 'The lead singer was Freddie Mercury.'], it: 'Rapsodia boema' },
  { id: 'hello', title: 'Hello', artist: 'Adele', year: 2015,
    clues: ['This is a slow, powerful ballad from 2015.', 'The singer is from London and the album is called “25”.', 'The title is how you say “ciao” in English.'], it: 'Ciao' },
  { id: 'shape', title: 'Shape of You', artist: 'Ed Sheeran', year: 2017,
    clues: ['This is a pop song from 2017 with a catchy rhythm.', 'The singer is English, has red hair and plays the guitar and a loop pedal.', 'The title is about the form of a person’s body.'], it: 'La forma di te' },
  { id: 'blinding', title: 'Blinding Lights', artist: 'The Weeknd', year: 2019,
    clues: ['This is synth-pop with a sound from the 1980s, released in 2019.', 'The singer is from Toronto, in Canada.', 'The title is about lights so bright that you cannot see.'], it: 'Luci accecanti' },
  { id: 'despacito', title: 'Despacito', artist: 'Luis Fonsi & Daddy Yankee', year: 2017,
    clues: ['This is a Latin pop song from 2017, in Spanish.', 'Both singers are from Puerto Rico.', 'The title is a Spanish word for “slowly”.'], it: 'Pian piano' },
  { id: 'eye', title: 'Eye of the Tiger', artist: 'Survivor', year: 1982,
    clues: ['This is a rock song from 1982 with a strong guitar.', 'It is in the film “Rocky III”.', 'Boxers and runners love it to train.'], it: 'L’occhio della tigre' },
  { id: 'imagine', title: 'Imagine', artist: 'John Lennon', year: 1971,
    clues: ['This is a calm piano song from 1971.', 'The singer was in The Beatles before.', 'It asks you to picture a world without wars.'], it: 'Immagina' },
  { id: 'yellow', title: 'Yellow Submarine', artist: 'The Beatles', year: 1966,
    clues: ['This is a happy song from 1966 by a band from Liverpool.', 'Ringo Starr sings the lead.', 'In 1968 there was a cartoon film with the same title.'], it: 'Sottomarino giallo' },
  { id: 'dancing', title: 'Dancing Queen', artist: 'ABBA', year: 1976,
    clues: ['This is a disco song from 1976 by a group from Sweden.', 'The group’s name comes from the first letters of the names of its four members.', 'The title is a queen who loves the dance floor.'], it: 'Regina del ballo' },
  { id: 'birds', title: 'Three Little Birds', artist: 'Bob Marley & The Wailers', year: 1977,
    clues: ['This is a reggae song from 1977.', 'The singer is from Jamaica and has dreadlocks.', 'The message is: don’t worry, everything will be fine. The title has three small animals with wings.'], it: 'Tre uccellini' },
  { id: 'waka', title: 'Waka Waka (This Time for Africa)', artist: 'Shakira', year: 2010,
    clues: ['This is a pop and world-music song from 2010.', 'It was the official song of the football World Cup in South Africa.', 'The singer is from Colombia.'], it: null },
  { id: 'gangnam', title: 'Gangnam Style', artist: 'PSY', year: 2012,
    clues: ['This is a K-pop song from 2012, from South Korea.', 'Its video was the first on YouTube to reach one billion views.', 'The dance looks like riding a horse.'], it: 'Lo stile di Gangnam' },
  { id: 'soldi', title: 'Soldi', artist: 'Mahmood', year: 2019,
    clues: ['This is an Italian pop song from 2019.', 'It won the Sanremo festival and came second at the Eurovision Song Contest in the same year.', 'The title is what you need to buy things (in English: money).'], it: null },
  { id: 'volare', title: 'Volare (Nel blu dipinto di blu)', artist: 'Domenico Modugno', year: 1958,
    clues: ['This is a famous Italian song from 1958.', 'It won Grammy awards in the USA in 1959 and people sing it all over the world.', 'The song says: I fly in a sky painted blue. The title is the Italian verb “to fly”.'], it: null },
  { id: 'bamba', title: 'La Bamba', artist: 'Ritchie Valens', year: 1958,
    clues: ['This is a fast rock and roll song from 1958, in Spanish.', 'It comes from a traditional folk song from Veracruz, in Mexico.', 'The singer was only seventeen, an American with Mexican family.'], it: null },
  { id: 'uptown', title: 'Uptown Funk', artist: 'Mark Ronson ft. Bruno Mars', year: 2014,
    clues: ['This is a funk and pop hit from 2014 that makes everybody dance.', 'The producer is from London and the main singer was born in Hawaii.', 'The title is a rich area of a city + a type of groovy music.'], it: 'Funk dei quartieri alti' },
  { id: 'roar', title: 'Roar', artist: 'Katy Perry', year: 2013,
    clues: ['This is an American pop anthem from 2013.', 'The message is: be brave and show your strength.', 'The title is the sound a lion makes.'], it: 'Ruggito' },
];
if (typeof module !== 'undefined') module.exports = MUSIC_SONGS;
if (typeof window !== 'undefined') window.MUSIC_SONGS = MUSIC_SONGS;
