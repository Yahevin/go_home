import { HOUR } from 'src/constants/common';

// выбранное сегодня время в будущем трактуем как вчера (пикер времени не знает дату)
export const resolvePickedTimestamp = (ts: number) => {
  return ts > Date.now() ? ts - 24 * HOUR : ts;
};
