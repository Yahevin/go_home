import { HOUR } from 'src/constants/common';
import { levelTable } from 'src/constants/levels';
import { useStore } from 'src/hooks/useStore';
import { getActualNotes } from 'src/utils/getActualNotes';
import { getConcentration } from 'src/utils/getConcentration';
import { isSessionStart } from 'src/utils/sessionRecord';

export type GraphPoint = { ts: number; concentration: number };

// данные для графика: накопленные промили (ломаная) и прогноз выведения до нуля
export const getGraphData = () => {
  const now = new Date().getTime();
  const { level, drinks } = useStore.getState();

  const start = drinks.find(isSessionStart) ?? null;
  const events = getActualNotes(drinks)
    .filter((item) => !isSessionStart(item))
    .map((item) => item.timestamp)
    .sort((a, b) => a - b);

  if (events.length === 0) {
    return { history: [] as GraphPoint[], projection: [] as GraphPoint[], soberTs: null as number | null };
  }

  // вершины ломаной - моменты выпивания (значение сразу после записи);
  // между ними модель линейная: скачок на выпитое, спад на нейтрализацию
  const uniqueTs = [...new Set(events)];
  const history: GraphPoint[] = [
    // базовая точка: «начало» сессии (без него - чуть до первой записи)
    { ts: start ? start.timestamp : uniqueTs[0] - 1, concentration: 0 },
    ...uniqueTs.map((ts) => ({ ts, concentration: getConcentration(ts).concentration })),
    { ts: now, concentration: getConcentration(now).concentration },
  ];

  const { alcoholVolume, concentration: current } = getConcentration(now);

  if (alcoholVolume <= 0) {
    return { history, projection: [] as GraphPoint[], soberTs: null as number | null };
  }

  // линейное выведение: levelTable промилле в час; точки каждый час + точный ноль трезвости
  const perHour = levelTable[level];
  const soberTs = now + (current / perHour) * HOUR;
  const projection: GraphPoint[] = [{ ts: now, concentration: current }];

  for (let ts = now + HOUR; ts < soberTs; ts += HOUR) {
    projection.push({ ts, concentration: current - ((ts - now) / HOUR) * perHour });
  }
  projection.push({ ts: soberTs, concentration: 0 });

  return { history, projection, soberTs };
};
