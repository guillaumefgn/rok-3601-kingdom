const PITCH_CLASSES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const ACCIDENTALS = { "": 0, "#": 1, b: -1 };
const CHORD_INTERVALS = { "": [0, 4, 7], m: [0, 3, 7] };

export const RHYTHM_ACCENTS = { x: 0.55, o: 0.78, X: 1 };
export const DEGREE_INDEXES = { 1: 0, 3: 1, 5: 2 };

export function midiToFrequency(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function parsePitchClass(letter, accidental) {
  return (PITCH_CLASSES[letter] + ACCIDENTALS[accidental] + 12) % 12;
}

export function parsePitch(name) {
  const match = /^([A-G])([#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`Invalid pitch "${name}"`);
  const [, letter, accidental, octave] = match;
  return PITCH_CLASSES[letter] + ACCIDENTALS[accidental] + 12 * (Number(octave) + 1);
}

/** "Dm" -> pitch classes [root, third, fifth]. */
export function parseChord(name, transpose = 0) {
  const match = /^([A-G])([#b]?)(m?)$/.exec(name);
  if (!match) throw new Error(`Invalid chord "${name}"`);
  const [, letter, accidental, quality] = match;
  const root = parsePitchClass(letter, accidental) + transpose;
  return CHORD_INTERVALS[quality].map((interval) => (root + interval + 12) % 12);
}

/** Lowest pitch of the given class at or above `low`. */
export function placeAbove(pitchClass, low) {
  return low + ((pitchClass - low) % 12 + 12) % 12;
}

/** "D4/1.5 -/0.5 | A4/2" -> [{ beat, beats, midi }]; "-" is a rest, "|" checks the bar length. */
export function parseMelody(line, beatsPerBar) {
  const notes = [];
  let beat = 0;
  for (const token of line.trim().split(/\s+/)) {
    if (token === "|") {
      if (beat % beatsPerBar !== 0) throw new Error(`Bar line off the beat (${beat}) in "${line}"`);
      continue;
    }
    const [pitch, length] = token.split("/");
    const beats = Number(length);
    if (!(beats > 0)) throw new Error(`Invalid length in "${token}"`);
    if (pitch !== "-") notes.push({ beat, beats, midi: parsePitch(pitch) });
    beat += beats;
  }
  return { notes, beats: beat };
}
