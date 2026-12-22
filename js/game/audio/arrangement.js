import { DEGREE_INDEXES, RHYTHM_ACCENTS, parseChord, parseMelody, parsePitch, placeAbove } from "./notation.js";

function splitBars(pattern) {
  return pattern.split("|").map((bar) => bar.trim());
}

/** Each played step, with the beats until the next one so that notes can be held. */
function readSteps(bar, beatsPerBar) {
  const stepBeats = beatsPerBar / bar.length;
  const played = [...bar].map((symbol, index) => ({ symbol, index })).filter(({ symbol }) => symbol !== ".");
  return played.map(({ symbol, index }, order) => {
    const nextIndex = order + 1 < played.length ? played[order + 1].index : bar.length;
    return { symbol, beat: index * stepBeats, beats: (nextIndex - index) * stepBeats };
  });
}

function forEachStep(part, section, visit) {
  const bars = splitBars(part.pattern);
  section.chords.forEach((chord, barIndex) => {
    for (const step of readSteps(bars[barIndex % bars.length], section.beatsPerBar)) {
      visit({ ...step, chord, beat: barIndex * section.beatsPerBar + step.beat });
    }
  });
}

function arrangeMelody(part, section) {
  const { notes, beats } = parseMelody(part.line, section.beatsPerBar);
  const expected = section.chords.length * section.beatsPerBar;
  if (beats !== expected) throw new Error(`Melody lasts ${beats} beats, expected ${expected}`);
  const shift = section.transpose + 12 * (part.octave ?? 0);
  return notes.map((note) => ({ beat: note.beat, beats: note.beats * (part.hold ?? 1), midi: note.midi + shift, accent: note.beats >= 1 ? 1 : 0.85 }));
}

function arrangeDegrees(part, section) {
  const low = parsePitch(part.low);
  const notes = [];
  forEachStep(part, section, ({ symbol, beat, beats, chord }) => {
    const root = placeAbove(chord[0], low);
    const midi = symbol === "8" ? root + 12 : placeAbove(chord[DEGREE_INDEXES[symbol]], root);
    notes.push({ beat, beats: beats * (part.hold ?? 1), midi, accent: Number.isInteger(beat) ? 1 : 0.7 });
  });
  return notes;
}

function arrangeChords(part, section) {
  const low = parsePitch(part.low);
  const notes = [];
  forEachStep(part, section, ({ symbol, beat, beats, chord }) => {
    for (const pitchClass of chord) {
      notes.push({ beat, beats: beats * (part.hold ?? 1), midi: placeAbove(pitchClass, low), accent: RHYTHM_ACCENTS[symbol] });
    }
  });
  return notes;
}

function arrangeDrums(part, section) {
  const notes = [];
  forEachStep(part, section, ({ symbol, beat, beats }) => notes.push({ beat, beats, accent: RHYTHM_ACCENTS[symbol] }));
  return notes;
}

const ARRANGERS = { melody: arrangeMelody, degrees: arrangeDegrees, chords: arrangeChords, drums: arrangeDrums };

function arrangeSection(section) {
  const totalBeats = section.chords.length * section.beatsPerBar;
  const [quiet, loud] = section.swell;
  return section.parts.flatMap((part) =>
    ARRANGERS[part.role](part, section).map(({ accent, ...note }) => ({
      ...note,
      role: part.role,
      instrument: part.instrument,
      velocity: part.velocity * accent * (quiet + (loud - quiet) * (note.beat / totalBeats)),
    })),
  );
}

/** Turns a score into notes timed in seconds, sorted by time. */
export function arrange(score) {
  const beatsPerBar = score.beatsPerBar ?? 4;
  const secondsPerBeat = 60 / score.tempo;
  const notes = [];
  const chords = [];
  let sectionBeat = 0;
  for (const source of score.sections) {
    const transpose = source.transpose ?? 0;
    const section = {
      beatsPerBar,
      transpose,
      swell: source.swell ?? [1, 1],
      parts: source.parts,
      chords: source.harmony.split(" ").map((name) => parseChord(name, transpose)),
    };
    for (const { beat, beats, ...note } of arrangeSection(section)) {
      notes.push({ ...note, time: (sectionBeat + beat) * secondsPerBeat, duration: beats * secondsPerBeat });
    }
    chords.push(...section.chords);
    sectionBeat += section.chords.length * beatsPerBar;
  }
  notes.sort((a, b) => a.time - b.time);
  return { notes, chords, barDuration: beatsPerBar * secondsPerBeat, duration: sectionBeat * secondsPerBeat };
}
