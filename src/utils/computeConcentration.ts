import { Drink } from 'src/types';
import { LevelKeys } from 'src/constants/levels';
import { getAlcoholVolume } from 'src/utils/getAlcoholVolume';
import { getResurrection } from 'src/utils/getResurrection';
import { getActualNotes } from 'src/utils/getActualNotes';
import { safeDivide } from 'src/utils/safeDivide';
import { isSessionStart } from 'src/utils/sessionRecord';

type Props = {
  drinks: Drink[];
  level: LevelKeys;
  weight: number;
  untilTs?: number; // момент, на который считаем концентрацию (по умолчанию сейчас)
};

// чистое ядро расчета: работает без стора (нужно initSession'у до его создания)
export const computeConcentration = ({ drinks, level, weight, untilTs = new Date().getTime() }: Props) => {
  // каждая запись вносит объем с учетом доли осиленного; «начало» в расчет не попадает
  const notes: Drink[] = getActualNotes(drinks)
    .filter((item) => !isSessionStart(item) && item.timestamp <= untilTs)
    .map((item) => ({ ...item, volume: safeDivide(item.volume * item.percentage, 100) }))
    .sort((a, b) => a.timestamp - b.timestamp);

  if (notes.length === 0) {
    return { alcoholVolume: 0, concentration: 0 };
  }

  // точки «начало» делят протокол на волны застолий; волна напитка - ближайший
  // якорь не позже него. Напитки до первого якоря идут без него (легаси-данные)
  const anchors = drinks
    .filter(isSessionStart)
    .map((item) => item.timestamp)
    .sort((a, b) => a - b);
  const anchorOf = (ts: number): number | null => {
    let result: number | null = null;

    for (const anchor of anchors) {
      if (anchor <= ts) result = anchor;
    }

    return result;
  };

  let acc = 0;

  notes.forEach((item, index) => {
    const anchor = anchorOf(item.timestamp);
    const prevAnchor = index > 0 ? anchorOf(notes[index - 1].timestamp) : null;

    // первый напиток волны: дефицит [якорь → напиток] нулем не зажимается -
    // моделирует выпитое до внесения; напиток раньше якоря - дефицита нет
    if (anchor !== null && anchor !== prevAnchor && item.timestamp > anchor) {
      acc -= getResurrection({ delay: item.timestamp - anchor, level, weight });
    }

    const val = getAlcoholVolume({ volume: item.volume, strength: item.strength });
    const nextTimestamp = notes[index + 1]?.timestamp ?? untilTs;

    acc += val - getResurrection({ delay: nextTimestamp - item.timestamp, level, weight });

    // после каждого напитка уровень не уходит ниже нуля
    if (acc < 0) acc = 0;
  });

  return {
    alcoholVolume: acc,
    concentration: acc / weight,
  };
};
