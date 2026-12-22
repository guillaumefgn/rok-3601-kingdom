// Original compositions. `keyOffset` is the tonic in semitones from D, so that tuned effects match the track.

const drums = (instrument, pattern, velocity) => ({ role: "drums", instrument, pattern, velocity });
const chords = (instrument, low, pattern, velocity, hold) => ({ role: "chords", instrument, low, pattern, velocity, hold });
const degrees = (instrument, low, pattern, velocity, hold) => ({ role: "degrees", instrument, low, pattern, velocity, hold });
const melody = (instrument, line, velocity, octave) => ({ role: "melody", instrument, line, velocity, octave });

const MENU_CALL = `D4/1.5 A3/0.5 D4/2 | A4/3 G4/0.5 F4/0.5 | F4/1.5 G4/0.5 F4/1 D4/1 | E4/3 -/1`;
const MENU_ANSWER = `D4/1.5 E4/0.5 F4/1 A4/1 | C5/2 A4/1 G4/1 | Bb4/1.5 A4/0.5 G4/1 D4/1 | E4/2 C#4/2 |
  D4/1.5 F4/0.5 Bb4/2 | G4/1.5 A4/0.5 G4/1 E4/1 | F4/1 E4/1 D4/2 | D4/2 -/2`;

const MENU = {
  tempo: 66,
  barsPerChunk: 2,
  keyOffset: 0,
  sections: [
    {
      harmony: "Dm Dm Bb C",
      swell: [0.75, 0.9],
      parts: [
        melody("horn", MENU_CALL, 0.75),
        degrees("basses", "C2", "1", 0.6),
        degrees("cellos", "C3", "5", 0.4),
        degrees("lute", "C3", "1.5.8.5.", 0.5),
        drums("taiko", "X.......|........|x.......|......x.", 0.8),
      ],
    },
    {
      harmony: "Dm F Gm A Bb C Dm Dm",
      swell: [0.85, 1],
      parts: [
        melody("horn", MENU_ANSWER, 0.8),
        degrees("basses", "C2", "1", 0.65),
        chords("violas", "A3", "o", 0.42),
        chords("menChoir", "A2", "o", 0.55),
        degrees("lute", "C3", "1.5.8.5.|1.5.8.3.", 0.5),
        drums("taiko", "X.......|......x.|x.......|....x.x.", 0.85),
      ],
    },
  ],
};

const FIRST_THEME = `D4/1 F4/1 A4/1.5 G4/0.5 | F4/1 E4/1 D4/2 | D4/1 F4/1 Bb4/1.5 A4/0.5 | G4/3 E4/1 |
  D4/1 F4/1 A4/2 | C5/1.5 A4/0.5 F4/2 | E4/1 F4/1 G4/1 E4/1 | D4/3 -/1`;
const FIRST_REPLY = `F4/1.5 G4/0.5 F4/1 D4/1 | C5/1.5 Bb4/0.5 A4/2 | Bb4/1 A4/1 G4/1 D4/1 | F4/3 E4/0.5 D4/0.5 |
  D4/1.5 F4/0.5 Bb4/2 | C5/1.5 D5/0.5 C5/1 G4/1 | A4/2 C#5/1 A4/1 | E4/3 -/1`;
const WAR_DRUM = "X.....x.o.....x.|X.....x.o...x.x.";

const LEVEL_1 = {
  tempo: 92,
  barsPerChunk: 2,
  keyOffset: 0,
  sections: [
    {
      harmony: "Dm Dm Bb C Dm F C Dm",
      swell: [0.8, 0.95],
      parts: [
        melody("violas", FIRST_THEME, 0.75),
        degrees("cellosShort", "C2", "1.115.1.", 0.8, 0.8),
        degrees("lute", "C3", "1.5.8.5.", 0.45),
        degrees("basses", "C2", "1", 0.4),
        drums("taiko", WAR_DRUM, 0.75),
        drums("frameDrum", "....x.....x.x...", 0.5),
      ],
    },
    {
      harmony: "Bb F Gm Dm Bb C A A",
      swell: [0.85, 1.05],
      parts: [
        melody("horn", FIRST_REPLY, 0.8),
        melody("violas", FIRST_REPLY, 0.45),
        degrees("cellosShort", "C2", "1.115.1.|1.115.8.", 0.85, 0.8),
        degrees("lute", "C3", "1.5.8.5.", 0.45),
        degrees("basses", "C2", "1", 0.5),
        drums("taiko", WAR_DRUM, 0.85),
        drums("frameDrum", "....x.....x.x.x.", 0.55),
      ],
    },
  ],
};

