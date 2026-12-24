export const PLAYBACK_RATES = [0.5, 1, 1.5, 2, 2.5, 3];
export const stepInterval = rate => 600 / rate;
export function readPlaybackRate(params) {
  const rate = Number(params.get('rate'));
  if (rate >= 3) return 3;
  if (PLAYBACK_RATES.includes(rate)) return rate;
  const oldSpeed = Number(params.get('speed'));
  if (Number.isInteger(oldSpeed) && oldSpeed >= 1 && oldSpeed <= 10) {
    return Math.max(0.5, Math.min(3, Math.round(1200 / (1100 - 100 * oldSpeed)) / 2));
  }
  return 1;
}
