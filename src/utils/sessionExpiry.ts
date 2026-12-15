import { Drink } from 'src/types';
import { HOUR, SESSION_WINDOW, SOBER_GAP } from 'src/constants/common';
import { LevelKeys, levelTable } from 'src/constants/levels';
import { computeConcentration } from 'src/utils/computeConcentration';
import { getLatestAnchor } from 'src/utils/sessionRecord';

type Props = {
  drinks: Drink[];
  level: LevelKeys;
  weight: number;
};

// момент полного вытрезвления: после последней записи алкоголь убывает линейно,
// поэтому остаток на ней делим на скорость выведения. Линейность делает точку
// инвариантной к тому, по какой записи ее считать
export const getSoberingMoment = ({ drinks, level, weight }: Props): number | null => {
  if (drinks.length === 0) return null;

  const lastTs = Math.max(...drinks.map((item) => item.timestamp));
  const { alcoholVolume } = computeConcentration({ drinks, level, weight, untilTs: lastTs });
  const soberingSpeed = levelTable[level] * weight; // граммы чистого спирта в час

  return lastTs + (alcoholVolume / soberingSpeed) * HOUR;
};

// сессия просрочена: протрезвели раньше, чем окно живой сессии
export const isSessionExpired = ({ drinks, level, weight }: Props): boolean => {
  if (drinks.length === 0) return false;

  const soberAt = getSoberingMoment({ drinks, level, weight });

  return soberAt != null && new Date().getTime() - soberAt >= SESSION_WINDOW;
};

// нужна ли свежая точка «начало» для напитка в fromTs: сессии еще не было
// (якоря нет) или трезвость перед напитком длилась дольше SOBER_GAP -
// новое застолье считается новой волной со своей точкой отсчета
export const isNewWaveNeeded = ({ drinks, level, weight, fromTs }: Props & { fromTs: number }): boolean => {
  const anchor = getLatestAnchor(drinks);

  if (!anchor) return true;

  // напитков не было - отталкиваемся от якоря: пустая сессия не держит марку
  const soberAt = getSoberingMoment({ drinks, level, weight });
  const reference = soberAt ?? anchor.timestamp;

  return fromTs - reference > SOBER_GAP;
};
