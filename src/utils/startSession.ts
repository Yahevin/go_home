import { useStore } from 'src/hooks/useStore';
import { makeStartRecord } from 'src/utils/sessionRecord';
import { isNewWaveNeeded } from 'src/utils/sessionExpiry';

// фиксирует точку отсчета сессии («Приступим!»): свежий якорь, если сессии
// еще не было или трезвость затянулась больше часа; живую сессию не трогает
export const startSession = () => {
  const { drinks, level, weight, setDrinks } = useStore.getState();
  const timestamp = new Date().getTime();

  if (!isNewWaveNeeded({ drinks, level, weight, fromTs: timestamp })) return;

  setDrinks([...drinks, makeStartRecord(timestamp)]);
};
