import { Drink } from 'src/types';
import { useStore } from 'src/hooks/useStore';
import { updateConcentration } from 'src/utils/updateConcentration';

// заменяет запись на месте, сохраняя порядок массива
export const updateDrink = (item: Drink) => {
  const { drinks, setDrinks } = useStore.getState();

  setDrinks(drinks.map((drink) => (drink.id === item.id ? item : drink)));

  updateConcentration();
};