const MARCH_THEME = `E4/0.5 F#4/0.5 G4/1 B4/2 | C5/1.5 B4/0.5 G4/2 | B4/1 A4/0.5 G4/0.5 D5/2 | A4/2 F#4/1 D4/1 |
  E4/0.5 F#4/0.5 G4/1 B4/2 | E5/1.5 D5/0.5 C5/2 | D5/1 C5/0.5 B4/0.5 A4/1 F#4/1 | B4/3 -/1`;
const MARCH_COUNTER = `B3/1 E4/1 G4/1 F#4/1 | E4/2 G3/1 C4/1 | D4/1.5 E4/0.5 G4/1 B3/1 | F#4/1 D4/1 A3/2 |
  B3/1 E4/1 G4/1 F#4/1 | G4/2 E4/1 G4/1 | F#4/2 D4/2 | D#4/1 F#4/1 B3/2`;
const MARCH_REPLY = `C5/1.5 B4/0.5 A4/1 E5/1 | B4/2 G4/1 B4/1 | C5/1 E5/1 G5/1.5 F#5/0.5 | D5/3 B4/1 |
  C5/1.5 D5/0.5 E5/1 C5/1 | G4/1 C5/1 E5/2 | D#5/1.5 C#5/0.5 B4/1 F#4/1 | D#5/2 B4/2`;
const MARCH_REPLY_COUNTER = `E4/1 C4/1 A3/1 C4/1 | E4/2 B3/2 | G3/1 C4/1 E4/2 | G4/1 D4/1 B3/2 |
  E4/1 A3/1 C4/2 | E4/2 G4/1 E4/1 | F#4/2 D#4/2 | B3/1 C#4/1 D#4/1 F#4/1`;
const GALLOP = "1.111.111.111.5.";

const LEVEL_2 = {
  tempo: 108,
  barsPerChunk: 2,
  keyOffset: 2,
  sections: [
    {
      harmony: "Em C G D Em C D B",
      swell: [0.85, 0.98],
      parts: [
        melody("violins", MARCH_THEME, 0.75),
        melody("horn", MARCH_COUNTER, 0.6),
        degrees("cellosShort", "C2", GALLOP, 0.8, 0.8),
        degrees("lute", "E3", "1.5.8.5.", 0.45),
        degrees("basses", "C2", "1", 0.5),
        drums("taiko", "X..x..x.o..x..x.|X..x..x.o.x.x.x.", 0.8),
        drums("frameDrum", "..x.x.x...x.x.x.", 0.5),
      ],
    },
    {
      harmony: "Am Em C G Am C B B",
      swell: [0.9, 1.08],
      parts: [
        melody("violins", MARCH_REPLY, 0.8),
        melody("horn", MARCH_REPLY_COUNTER, 0.7),
        chords("violas", "G3", "o", 0.4),
        degrees("cellosShort", "C2", GALLOP, 0.85, 0.8),
        degrees("lute", "E3", "1.5.8.5.", 0.45),
        degrees("basses", "C2", "1", 0.55),
        drums("taiko", "X..x..x.o..x..x.|X..x..x.o.x.x.o.", 0.9),
        drums("frameDrum", "..x.x.x...x.x.x.", 0.55),
        drums("fieldDrum", "....o.......o.xx", 0.35),
      ],
    },
  ],
};

const BANNER_THEME = `C4/1 Eb4/1 G4/1.5 F4/0.5 | Eb4/1.5 C4/0.5 Ab4/2 | G4/1.5 F4/0.5 Eb4/1 Bb4/1 | F4/3 D4/1 |
  C4/1 Eb4/1 G4/1 C5/1 | C5/1.5 Bb4/0.5 Ab4/1 Eb4/1 | F4/1 Ab4/1 C5/1 Ab4/1 | G4/2 B4/2`;
