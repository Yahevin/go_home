import store from 'store2';
import { Drink } from 'src/types';
import { stage, Stage } from 'src/constants/stages';
import { drinks as drinksKey, assistant_history, selected_level, selected_weight } from 'src/constants/storeKeys';
import { levelTableKeys } from 'src/constants/levels';
import { migrateDrinks } from 'src/utils/migrateDrinks';
import { computeConcentration } from 'src/utils/computeConcentration';
import { isSessionStart, makeStartRecord } from 'src/utils/sessionRecord';
import { isSessionExpired } from 'src/utils/sessionExpiry';

type Session = {
  drinks: Drink[];
  stage: Stage;
  concentration: number;
};

// решает судьбу сессии при запуске: чистый лист, приветствие с историей или продолжение
export const initSession = (): Session => {
  const drinks = migrateDrinks();

  // записей нет - показываем приветствие
  if (drinks.length === 0) {
    return { drinks, stage: stage.INITIAL, concentration: 0 };
  }

  // стор еще не создан - уровень и вес читаем напрямую из хранилища
  const level = store.get(selected_level) ?? levelTableKeys.b;
  const weight = store.get(selected_weight) ?? 80;

  // протрезвели давно (больше окна сессии) - данные просрочены, начинаем заново
  if (isSessionExpired({ drinks, level, weight })) {
    store.set(drinksKey, []);
    store.set(assistant_history, []); // сессия закончилась - диалог ассистента не переживаем

    return { drinks: [], stage: stage.INITIAL, concentration: 0 };
  }

  // легаси-записи без «начала»: синтезируем отметку по времени первой записи;
  // якорь совпадает с первым напитком, поэтому цифры не меняются
  let result = drinks;

  if (!drinks.some(isSessionStart)) {
    const firstTs = Math.min(...drinks.map((item) => item.timestamp));
    result = [makeStartRecord(firstTs), ...drinks];

    store.set(drinksKey, result);
  }

  const { concentration } = computeConcentration({ drinks: result, level, weight });

  // трезв, но история свежая (в окне сессии): приветствие без стирания -
  // клик по «Приступим!» проставит якорь новой волны (или продолжит текущую,
  // если трезвость короче часа)
  if (concentration <= 0) {
    return { drinks: result, stage: stage.INITIAL, concentration: 0 };
  }

  // живая сессия - сразу к вводу
  return { drinks: result, stage: stage.PREPARE_TO_INPUT, concentration };
};
