import { Drink } from 'src/types';
import { v4 as uuid } from 'uuid';

// отметка «начало» сессии
export const isSessionStart = (item: Drink) => item.kind === 'start';

// последний якорь («начало» текущей волны); null - якорей нет.
// «Последний» по времени, а не по порядку массива: явное «начал...» может
// сдвинуть якорь назад
export const getLatestAnchor = (drinks: Drink[]): Drink | null => {
  const anchors = drinks.filter(isSessionStart);

  return anchors.length > 0
    ? anchors.reduce((latest, item) => (item.timestamp > latest.timestamp ? item : latest))
    : null;
};

export const makeStartRecord = (timestamp: number): Drink => ({
  timestamp,
  volume: 0,
  strength: 0,
  percentage: 0,
  id: uuid(),
  kind: 'start',
});
