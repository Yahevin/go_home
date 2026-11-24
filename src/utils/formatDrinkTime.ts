// время записи; для старых дат добавляем число
export const formatDrinkTime = (timestamp: number) => {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString();
  const isToday = new Date().toDateString() === date.toDateString();

  return isToday ? time : `${date.toLocaleDateString()} ${time}`;
};