const BANNER_REPLY = `C5/2 Ab4/1 C5/1 | Eb5/1.5 D5/0.5 C5/2 | Eb5/1 C5/1 Ab4/1 Bb4/1 | G4/3 Bb4/1 |
  Ab4/1 C5/1 F5/2 | F5/1.5 Eb5/0.5 Db5/2 | D5/2 B4/1 G4/1 | D5/3 -/1`;
const BANNER_COUNTER = `F4/1 C4/1 Ab3/1 F4/1 | G4/2 Eb4/2 | C4/2 Eb4/1 G4/1 | Eb4/1 G4/1 Bb3/2 |
  C4/1 F4/1 Ab4/2 | Ab4/2 F4/2 | G4/2 D4/2 | B3/1 D4/1 G4/2`;
const BANNER_BRIDGE = `C5/3 G4/1 | Db5/2 Ab4/2 | C5/1.5 Db5/0.5 Eb5/1 C5/1 | D5/2 B4/2`;
const MARCH_DRUM = "X..xx.x.X..xx.x.|X..xx.x.X.x.o.oo";

const LEVEL_3 = {
  tempo: 120,
  barsPerChunk: 2,
  keyOffset: -2,
  sections: [
    {
      harmony: "Cm Ab Eb Bb Cm Ab Fm G",
      swell: [0.88, 1],
      parts: [
        melody("horn", BANNER_THEME, 0.85),
        melody("trumpets", BANNER_THEME, 0.45),
        chords("violas", "G3", "o", 0.45),
        degrees("cellosShort", "C2", "1.115.111.118.5.", 0.85, 0.8),
        degrees("basses", "C2", "1...1...", 0.55),
        chords("lowBrass", "C3", "X.....x.........", 0.5, 0.6),
        drums("taiko", MARCH_DRUM, 0.85),
        drums("frameDrum", "..x...x...x...x.", 0.5),
        drums("fieldDrum", "....o..x....o.xx", 0.45),
      ],
    },
    {
      harmony: "Fm Cm Ab Eb Fm Db G G",
      swell: [0.92, 1.06],
      parts: [
        melody("violins", BANNER_REPLY, 0.85),
        melody("trumpets", BANNER_REPLY, 0.5),
        melody("horn", BANNER_COUNTER, 0.7),
        chords("womenChoir", "G4", "o", 0.55),
        chords("menChoir", "G2", "o", 0.55),
        degrees("cellosShort", "C2", "1.115.111.118.5.", 0.85, 0.8),
        degrees("basses", "C2", "1...1...", 0.6),
        drums("taiko", MARCH_DRUM, 0.9),
        drums("fieldDrum", "....o..x....o.xx", 0.5),
        drums("crash", "X...............|................|................|................", 0.35),
      ],
    },
    {
      harmony: "Cm Db Cm G",
      swell: [0.95, 1.15],
      parts: [
        melody("violins", BANNER_BRIDGE, 0.85),
        melody("horn", BANNER_BRIDGE, 0.75, -1),
        chords("lowBrass", "C3", "X..X..X.........", 0.75, 0.7),
        chords("womenChoir", "G4", "o", 0.65),
        chords("menChoir", "G2", "o", 0.65),
        degrees("cellosShort", "C2", "1111511111118151", 0.85, 0.8),
        degrees("basses", "C2", "1...1...", 0.65),
        drums("taiko", "X..X..X.x.x.x.x.|X..X..X.oxoxoXoX", 0.95),
        drums("crash", "X...............|................", 0.35),
      ],
    },
  ],
};

const SIEGE_THEME = `E4/1.5 F4/0.5 E4/1 B3/1 | F4/1.5 G4/0.5 A4/2 | G4/1 F4/0.5 E4/0.5 B4/2 | A4/1.5 F4/0.5 D4/2 |
  E4/1 G4/1 B4/1.5 A4/0.5 | G4/1 B4/1 D5/2 | C5/1.5 A4/0.5 F4/1 A4/1 | B4/3 -/1`;
const SIEGE_REPLY = `C5/1 E5/1 A4/1.5 B4/0.5 | C5/2 A4/1 F4/1 | G4/1 C5/1 E5/1.5 D5/0.5 | D5/2 B4/1 G4/1 |
  E5/1.5 D5/0.5 C5/1 A4/1 | A4/1 C5/1 F5/2 | F#5/1.5 E5/0.5 D#5/2 | B4/3 -/1`;
