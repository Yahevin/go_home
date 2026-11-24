import styled from 'styled-components';

import colors from 'src/constants/colors';
import { StrengthSource } from 'src/types';

const badgeColor: Record<StrengthSource, string> = {
  specified: colors.green,
  searched: colors.white,
  fallback: colors.grey,
};

export const Card = styled.div`
  & + & {
    margin-top: 8px;
  }
`;

export const Row = styled.div`
  color: ${colors.yellow};
  font-size: 15px;
  line-height: 15px;
  text-align: left;
`;

export const Sub = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;

  color: ${colors.white};
  font-size: 13px;
  line-height: 18px;
  text-align: left;
`;

export const Badge = styled.span<{ $source: StrengthSource }>`
  border: 1px solid ${(props) => badgeColor[props.$source]};
  border-radius: 3px;
  padding: 0 4px;

  color: ${(props) => badgeColor[props.$source]};
  font-size: 11px;
  white-space: nowrap;
`;
