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

  // точка вычитания - «начало» сессии (без него - первый напиток, как раньше);
  // напиток раньше «начала» зажимает якорь на себя, чтобы не было фантомного дефицита
  const start = drinks.find(isSessionStart) ?? null;
  const anchor = start ? Math.min(start.timestamp, notes[0].timestamp) : notes[0].timestamp;

  // дефицит за [начало → первый напиток] нулем не зажимается:
  // моделирует выпитое до открытия приложения и поглощается первым напитком
  const preGap = notes[0].timestamp - anchor;
  let acc = preGap > 0 ? -getResurrection({ delay: preGap, level, weight }) : 0;

  notes.forEach((item, index) => {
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