const SIEGE_CHARGE = `E5/2 B4/1 G4/1 | C5/1.5 D5/0.5 E5/2 | F5/1.5 E5/0.5 C5/1 A4/1 | D5/1 E5/0.5 F#5/0.5 A5/2 |
  G5/1.5 F#5/0.5 E5/2 | G5/1 E5/1 C5/1 E5/1 | F#5/1.5 E5/0.5 D#5/1 B4/1 | B4/1 D#5/1 F#5/2`;
const DRIVING_TAIKO = "X.xxX.xxX.xxX.xx|X.xxX.xxXxXxooXX";
const DRIVING_STRINGS = "1115111811151185";
const EIGHT_BAR_CRASH = `X...............${"|................".repeat(7)}`;

const LEVEL_4 = {
  tempo: 138,
  barsPerChunk: 4,
  keyOffset: 2,
  sections: [
    {
      harmony: "Em F Em Dm Em G F Em",
      swell: [0.9, 1],
      parts: [
        melody("horn", SIEGE_THEME, 0.9),
        melody("lowBrass", SIEGE_THEME, 0.6, -1),
        chords("lowBrass", "C3", "X..x..x.....|X..x..x...x.", 0.5, 0.6),
        degrees("cellosShort", "C2", DRIVING_STRINGS, 0.9, 0.8),
        degrees("basses", "C2", "1...1...", 0.6),
        drums("taiko", DRIVING_TAIKO, 0.9),
        drums("fieldDrum", "....X..x....X.xx", 0.5),
        drums("crash", EIGHT_BAR_CRASH, 0.45),
      ],
    },
    {
      harmony: "Am F C G Am F B B",
      swell: [0.95, 1.05],
      parts: [
        melody("violins", SIEGE_REPLY, 0.9),
        melody("trumpets", SIEGE_REPLY, 0.6),
        chords("womenChoir", "G4", "o", 0.55),
        chords("menChoir", "G2", "o", 0.55),
        chords("lowBrass", "C3", "X.....X.........", 0.6, 0.7),
        degrees("cellosShort", "C2", DRIVING_STRINGS, 0.9, 0.8),
        degrees("basses", "C2", "1...1...", 0.6),
        drums("taiko", DRIVING_TAIKO, 0.92),
        drums("fieldDrum", "....X..x....X.xx", 0.5),
        drums("crash", EIGHT_BAR_CRASH, 0.4),
      ],
    },
    {
      harmony: "Em C F D Em C B B",
      swell: [1, 1.15],
      parts: [
        melody("trumpets", SIEGE_CHARGE, 0.8),
        melody("violins", SIEGE_CHARGE, 0.8),
        melody("horn", SIEGE_CHARGE, 0.75, -1),
        chords("menChoir", "G2", "o", 0.65),
        chords("lowBrass", "C3", "X..X..X.X..X..X.", 0.6, 0.6),
        degrees("cellosShort", "C2", DRIVING_STRINGS, 0.95, 0.8),
        degrees("basses", "C2", "1...1...", 0.65),
        drums("taiko", "X.xxX.xxXxxXxxXx|XxxxXxxxXxXxXXXX", 0.95),
        drums("fieldDrum", "x.x.X.xxx.x.X.xx", 0.5),
        drums("crash", "X...............|................|................|................", 0.45),
      ],
    },
  ],
};

const DOOM_CHANT = `D5/3 Eb5/1 | D5/2 A4/2 | Bb4/2 G4/1 Bb4/1 | A4/4 |
  D5/3 Eb5/1 | D5/2 F5/2 | G5/1.5 F5/0.5 Eb5/2 | E5/2 C#5/2`;
const DUEL_THEME = `A4/1 D5/1 F5/1.5 E5/0.5 | D5/1.5 C5/0.5 Bb4/1 D5/1 | C5/1 F5/1 A5/2 | G5/1.5 F5/0.5 E5/1 C5/1 |
  D5/1 E5/0.5 F5/0.5 A5/1.5 F5/0.5 | G5/2 D5/1 Bb4/1 | F5/1.5 G5/0.5 F5/1 D5/1 | E5/3 C#5/1`;
