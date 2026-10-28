import React from 'react';
import { LineChart } from '@mui/x-charts/LineChart';
import dayjs from 'dayjs';

import colors from 'src/constants/colors';
import text from 'src/constants/text';
import { GraphPoint } from 'src/utils/getGraphData';
import { chartSX, ChartWrap } from './styles';

type Props = {
  history: GraphPoint[];
  projection: GraphPoint[];
  soberTs: number | null;
};

export const ConcentrationChart = ({ history, projection, soberTs }: Props) => {
  const now = history[history.length - 1]?.ts ?? 0;
  const firstTs = history[0]?.ts ?? now;
  const junction = projection[0] ?? null; // точка «сейчас»: конец факта и начало прогноза

  // общий датасет: строка-стык на «сейчас» несет значения обеих серий,
  // чтобы сплошная линия заканчивалась там, где пунктир начинается
  const dataset = [
    ...(junction ? history.slice(0, -1) : history).map((point) => ({
      ts: point.ts,
      accumulated: point.concentration,
      forecast: null as number | null,
    })),
    ...(junction ? [{ ts: junction.ts, accumulated: junction.concentration, forecast: junction.concentration }] : []),
    ...projection
      .slice(1)
      .map((point) => ({ ts: point.ts, accumulated: null as number | null, forecast: point.concentration })),
  ].sort((a, b) => a.ts - b.ts);

  return (
    <ChartWrap>
      <LineChart
        dataset={dataset}
        height={320}
        margin={{ top: 16, right: 16, bottom: 24, left: 48 }}
        grid={{ horizontal: true }}
        xAxis={[
          {
            dataKey: 'ts',
            scaleType: 'time',
            min: firstTs,
            max: soberTs ?? now,
            valueFormatter: (value: number) => dayjs(value).format('HH:mm'),
          },
        ]}
        yAxis={[
          {
            label: 'Промили',
            valueFormatter: (value: number) => String(Math.round(value * 10) / 10),
          },
        ]}
        series={[
          {
            id: 'accumulated',
            dataKey: 'accumulated',
            label: text.CHART_FACT,
            color: colors.yellow,
          },
          {
            id: 'forecast',
            dataKey: 'forecast',
            label: text.CHART_FORECAST,
            color: colors.grey,
          },
        ]}
        sx={chartSX}
      />
    </ChartWrap>
  );
};
