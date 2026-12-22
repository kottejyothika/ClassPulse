export function measure(samples, bins, rate) {
  const level = Math.round(
    10 *
      Math.log10(
        1e-10 + samples.reduce((a, v) => a + v * v, 0) / samples.length,
      ),
  );
  let band = 0,
    total = 0;
  bins.forEach((v, i) => {
    const f = (i * rate) / (2 * bins.length);
    total += v * v;
    if (f >= 250 && f <= 3500) band += v * v;
  });
  return { level, active: level > -45 && band > total * 0.55 };
}
