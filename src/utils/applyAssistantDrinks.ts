import dayjs from 'dayjs';
import { v4 as uuid } from 'uuid';

import { Drink, ParsedDrink } from 'src/types';
import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';
import { startSession } from 'src/utils/startSession';
import { resolvePickedTimestamp } from 'src/utils/resolvePickedTime';

// бекенд отдает относительное время или «HH:MM»; будущее время = вчера, как у пикера.
// Оба поля пустые = время не распознано: фронт спросил пикером, timestamp приходит параметром
export const resolveDrinkTimestamp = (item: ParsedDrink, pickedTimestamp?: number): number => {
  if (item.minutes_ago != null) {
    return Date.now() - item.minutes_ago * 60_000;
  }
  if (item.clock_time) {
    const [hours, minutes] = item.clock_time.split(':').map(Number);

    return resolvePickedTimestamp(dayjs().hour(hours).minute(minutes).second(0).millisecond(0).valueOf());
  }

  return pickedTimestamp ?? Date.now();
};

// превращает распознанные напитки сообщения в записи протокола; повторный вызов ничего не делает
export const applyAssistantDrinks = (messageId: string, pickedTimestamp?: number) => {
  const { messages } = useStore.getState();
  const message = messages.find((item) => item.id === messageId);

  if (!message?.drinks?.length || message.applied) {
    return;
  }

  // якорь сессии нужен до записей: выпитое «до открытия приложения» - штатный случай
  startSession();

  const mapped: Drink[] = message.drinks.map((item) => ({
    volume: item.volume,
    strength: item.strength,
    percentage: item.percentage,
    id: uuid(),
    timestamp: resolveDrinkTimestamp(item, pickedTimestamp),
  }));

  // перечитываем стор: startSession мог добавить «начало»
  const { setDrinks, markMessageApplied } = useStore.getState();

  setDrinks([...useStore.getState().drinks, ...mapped]);
  updateConcentration();
  markMessageApplied(messageId);
};