const DUEL_COUNTER = `D4/2 A4/1 F4/1 | F4/2 D4/2 | A4/1 C5/1 F4/2 | E4/2 G4/1 E4/1 |
  F4/1 D4/1 A3/1 D4/1 | Bb4/1 G4/1 D4/2 | D4/1 F4/1 Bb4/2 | A4/2 E4/1 A4/1`;
const CROWN_CHORALE = `D5/2 F5/2 | C5/3 A4/1 | E5/2 G5/2 | F5/2 D5/2 |
  D5/1 F5/1 Bb5/2 | Bb5/1.5 A5/0.5 G5/2 | G5/2 E5/2 | F#5/2 D#5/2`;
const LAST_STAND = `E5/2 G5/2 | F#5/2 A5/2 | B5/2 G5/1 E5/1 | D5/1 G5/1 B5/2 |
  A5/1.5 G5/0.5 F5/2 | G5/2 E5/2 | F5/1.5 G5/0.5 F5/1 D5/1 | E5/2 C#5/2`;
const DOOM_TAIKO = "X.xxX.xxXxxXxxXx|XxxXxxXxXxXxooXX";

const duelParts = (intensity) => [
  melody("trumpets", DUEL_THEME, 0.8 * intensity),
  melody("violins", DUEL_THEME, 0.85 * intensity),
  melody("horn", DUEL_COUNTER, 0.8 * intensity),
  chords("menChoir", "G2", "o", 0.65 * intensity),
  chords("lowBrass", "C3", "X..X..X...X.....", 0.65 * intensity, 0.65),
  degrees("cellosShort", "C2", DRIVING_STRINGS, 0.95, 0.8),
  degrees("basses", "C2", "1...1...", 0.7),
  drums("taiko", DOOM_TAIKO, 0.95),
  drums("fieldDrum", "x.x.X.xxx.x.X.xx", 0.55),
  drums("anvil", "....x.......x...", 0.35 * intensity),
  drums("crash", EIGHT_BAR_CRASH, 0.5),
];

const LEVEL_5 = {
  tempo: 152,
  barsPerChunk: 4,
  keyOffset: 0,
  sections: [
    {
      harmony: "Dm Dm Eb Dm Dm Bb Eb A",
      swell: [0.95, 1.05],
      parts: [
        melody("womenChoir", DOOM_CHANT, 0.95),
        melody("menChoir", DOOM_CHANT, 0.9, -1),
        chords("lowBrass", "C3", "X..X..X.........|X..X..X...X.X...", 0.9, 0.65),
        chords("trumpets", "A4", "X..X..X.........|X..X..X...X.X...", 0.4, 0.5),
        degrees("cellosShort", "C2", DRIVING_STRINGS, 0.95, 0.8),
        degrees("basses", "C2", "1...1...", 0.7),
        drums("taiko", DOOM_TAIKO, 1),
        drums("anvil", "X.......|........", 0.4),
        drums("crash", "X...............|................|................|................", 0.5),
      ],
    },
    { harmony: "Dm Bb F C Dm Gm Bb A", swell: [0.95, 1.05], parts: duelParts(0.95) },
    {
      harmony: "Bb F C Dm Bb Gm C B",
      swell: [0.9, 1.15],
      parts: [
        melody("womenChoir", CROWN_CHORALE, 1),
        melody("violins", CROWN_CHORALE, 0.8),
        melody("horn", CROWN_CHORALE, 0.8, -1),
        chords("womenChoir", "G4", "o", 0.4),
        chords("menChoir", "G2", "o", 0.8),
        chords("lowBrass", "C3", "X.......", 0.65, 0.95),
        degrees("lute", "C4", "15818581", 0.45),
        degrees("cellosShort", "C2", "1.1.1.1.1.1.1.1.", 0.7, 0.8),
        degrees("basses", "C2", "1", 0.75),
        drums("taiko", "X.......o.x.....|X.......o.x.....|X.......o.x.....|X.......o.x.xxxx", 1),
        drums("frameDrum", "x.x.x.x.x.x.x.x.", 0.55),
        drums("crash", "X...............|................", 0.42),
      ],
    },
    { harmony: "Dm Bb F C Dm Gm Bb A", transpose: 2, swell: [1.02, 1.12], parts: duelParts(1.02) },
    {
      harmony: "C D Em G F C Bb A",
      swell: [1.05, 1.18],
      parts: [
        melody("womenChoir", LAST_STAND, 1),
        melody("trumpets", LAST_STAND, 0.75),
        melody("horn", LAST_STAND, 0.8, -1),
        chords("menChoir", "G2", "o", 0.75),
        chords("lowBrass", "C3", "X..X..X.X..X..X.", 0.75, 0.65),
        degrees("cellosShort", "C2", DRIVING_STRINGS, 0.95, 0.8),
        degrees("basses", "C2", "1...1...", 0.7),
        drums("taiko", "XxxXxxXxXxxXxxXx|XxXxXxXxXXXXXXXX", 0.97),
        drums("fieldDrum", "x.x.X.xxx.x.X.xx", 0.55),
        drums("anvil", "X.......|....X...", 0.4),
        drums("crash", "X...............|................", 0.5),
      ],
    },
  ],
};

