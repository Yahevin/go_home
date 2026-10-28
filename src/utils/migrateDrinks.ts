import store from 'store2';
import { v4 as uuid } from 'uuid';
import { Drink, Note } from 'src/types';
import { current_drinks, drink_notes, drinks as drinksKey } from 'src/constants/storeKeys';

// переносит устаревшие записи (drink_notes + current_drinks) в единый список drinks
// наличие ключа drinks (даже пустого массива) означает, что миграция уже выполнена
export const migrateDrinks = (): Drink[] => {
  const existing: Drink[] | undefined = store.get(drinksKey);
  if (existing) return existing;

  const notes: Note[] = store.get(drink_notes) ?? [];
  const current: Drink[] = store.get(current_drinks) ?? [];

  const migrated: Drink[] = [
    ...notes.map((note) => ({ ...note, percentage: 100, id: uuid() })),
    ...current, // у текущих выпитых id и percentage сохраняются
  ].sort((a, b) => a.timestamp - b.timestamp);

  store.set(drinksKey, migrated);
  store.remove(drink_notes);
  store.remove(current_drinks);

  return migrated;
};
