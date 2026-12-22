// One mood per level, from a quiet blue night to the apocalypse. Colours are [red, green, blue].
// haze: what distance fades into. cloudCover: 0 overcast .. 1 clear. mist, embers: strength and count. fires: how many camp fires burn on the ridge.
export const MOODS = [
  {
    skyTop: [7, 13, 36], skyMiddle: [24, 46, 98], skyHorizon: [112, 150, 204],
    cloudDark: [16, 28, 62], cloudLight: [128, 160, 214], cloudCover: 0.54, stars: 150,
    celestial: { kind: "moon", x: 104, y: 44, radius: 21, color: [226, 236, 255] },
    haze: [92, 123, 168], rockFar: [44, 66, 112], rockNear: [15, 24, 46],
    groundDark: [19, 24, 37], groundLight: [84, 88, 104], keyLight: [168, 198, 250],
    mist: { color: [140, 172, 222], strength: 0.13 }, embers: 0, fires: 2, lightning: false, cracks: false,
    castleTint: [18, 34, 78], castleTintStrength: 0.26,
  },
  {
    skyTop: [10, 20, 30], skyMiddle: [38, 62, 76], skyHorizon: [150, 176, 182],
    cloudDark: [26, 42, 54], cloudLight: [138, 164, 172], cloudCover: 0.4, stars: 0,
    celestial: { kind: "moon", x: 112, y: 46, radius: 18, color: [206, 224, 226] },
    haze: [122, 144, 150], rockFar: [66, 92, 102], rockNear: [22, 34, 42],
    groundDark: [21, 27, 31], groundLight: [86, 94, 94], keyLight: [180, 208, 212],
    mist: { color: [172, 196, 200], strength: 0.26 }, embers: 12, fires: 4, lightning: false, cracks: false,
    castleTint: [22, 46, 58], castleTintStrength: 0.26,
  },
  {
    skyTop: [24, 13, 36], skyMiddle: [112, 40, 42], skyHorizon: [255, 158, 66],
    cloudDark: [46, 20, 38], cloudLight: [236, 112, 52], cloudCover: 0.44, stars: 0,
    celestial: { kind: "sun", x: 240, y: 128, radius: 60, color: [255, 180, 84] },
    haze: [150, 66, 44], rockFar: [84, 34, 40], rockNear: [32, 14, 22],
    groundDark: [28, 19, 24], groundLight: [100, 70, 60], keyLight: [255, 170, 96],
    mist: { color: [214, 116, 70], strength: 0.12 }, embers: 34, fires: 6, lightning: false, cracks: false,
    castleTint: [66, 28, 40], castleTintStrength: 0.36,
  },
  {
    skyTop: [9, 8, 18], skyMiddle: [46, 26, 50], skyHorizon: [186, 78, 84],
    cloudDark: [15, 12, 26], cloudLight: [122, 72, 98], cloudCover: 0.32, stars: 0,
    celestial: { kind: "none", x: 330, y: 40, radius: 40, color: [190, 80, 100] },
    haze: [78, 40, 60], rockFar: [62, 34, 54], rockNear: [18, 13, 26],
    groundDark: [18, 16, 27], groundLight: [78, 68, 84], keyLight: [214, 146, 168],
    mist: { color: [150, 110, 140], strength: 0.12 }, embers: 46, fires: 6, lightning: true, cracks: false,
    castleTint: [32, 20, 50], castleTintStrength: 0.42,
  },
  {
    skyTop: [30, 2, 8], skyMiddle: [120, 12, 16], skyHorizon: [246, 78, 34],
    cloudDark: [36, 4, 12], cloudLight: [212, 44, 28], cloudCover: 0.42, stars: 0,
    celestial: { kind: "eclipse", x: 240, y: 52, radius: 34, color: [255, 120, 60] },
    haze: [118, 24, 22], rockFar: [66, 10, 16], rockNear: [26, 6, 12],
    groundDark: [22, 11, 15], groundLight: [88, 50, 48], keyLight: [255, 122, 84],
    mist: { color: [170, 40, 34], strength: 0.12 }, embers: 70, fires: 6, lightning: true, cracks: true,
    castleTint: [70, 14, 26], castleTintStrength: 0.4,
  },
];
