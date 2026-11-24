import styled from 'styled-components';

import colors from 'src/constants/colors';
import { ButtonShared } from 'src/shared/Button';

export const InputRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
`;

export const FieldWrap = styled.div`
  flex: 1;
`;

export const SendButton = styled(ButtonShared)`
  margin-top: 8px;
`;

export const Counter = styled.div<{ $error?: boolean }>`
  margin-top: 2px;
  text-align: right;
  font-size: 11px;
  color: ${(props) => (props.$error ? colors.yellow : `${colors.white}99`)};
`;
