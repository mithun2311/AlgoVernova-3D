export const PLAYBACK_RATES = Array.from({ length: 12 }, (_, i) => (i + 1) / 2);
export const stepInterval = rate => 600 / rate;

export function readPlaybackRate(params) {
  const rate = Number(params.get('rate'));
  if (PLAYBACK_RATES.includes(rate)) return rate;
  const oldSpeed = Number(params.get('speed'));
  if (Number.isInteger(oldSpeed) && oldSpeed >= 1 && oldSpeed <= 10) {
    return Math.round(1200 / (1100 - 100 * oldSpeed)) / 2;
  }
  return 1;
}
