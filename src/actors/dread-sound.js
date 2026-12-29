// Mouth and breath gestures. Each point gives time (ms), glottal pitch
// (Hz), closure strength, air pressure, then the first two formants (Hz).
const gestures = {
  intake: [
    [0, 111, 0, 0, 398, 1389],
    [18, 89, 0.02, 0.32, 405, 1381],
    [46, 101, 0, 0.23, 419, 1427],
    [96, 127, 0, 0.56, 462, 1519],
    [143, 143, 0, 0.73, 492, 1593],
    [202, 157, 0, 0.69, 529, 1627],
    [261, 164, 0.01, 0.93, 535, 1610],
    [289, 167, 0.01, 1, 545, 1615],
    [306, 149, 0, 0.56, 516, 1512],
    [327, 127, 0, 0.16, 474, 1413],
    [360, 111, 0, 0, 411, 1375],
  ],
  gasp: [
    [0, 74, 0, 0, 330, 931],
    [10, 91, 0.22, 1.4, 389, 1043],
    [26, 118, 0.83, 1.57, 618, 1217],
    [48, 123, 0.94, 1.46, 719, 1426],
    [97, 142, 0.73, 1.32, 831, 1519],
    [163, 121, 0.91, 1.61, 816, 1514],
    [214, 104, 0.94, 1.37, 799, 1487],
    [246, 113, 0.93, 1.51, 766, 1479],
    [306, 96, 0.88, 1.33, 744, 1465],
    [359, 78, 0.79, 1.04, 678, 1398],
    [393, 69, 0.36, 0.91, 609, 1342],
    [451, 76, 0.64, 1.17, 637, 1308],
    [494, 82, 0.69, 1.26, 667, 1351],
    [557, 76, 0.27, 1.07, 594, 1273],
    [587, 69, 0.08, 0.28, 481, 1162],
    [641, 93, 0.11, 0.47, 392, 1058],
    [676, 113, 0.17, 0.86, 522, 1173],
    [701, 99, 0.3, 1.17, 564, 1242],
    [747, 86, 0.14, 0.91, 529, 1327],
    [808, 77, 0.04, 0.48, 499, 1349],
    [833, 69, 0.01, 0.25, 517, 1329],
    [907, 62, 0, 0.19, 472, 1241],
    [937, 79, 0.14, 0.57, 432, 1115],
    [975, 98, 0.21, 0.79, 503, 1151],
    [1006, 87, 0.08, 0.81, 514, 1213],
    [1065, 67, 0, 0.37, 507, 1237],
    [1099, 61, 0, 0.31, 489, 1272],
    [1142, 77, 0.16, 0.74, 455, 1243],
    [1198, 84, 0.09, 0.79, 493, 1264],
    [1274, 72, 0.02, 0.47, 469, 1194],
    [1387, 67, 0.03, 0.37, 519, 1247],
    [1469, 62, 0.01, 0.28, 581, 1282],
    [1582, 57, 0, 0.19, 572, 1253],
    [1712, 61, 0, 0, 508, 1211],
  ],
  shriek: [
    [0, 293, 0, 0, 454, 1782],
    [13, 407, 0.227, 0.661, 682, 1804],
    [29, 517, 1.009, 0.783, 923, 1867],
    [68, 673, 1.066, 0.6, 1018, 1871],
    [101, 763, 1.134, 0.618, 1109, 1798],
    [156, 789, 1.134, 0.6, 1148, 1752],
    [210, 801, 0.986, 0.705, 1124, 1739],
    [237, 773, 1.1, 0.583, 1100, 1704],
    [294, 802, 1.02, 0.513, 1097, 1747],
    [349, 845, 1.134, 0.531, 1091, 1767],
    [393, 827, 1.043, 0.618, 1100, 1730],
    [431, 783, 1.111, 0.6, 1109, 1783],
    [488, 773, 0.931, 0.679, 1096, 1791],
    [537, 711, 0.66, 0.626, 1058, 1698],
    [569, 735, 0.848, 0.566, 1082, 1705],
    [621, 747, 0.813, 0.626, 1119, 1778],
    [658, 689, 0.794, 0.583, 1144, 1750],
    [683, 672, 0.813, 0.6, 1122, 1686],
    [721, 694, 0.705, 0.805, 1097, 1693],
    [767, 672, 0.741, 0.75, 1095, 1716],
    [821, 657, 0.598, 0.793, 1066, 1710],
    [867, 607, 0.724, 0.893, 1023, 1661],
    [914, 580, 0.66, 0.86, 1001, 1675],
    [961, 537, 0.759, 0.716, 976, 1624],
    [1011, 551, 0.652, 0.75, 944, 1634],
    [1064, 532, 0.526, 0.76, 913, 1640],
    [1111, 501, 0.553, 0.694, 909, 1623],
    [1168, 457, 0.411, 0.705, 874, 1582],
    [1203, 419, 0.25, 0.584, 831, 1550],
    [1241, 382, 0.33, 0.606, 798, 1567],
    [1296, 328, 0.241, 0.452, 738, 1596],
    [1356, 339, 0.169, 0.429, 707, 1611],
    [1383, 294, 0.107, 0.342, 693, 1593],
    [1407, 275, 0.062, 0.319, 646, 1606],
    [1446, 253, 0.009, 0.342, 580, 1590],
    [1541, 214, 0, 0.209, 522, 1586],
    [1689, 196, 0, 0, 431, 1576],
  ],
}

export const dreadRate = 24000
const perMs = dreadRate / 1000

