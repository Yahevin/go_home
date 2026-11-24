import store from 'store2';
import { Drink } from 'src/types';
import { stage, Stage } from 'src/constants/stages';
import { drinks as drinksKey, assistant_history, selected_level, selected_weight } from 'src/constants/storeKeys';
import { levelTableKeys } from 'src/constants/levels';
import { migrateDrinks } from 'src/utils/migrateDrinks';
import { computeConcentration } from 'src/utils/computeConcentration';
import { isSessionStart, makeStartRecord } from 'src/utils/sessionRecord';

type Session = {
  drinks: Drink[];
  stage: Stage;
  concentration: number;
};

// решает судьбу сессии при запуске: чистый лист с приветствием или продолжение
export const initSession = (): Session => {
  const drinks = migrateDrinks();

  // записей нет - показываем приветствие
  if (drinks.length === 0) {
    return { drinks, stage: stage.INITIAL, concentration: 0 };
  }

  // стор еще не создан - уровень и вес читаем напрямую из хранилища
  const level = store.get(selected_level) ?? levelTableKeys.b;
  const weight = store.get(selected_weight) ?? 80;
  const { concentration } = computeConcentration({ drinks, level, weight });

  // уровень по формуле дошел до нуля - данные просрочены, начинаем заново
  if (concentration <= 0) {
    store.set(drinksKey, []);
    store.set(assistant_history, []); // сессия закончилась - диалог ассистента не переживаем

    return { drinks: [], stage: stage.INITIAL, concentration: 0 };
  }

  // легаси-записи без «начала»: синтезируем отметку по времени первой записи;
  // якорь совпадает с первым напитком, поэтому цифры не меняются
  if (!drinks.some(isSessionStart)) {
    const firstTs = Math.min(...drinks.map((item) => item.timestamp));
    const withStart = [makeStartRecord(firstTs), ...drinks];

    store.set(drinksKey, withStart);

    return { drinks: withStart, stage: stage.PREPARE_TO_INPUT, concentration };
  }

  // живая сессия - сразу к вводу
  return { drinks, stage: stage.PREPARE_TO_INPUT, concentration };
};
