import dayjs from 'dayjs';
import { v4 as uuid } from 'uuid';

import { ParsedDrink, SessionStartInfo } from 'src/types';
import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';
import { updateDrink } from 'src/utils/updateDrink';
import { getLatestAnchor, makeStartRecord } from 'src/utils/sessionRecord';
import { isNewWaveNeeded } from 'src/utils/sessionExpiry';
import { resolvePickedTimestamp } from 'src/utils/resolvePickedTime';

// относительное время из ответа бекенда: минуты назад или «HH:MM» (будущее = вчера, как у пикера).
// Оба поля пустые = время не распознано: фронт спросил пикером, timestamp приходит параметром
export const resolveRelativeTimestamp = (
  item: Pick<ParsedDrink, 'minutes_ago' | 'clock_time'>,
  pickedTimestamp?: number
): number => {
  if (item.minutes_ago != null) {
    return Date.now() - item.minutes_ago * 60_000;
  }
  if (item.clock_time) {
    const [hours, minutes] = item.clock_time.split(':').map(Number);

    return resolvePickedTimestamp(dayjs().hour(hours).minute(minutes).second(0).millisecond(0).valueOf());
  }

  return pickedTimestamp ?? Date.now();
};

// жизненный цикл якоря «начало»:
// - явное «начал час назад» из фразы задает время якоря, но не позже первого
//   вносимого напитка (запись-свидетель важнее слов); трезвость до заявленного
//   начала дольше часа - новая волна со своим якорем, иначе правится якорь
//   текущей волны (история прежних волн не переписывается);
// - без заявления: якоря нет или трезвость до нового напитка длилась больше
//   часа - новая волна, свежий якорь временем первого напитка
const applyAnchor = (firstNewTs: number, sessionStart?: SessionStartInfo) => {
  const { drinks, level, weight, setDrinks } = useStore.getState();

  const statedTs = sessionStart ? Math.min(resolveRelativeTimestamp(sessionStart), firstNewTs) : null;

  if (statedTs != null) {
    if (isNewWaveNeeded({ drinks, level, weight, fromTs: statedTs })) {
      setDrinks([...drinks, makeStartRecord(statedTs)]);
    } else {
      const anchor = getLatestAnchor(drinks);

      if (anchor) {
        updateDrink({ ...anchor, timestamp: statedTs });
      }
    }

    return;
  }

  if (isNewWaveNeeded({ drinks, level, weight, fromTs: firstNewTs })) {
    setDrinks([...drinks, makeStartRecord(firstNewTs)]);
  }
};

// совпадение контейнера по объему и крепости - страховка, когда LLM потерял маркер uid
const sameContainer = (existing: { volume: number; strength: number }, item: ParsedDrink): boolean =>
  Math.abs(existing.volume - item.volume) < 0.05 && Math.abs(existing.strength - item.strength) < 0.5;

// превращает распознанные напитки сообщения в записи протокола; повторный вызов ничего не делает
export const applyAssistantDrinks = (messageId: string, pickedTimestamp?: number) => {
  const { messages } = useStore.getState();
  const message = messages.find((item) => item.id === messageId);

  if (!message?.drinks?.length || message.applied) {
    return;
  }

  // якорь нужен до записей: время первого вносимого напитка задает точку отсчета сессии
  const firstNewTs = Math.min(...message.drinks.map((item) => resolveRelativeTimestamp(item, pickedTimestamp)));
  applyAnchor(firstNewTs, message.session_start);

  // продолжение контейнера («допил тот стакан») - ОБНОВЛЕНИЕ состояния: абсолютная доля
  // и время последнего события заменяют прежние; новый стакан - добавляется записью.
  // Если маркер uid утерян (LLM флакнул) - страховка: единственный недопитый контейнер
  // с совпадающими объемом/крепостью и растущей долей считается тем же стаканом
  const nextDrinks = [...useStore.getState().drinks];

  message.drinks.forEach((item) => {
    const idx = nextDrinks.findIndex((drink) => drink.uid === item.drink_uid);

    if (idx >= 0) {
      nextDrinks[idx] = {
        ...nextDrinks[idx],
        percentage: Math.min(100, Math.max(0, item.percentage)),
        timestamp: resolveRelativeTimestamp(item, pickedTimestamp),
      };
    } else {
      const unfinished = nextDrinks.filter((drink) => drink.uid && drink.percentage < 100);
      const fallback =
        unfinished.length === 1 && sameContainer(unfinished[0], item) && item.percentage > unfinished[0].percentage
          ? unfinished[0]
          : null;

      if (fallback) {
        const fallbackIdx = nextDrinks.indexOf(fallback);

        nextDrinks[fallbackIdx] = {
          ...fallback,
          percentage: Math.min(100, Math.max(0, item.percentage)),
          timestamp: resolveRelativeTimestamp(item, pickedTimestamp),
        };
      } else {
        nextDrinks.push({
          volume: item.volume,
          strength: item.strength,
          percentage: item.percentage,
          id: uuid(),
          uid: item.drink_uid,
          timestamp: resolveRelativeTimestamp(item, pickedTimestamp),
        });
      }
    }
  });

  const { setDrinks, markMessageApplied } = useStore.getState();

  setDrinks(nextDrinks);
  updateConcentration();
  markMessageApplied(messageId);
};
