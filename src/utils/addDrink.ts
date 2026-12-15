import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';
import { isSessionExpired, isNewWaveNeeded } from 'src/utils/sessionExpiry';
import { makeStartRecord } from 'src/utils/sessionRecord';
import { v4 as uuid } from 'uuid';

export const addDrink = () => {
  const { strength, volume, time, drinks, level, weight, setDrinks, setMessages } = useStore.getState();

  const timestamp = new Date().getTime() - time;

  // страховка от протухшей сессии (приложение простояло открытым, без ухода в
  // фон): начинаем новый протокол с якорем по времени вносимого напитка - как
  // при вводе через ассистента. Экран не меняем - пользователь в середине ввода
  let base = drinks;

  if (isSessionExpired({ drinks, level, weight })) {
    setMessages([]); // диалог ассистента не переживает смену сессии

    base = [makeStartRecord(timestamp)];
  } else if (isNewWaveNeeded({ drinks, level, weight, fromTs: timestamp })) {
    // трезвость была дольше часа - новая волна застолья: свежий якорь временем
    // нового напитка, прежняя история остается в протоколе
    base = [...drinks, makeStartRecord(timestamp)];
  }

  setDrinks([...base, { volume, strength, percentage: 100, id: uuid(), timestamp }]);

  updateConcentration();
};
