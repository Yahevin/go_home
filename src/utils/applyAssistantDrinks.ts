import dayjs from 'dayjs';
import { v4 as uuid } from 'uuid';

import { ParsedDrink, SessionStartInfo } from 'src/types';
import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';
import { updateDrink } from 'src/utils/updateDrink';
import { startSession } from 'src/utils/startSession';
import { isSessionStart, makeStartRecord } from 'src/utils/sessionRecord';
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

// якорь «начало»: по умолчанию создается сейчас; «начал час назад» из фразы -
// сдвигаем существующий якорь или создаем в указанной точке
const applySessionStart = (sessionStart: SessionStartInfo) => {
  const timestamp = resolveRelativeTimestamp(sessionStart);
  const { drinks, setDrinks } = useStore.getState();
  const anchor = drinks.find(isSessionStart);

  if (anchor) {
    updateDrink({ ...anchor, timestamp });
  } else {
    setDrinks([...drinks, makeStartRecord(timestamp)]);
  }
};

// превращает распознанные напитки сообщения в записи протокола; повторный вызов ничего не делает
export const applyAssistantDrinks = (messageId: string, pickedTimestamp?: number) => {
  const { messages } = useStore.getState();
  const message = messages.find((item) => item.id === messageId);

  if (!message?.drinks?.length || message.applied) {
    return;
  }

  // якорь сессии нужен до записей: выпитое «до открытия приложения» - штатный случай
  if (message.session_start) {
    applySessionStart(message.session_start);
  } else {
    startSession();
  }

  // перечитываем стор: якорь мог добавиться/сдвинуться
  const { setDrinks, markMessageApplied } = useStore.getState();

  // продолжение контейнера («допил тот стакан») - ОБНОВЛЕНИЕ состояния: абсолютная доля
  // и время последнего события заменяют прежние; новый стакан - добавляется записью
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
      nextDrinks.push({
        volume: item.volume,
        strength: item.strength,
        percentage: item.percentage,
        id: uuid(),
        uid: item.drink_uid,
        timestamp: resolveRelativeTimestamp(item, pickedTimestamp),
      });
    }
  });

  setDrinks(nextDrinks);
  updateConcentration();
  markMessageApplied(messageId);
};
