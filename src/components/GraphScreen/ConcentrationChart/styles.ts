import styled from 'styled-components';
import { SxProps } from '@mui/system/styleFunctionSx/styleFunctionSx';
import colors from 'src/constants/colors';

export const ChartWrap = styled.div`
  width: 100%;

  display: flex;
  justify-content: center;
`;

// факт - сплошная желтая линия, прогноз - серая пунктирная;
// подписи осей и легенда - белым как во всем приложении, сетка приглушена
export const chartSX: SxProps = {
  '&&& .MuiLineElement-series-forecast': {
    strokeDasharray: '6 4',
  },

  '&&& .MuiChartsAxis-tickLabel': {
    color: colors.white,
    fill: colors.white,
    fontSize: 11,
  },
  '&&& .MuiChartsAxis-label': {
    color: colors.white,
    fill: colors.white,
  },
  '&&& .MuiChartsAxis-line': {
    stroke: `${colors.white}50`,
    color: colors.white,
    fill: colors.white,
  },
  '&&& .MuiChartsAxisHighlight-root': {
    stroke: `${colors.white}50`,
    color: colors.white,
    fill: colors.white,
  },
  '&&& .MuiChartsAxis-tick': {
    stroke: `${colors.white}50`,
    color: colors.white,
    fill: colors.white,
  },

  '&&& .MuiChartsGrid-line': {
    stroke: `${colors.white}50`,
    color: colors.white,
    fill: colors.white,
  },

  '&&& .MuiChartsLegend-root tspan': {
    color: colors.white,
    fill: colors.white,
  },
  '&&& .MuiChartsLegend-series text': {
    color: colors.white,
    fontSize: 12,
  },

  '& .MuiChartsTooltip-root': {
    backgroundColor: colors.purple,
    border: `1px solid ${colors.grey}`,
    color: colors.white,
  },
};
