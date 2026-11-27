import styled from 'styled-components';
import { IconButton } from '@mui/material';

import colors from 'src/constants/colors';

export const InputRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
`;

export const FieldWrap = styled.div`
  flex: 1;
`;

// иконка отправки: текстовая кнопка на узких экранах съедала половину поля ввода
export const SendButton = styled(IconButton)`
  margin-top: 4px;

  color: ${colors.yellow};

  &:disabled {
    color: ${colors.grey};
  }
`;

export const Counter = styled.div<{ $error?: boolean }>`
  margin-top: 2px;
  text-align: right;
  font-size: 11px;
  color: ${(props) => (props.$error ? colors.yellow : `${colors.white}99`)};
`;
