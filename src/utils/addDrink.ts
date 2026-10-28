import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';
import { v4 as uuid } from 'uuid';

export const addDrink = () => {
  const { strength, volume, time, drinks, setDrinks } = useStore.getState();

  setDrinks([...drinks, { volume, strength, percentage: 100, id: uuid(), timestamp: new Date().getTime() - time }]);

  updateConcentration();
};
