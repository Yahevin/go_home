import { Drink } from 'src/types';
import { v4 as uuid } from 'uuid';

// отметка «начало» сессии
export const isSessionStart = (item: Drink) => item.kind === 'start';

export const makeStartRecord = (timestamp: number): Drink => ({
  timestamp,
  volume: 0,
  strength: 0,
  percentage: 0,
  id: uuid(),
  kind: 'start',
});
