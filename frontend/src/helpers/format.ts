const NBSP = '\u00a0';

/** 90 -> "1 h 30 min", kept on one line */
export const formatMinutes = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const parts = [hours > 0 && `${hours}${NBSP}h`, (rest > 0 || hours === 0) && `${rest}${NBSP}min`];
  return parts.filter(Boolean).join(NBSP);
};

/** Total time, and how much of it is preparation when that is not all of it */
export const formatTimes = ({ totalTime, preparationTime }: { totalTime: number; preparationTime: number }): string =>
  preparationTime < totalTime
    ? `Aikaa ${formatMinutes(totalTime)}, josta valmistelua ${formatMinutes(preparationTime)}`
    : `Aikaa ${formatMinutes(totalTime)}`;

/** Scales a quantity and formats it the Finnish way: 1.5 -> "1,5" */
export const formatQty = (qty: number, scale = 1): string =>
  (Math.round(qty * scale * 100) / 100).toLocaleString('fi-FI');