export const TRACKS = { menu: MENU, 1: LEVEL_1, 2: LEVEL_2, 3: LEVEL_3, 4: LEVEL_4, 5: LEVEL_5 };

const LEVEL_WON = {
  tempo: 150,
  beatsPerBar: 2,
  sections: [
    {
      harmony: "Bb C D D",
      parts: [
        melody("trumpets", "D5/0.5 D5/0.5 F5/1 | E5/0.5 E5/0.5 G5/1 | F#5/2 | F#5/2", 0.9),
        chords("horn", "A3", "x|x|x|.", 0.9, 1.6),
        chords("violins", "A4", "o|o|X|.", 0.45, 1.6),
        degrees("lowBrass", "C2", "1|1|1|.", 0.8, 1.6),
        drums("taiko", "X.xx|X.xx|X...|....", 1),
        drums("crash", "....|....|X...|....", 0.6),
      ],
    },
  ],
};

const LEVEL_LOST = {
  tempo: 84,
  beatsPerBar: 2,
  sections: [
    {
      harmony: "Eb Dm Dm",
      swell: [1, 0.8],
      parts: [
        melody("horn", "Bb3/1 G3/1 | F3/1 E3/1 | D3/2", 0.9),
        chords("menChoir", "G2", "X", 0.8),
        degrees("lowBrass", "C2", "1", 0.7),
        degrees("basses", "C2", "1", 0.8),
        drums("taiko", "X...|X...|X...", 1),
      ],
    },
  ],
};

const VICTORY = {
  tempo: 140,
  beatsPerBar: 2,
  sections: [
    {
      harmony: "Dm Bb F C D D D",
      swell: [0.85, 1.1],
      parts: [
        melody("trumpets", "A4/0.5 D5/0.5 F5/1 | F5/1 D5/1 | A5/1.5 F5/0.5 | G5/1 E5/1 | F#5/0.5 F#5/0.5 A5/1 | A5/4", 0.9),
        melody("violins", "A4/0.5 D5/0.5 F5/1 | F5/1 D5/1 | A5/1.5 F5/0.5 | G5/1 E5/1 | F#5/0.5 F#5/0.5 A5/1 | A5/4", 0.7),
        chords("womenChoir", "A4", "o", 0.8),
        chords("menChoir", "A2", "o", 0.8),
        chords("horn", "A3", "x", 0.8),
        degrees("lowBrass", "C2", "1", 0.8),
        drums("taiko", "X.xx|X.xx|X.xx|XxXX|X.xx|X.XX|X...", 1),
        drums("crash", "X...|....|....|....|X...|....|X...", 0.6),
      ],
    },
  ],
};

const WAVE_START = {
  tempo: 120,
  beatsPerBar: 2,
  sections: [
    {
      harmony: "D D",
      parts: [
        melody("horn", "D3/0.5 A3/1.5 | A3/1 -/1", 1),
        melody("lowBrass", "D3/0.5 D3/1.5 | D3/1 -/1", 0.7),
        drums("taiko", "X.X.|....", 0.9),
      ],
    },
  ],
};

export const STINGERS = { waveStart: WAVE_START, levelWon: LEVEL_WON, levelLost: LEVEL_LOST, victory: VICTORY };
