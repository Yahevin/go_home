import { SESSION_WINDOW } from 'src/constants/common';

// живая сессия («начало») отдается целиком: считаем от «начала»,
// включая записи, забитые в прошлое; без «начала» - окно живой сессии (легаси)
export const getActualNotes = <T extends { timestamp: number; kind?: 'start' }>(arr: T[]) => {
  if (arr.some((item) => item.kind === 'start')) return arr;

  return arr.filter((item) => new Date().getTime() - item.timestamp < SESSION_WINDOW);
};
