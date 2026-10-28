import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';

export const removeDrink = (id: string) => {
  const { drinks, setDrinks } = useStore.getState();

  setDrinks(drinks.filter((item) => item.id !== id));

  updateConcentration();
};
