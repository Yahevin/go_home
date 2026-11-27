import styled from 'styled-components';
import { SxProps } from '@mui/system/styleFunctionSx/styleFunctionSx';
import colors from 'src/constants/colors';

export const ChartWrap = styled.div`
  width: 100%;
  // отступ графика от заголовка страницы
  margin-top: 48px;

  display: flex;
  flex-direction: column;
  align-items: center;
`;

// момент полного вытрезвления - подписью под графиком, прижатой к правому краю полотна
export const SoberCaption = styled.div`
  margin-top: 8px;
  padding-right: 20px;
  align-self: flex-end;

  color: ${colors.white};
  opacity: 0.7;
  font-size: 13px;
`;

// что выпито в момент точки (строка в попапе ховера)
export const TooltipDrink = styled.div`
  margin-top: 2px;

  color: ${colors.yellow};
`;

// попап ховера: время и значение, без названий серий
export const TooltipPaper = styled.div`
  padding: 8px 10px;

  background: ${colors.purple};
  border: 1px solid ${colors.grey};
  border-radius: 4px;
  box-shadow: 0 0 4px ${colors.yellow};

  color: ${colors.white};
  font-family: 'Kode Mono', monospace;
  font-size: 14px;
  line-height: 18px;
`;

export const TooltipTime = styled.div`
  opacity: 0.6;
`;

export const TooltipRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 2px;
`;

export const TooltipMark = styled.span<{ $color: string }>`
  width: 12px;
  height: 3px;
  background: ${(props) => props.$color};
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
