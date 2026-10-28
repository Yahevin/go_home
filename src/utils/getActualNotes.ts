import { HOUR } from 'src/constants/common';

// живая сессия («начало») отдается целиком: считаем от «начала»,
// включая записи, забитые в прошлое; без «начала» - окно последних 8 часов (легаси)
export const getActualNotes = <T extends { timestamp: number; kind?: 'start' }>(arr: T[]) => {
  if (arr.some((item) => item.kind === 'start')) return arr;

  return arr.filter((item) => new Date().getTime() - item.timestamp < 8 * HOUR);
};