// Damped air pockets rise in pitch as they collapse. Clusters follow
// each interruption of the breath, thinning out as the throat clears.
function* sputter(pcm, random) {
  for (const ms of [
    0, 13, 44, 305, 437, 511, 572, 587, 647, 731, 745, 751, 832, 958, 985, 1116, 1124, 1207, 1282, 1393,
  ]) {
    for (let n = 0; n < 6; n++) {
      const start = Math.round((ms + 4 + random() ** 2 * 92) * perMs)
      const pitch = (2 * Math.PI * (543 + random() ** 2 * 2236)) / dreadRate
      const decay = Math.exp(-1 / (perMs * (1.4 + random() * 4.6)))
      let amp = (0.059 + random() * 0.092) * (ms < 600 ? 1.3 : ms < 1100 ? 1 : 0.64)
      for (let j = 0; j < 512 && start + j < pcm.length; j++) {
        pcm[start + j] += Math.sin(j * pitch * (1 + j * 0.00093)) * amp * Math.min(1, j / 9)
        amp *= decay
      }
    }
    yield
  }
}

// Keep filter memory across the 1 ms control frames, even while the
// mouth shape and vocal pitch change independently.
function formant(bandwidth, level) {
  const damping = Math.exp((-Math.PI * bandwidth) / dreadRate)
  const b = damping ** 2
  const c = 0.5 * (1 - b) * level
  let y = 0,
    prev = 0
  return (excitation, pcm, start, hz) => {
    const a = 2 * damping * Math.cos((2 * Math.PI * hz) / dreadRate)
    for (let i = start; i < start + perMs; i++) {
      const sample = c * excitation[i - start] + a * y - b * prev
      prev = y
      y = sample
      pcm[i] += sample
    }
  }
}

// Synthesis yields between small chunks so it can run in idle time.
// The generator owns the oscillator phases and filter history.
export function* dreadVoice(name, random = Math.random) {
  const contour = gestures[name]
  const scream = name === 'shriek'
  const drowned = name === 'gasp'
  const pcm = new Float32Array(contour.at(-1)[0] * perMs)
  const excitation = new Float32Array(perMs)
  const f1 = formant(scream ? 212 : drowned ? 226 : 251, 1),
    f2 = formant(298, drowned ? 0.68 : scream ? 0.687 : 0.76),
    f3 = formant(465, scream ? 0.42 : 0.43),
    chest = formant(154, drowned ? 0.76 : scream ? 0.298 : 0.107)
  let phase = 1,
    speed = 0,
    open = 1,
    force = 1,
    flow = 0,
    previous = 0,
    older = 0,
    tremor = 0,
    rattle = 0,
    rasp = 0
  for (let k = 1; k < contour.length; k++) {
    const a = contour[k - 1],
      b = contour[k]
    for (let ms = a[0]; ms < b[0]; ms++) {
      const start = ms * perMs
      const t = (ms - a[0]) / (b[0] - a[0])
      const pitch = a[1] + t * (b[1] - a[1])
      const voice = a[2] + t * (b[2] - a[2])
      const air = a[3] + t * (b[3] - a[3])
      for (let i = start; i < start + perMs; i++) {
        const noise = 2 * random() - 1
        tremor += 0.014 * (noise - tremor)
        rattle += Math.max(1, (drowned ? 30 : 71) + 190 * tremor) / dreadRate
        if (rattle >= 1) rattle -= 1
        rasp += 0.067 * (noise - rasp)
        if (phase >= 1) {
          phase -= 1
          const tight = scream && pitch > 475
          speed = (pitch * (1 + (random() - 0.5) * (tight ? 0.097 : 0.375))) / dreadRate
          open = 0.46 + random() * (tight ? 0.131 : 0.28)
          force = random() < (drowned ? 0.23 : 0.084) ? 0.16 : 0.64 + random() * 0.67
        }
        // Differentiate one pulse of airflow. The folds part gradually,
        // snap shut, and fail to meet on some cycles under strain.
        const u = Math.min(1, phase / open)
        const next = 9.48 * u * u * u * (1 - u)
        const glottis = ((next - flow) * 0.11 * force) / speed
        flow = next
        phase += speed
        // Irregular false-fold vibration breaks up the high scream
        // and gives the drowned voice a slower, wetter rattle.
        const flutter = (drowned ? 0.44 : scream ? 0.267 : 0) * (1 - 4 * Math.abs(rattle - 0.5))
        const drive =
          (glottis * voice + (noise + 0.5 * rasp) * air * (0.31 + 0.23 * flow)) *
          (1 + flutter + (drowned ? 5.2 : 3.4) * tremor)
        // All formants share the same band-pass filter input.
        excitation[i - start] = drive - older
        older = previous
        previous = drive
      }
      f1(excitation, pcm, start, a[4] + t * (b[4] - a[4]))
      f2(excitation, pcm, start, a[5] + t * (b[5] - a[5]))
      f3(excitation, pcm, start, scream ? 2890 : drowned ? 2520 : 2670)
      chest(excitation, pcm, start, drowned ? 128 : scream ? 752 : 272)
      if (ms % 16 === 15) yield
    }
  }
  if (drowned) yield* sputter(pcm, random)
  // Soft saturation followed by a three-tap low-pass.
  const gain = scream ? 4.9 : drowned ? 5.4 : 4.87
  const level = drowned ? 0.43 : scream ? 0.29 : 0.28
  let s1 = 0,
    s2 = 0
  for (let i = 0; i < pcm.length; i++) {
    const y = Math.tanh(pcm[i] * gain) * level
    pcm[i] = (y + 2 * s1 + s2) * 0.25 * Math.min(1, i / 68, (pcm.length - i - 1) / 192)
    s2 = s1
    s1 = y
    if (i % 2048 === 2047) yield
  }
  return pcm
}
