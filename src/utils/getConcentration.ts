import { useStore } from 'src/hooks/useStore';
import { computeConcentration } from 'src/utils/computeConcentration';

// untilTs - момент, на который считаем концентрацию (по умолчанию сейчас);
// записи старше untilTs в расчет не попадают
export const getConcentration = (untilTs: number = new Date().getTime()) => {
  const { level, weight, drinks } = useStore.getState();

  return computeConcentration({ drinks, level, weight, untilTs });
};
