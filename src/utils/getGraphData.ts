import { HOUR } from 'src/constants/common';
import { levelTable } from 'src/constants/levels';
import { useStore } from 'src/hooks/useStore';
import { getActualNotes } from 'src/utils/getActualNotes';
import { getConcentration } from 'src/utils/getConcentration';
import { isSessionStart } from 'src/utils/sessionRecord';

export type GraphPoint = { ts: number; concentration: number; label?: string };

// данные для графика: накопленные промили (ломаная) и прогноз выведения до нуля
export const getGraphData = () => {
  const now = new Date().getTime();
  const { level, drinks } = useStore.getState();

  const start = drinks.filter(isSessionStart).map((item) => item.timestamp);
  const startTs = start.length > 0 ? Math.min(...start) : null;

  // вершины ломаной - моменты выпивания; подпись: что именно выпито в этот момент
  const labelByTs = new Map<number, string>();
  getActualNotes(drinks)
    .filter((item) => !isSessionStart(item))
    .forEach((item) => {
      const part = `${item.volume}L·${item.strength}%`;
      labelByTs.set(item.timestamp, labelByTs.has(item.timestamp) ? `${labelByTs.get(item.timestamp)} ${part}` : part);
    });

  if (labelByTs.size === 0) {
    return { history: [] as GraphPoint[], projection: [] as GraphPoint[], soberTs: null as number | null };
  }

  // между вершинами модель линейная: скачок на выпитое, спад на нейтрализацию
  const eventTs = [...labelByTs.keys()].sort((a, b) => a - b);
  const history: GraphPoint[] = [
    // базовая точка: первое «начало» протокола (без него - чуть до первой записи)
    { ts: startTs ?? eventTs[0] - 1, concentration: 0 },
    ...eventTs.map((ts) => ({
      ts,
      concentration: getConcentration(ts).concentration,
      label: labelByTs.get(ts),
    })),
    { ts: now, concentration: getConcentration(now).concentration },
  ];

  const { alcoholVolume, concentration: current } = getConcentration(now);

  if (alcoholVolume <= 0) {
    return { history, projection: [] as GraphPoint[], soberTs: null as number | null };
  }

  // линейное выведение: levelTable промилле в час; максимум 3 часовые точки -
  // точный ноль трезвости не растягивает шкалу, рисуется маркером на краю (см. ConcentrationChart)
  const perHour = levelTable[level];
  const soberTs = now + (current / perHour) * HOUR;
  const projection: GraphPoint[] = [{ ts: now, concentration: current }];

  for (let ts = now + HOUR; ts < soberTs && projection.length < 4; ts += HOUR) {
    projection.push({ ts, concentration: current - ((ts - now) / HOUR) * perHour });
  }

  return { history, projection, soberTs };
};
