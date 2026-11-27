import React from 'react';
import { LineChart } from '@mui/x-charts/LineChart';
import { useDrawingArea, useXScale, useYScale } from '@mui/x-charts/hooks';
import type { ChartsAxisContentProps } from '@mui/x-charts/ChartsTooltip';
import dayjs from 'dayjs';

import colors from 'src/constants/colors';
import text from 'src/constants/text';
import { GraphPoint } from 'src/utils/getGraphData';
import { chartSX, ChartWrap, LabelText, TooltipPaper, TooltipTime, TooltipRow, TooltipMark } from './styles';

type Props = {
  history: GraphPoint[];
  projection: GraphPoint[];
  soberTs: number | null;
};

// подписи к вершинам ломаной: объем и крепость выпитого в этот момент.
// Рендерится ребенком внутри SVG графика - шкалы из контекста отдают готовые пиксели
const PointLabels = ({ history }: { history: GraphPoint[] }) => {
  // идентификатор хука - это id ОСИ (не серии!): берем дефолтные оси графика
  const xScale = useXScale<'time'>();
  const yScale = useYScale();
  const { isPointInside } = useDrawingArea();
  const labeled = history.filter((point) => point.label);

  return (
    <g>
      {labeled.map((point) => {
        const x = xScale(point.ts) ?? 0;
        const y = yScale(point.concentration) ?? 0;

        // точки за пределами видимой области (прошлые сессии) не подписываем
        if (!isPointInside({ x, y })) return null;

        return (
          <LabelText key={point.ts} x={x} y={y - 10}>
            {point.label}
          </LabelText>
        );
      })}
    </g>
  );
};

// попап ховера без названий серий: только время и значение в промиллях
const HoverTooltip = ({ axisValue, series, dataIndex }: ChartsAxisContentProps) => {
  if (dataIndex == null) {
    return null;
  }

  const all = series
    .map((item) => ({ value: item.data[dataIndex] as number | null, color: item.getColor(dataIndex) }))
    .filter((row) => row.value != null);

  // точка «сейчас» несет одинаковые значения обеих серий - достаточно одной строки
  const rows = all.filter((row, index) => all.findIndex((item) => item.value === row.value) === index);

  return (
    <TooltipPaper>
      <TooltipTime>{dayjs(axisValue as number).format('HH:mm')}</TooltipTime>
      {rows.map((row) => (
        <TooltipRow key={row.color}>
          <TooltipMark $color={row.color} />
          {Math.round((row.value as number) * 100) / 100} ‰
        </TooltipRow>
      ))}
    </TooltipPaper>
  );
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
        slots={{ axisContent: HoverTooltip }}
        sx={chartSX}
      >
        <PointLabels history={history} />
      </LineChart>
    </ChartWrap>
  );
};
