import React from 'react';
import { LineChart } from '@mui/x-charts/LineChart';
import type { ChartsAxisContentProps } from '@mui/x-charts/ChartsTooltip';
import dayjs from 'dayjs';

import colors from 'src/constants/colors';
import text from 'src/constants/text';
import { GraphPoint } from 'src/utils/getGraphData';
import {
  chartSX,
  ChartWrap,
  SoberCaption,
  TooltipPaper,
  TooltipTime,
  TooltipDrink,
  TooltipRow,
  TooltipMark,
} from './styles';

type Props = {
  history: GraphPoint[];
  projection: GraphPoint[];
  soberTs: number | null;
};

// строка общего датасета: значения серий + подпись выпитого (для попапа)
type DatasetRow = { ts: number; accumulated: number | null; forecast: number | null; label?: string | null };

// попап ховера: время, что выпито в этот момент, и значение в промиллях
const HoverTooltip = ({ axisValue, series, dataIndex, rows }: ChartsAxisContentProps & { rows?: DatasetRow[] }) => {
  if (dataIndex == null) {
    return null;
  }

  const label = rows?.[dataIndex]?.label;

  const all = series
    .map((item) => ({ value: item.data[dataIndex] as number | null, color: item.getColor(dataIndex) }))
    .filter((row) => row.value != null);

  // точка «сейчас» несет одинаковые значения обеих серий - достаточно одной строки
  const unique = all.filter((row, index) => all.findIndex((item) => item.value === row.value) === index);

  return (
    <TooltipPaper>
      <TooltipTime>{dayjs(axisValue as number).format('HH:mm')}</TooltipTime>
      {label && <TooltipDrink>{label}</TooltipDrink>}
      {unique.map((row) => (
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
  const dataset: DatasetRow[] = [
    ...(junction ? history.slice(0, -1) : history).map((point) => ({
      ts: point.ts,
      accumulated: point.concentration,
      forecast: null as number | null,
      label: point.label ?? null,
    })),
    ...(junction
      ? [{ ts: junction.ts, accumulated: junction.concentration, forecast: junction.concentration, label: null }]
      : []),
    ...projection.slice(1).map((point) => ({
      ts: point.ts,
      accumulated: null as number | null,
      forecast: point.concentration,
      label: null as string | null,
    })),
  ].sort((a, b) => a.ts - b.ts);

  return (
    <ChartWrap>
      <LineChart
        dataset={dataset}
        height={320}
        // верх - под легенду (факт/прогноз), лево - под подпись оси «Промили»: не наезжают на контент
        margin={{ top: 48, right: 24, bottom: 24, left: 64 }}
        grid={{ horizontal: true }}
        xAxis={[
          {
            dataKey: 'ts',
            scaleType: 'time',
            min: firstTs,
            // шкала кончается на последней видимой точке прогноза; точный момент нуля - подписью под графиком
            max: projection[projection.length - 1]?.ts ?? now,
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
        slotProps={{ axisContent: { rows: dataset } as Partial<ChartsAxisContentProps> }}
        sx={chartSX}
      />

      {soberTs && projection.length > 0 && (
        <SoberCaption>
          {text.GRAPH_SOBER_AT} {dayjs(soberTs).format('HH:mm')}
        </SoberCaption>
      )}
    </ChartWrap>
  );
};
