import { useStore } from 'src/hooks/useStore';
import { stage } from 'src/constants/stages';
import { computeConcentration } from 'src/utils/computeConcentration';
import { isSessionExpired } from 'src/utils/sessionExpiry';

// повторная проверка сессии в уже запущенном приложении: initSession выполняется
// только при загрузке страницы, а повторный вход (PWA из памяти телефона, вкладка
// из фона) перезагрузки не делает
export const recheckSession = () => {
  const { drinks, level, weight, setDrinks, setMessages, setCurrentStage } = useStore.getState();

  // протокол пуст - проверять нечего
  if (drinks.length === 0) return;

  const { concentration } = computeConcentration({ drinks, level, weight });

  // сессия жива - ничего не трогаем
  if (concentration > 0) return;

  // протрезвели давно (больше окна сессии) - история не нужна, начинаем заново
  if (isSessionExpired({ drinks, level, weight })) {
    setDrinks([]);
    setMessages([]); // диалог ассистента не переживаем
  }

  // трезв (недавно или давно) - встречаем приветствием; клик по «Приступим!»
  // проставит якорь новой волны, старая история остается в протоколе
  setCurrentStage(stage.INITIAL);
};
