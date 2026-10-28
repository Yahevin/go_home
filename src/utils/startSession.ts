import { useStore } from 'src/hooks/useStore';
import { isSessionStart, makeStartRecord } from 'src/utils/sessionRecord';

// фиксирует точку отсчета сессии («Приступим!»); повторный вызов ничего не меняет
export const startSession = () => {
  const { drinks, setDrinks } = useStore.getState();

  if (drinks.some(isSessionStart)) return;

  setDrinks([...drinks, makeStartRecord(new Date().getTime())]);
};
