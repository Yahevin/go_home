import styled from 'styled-components';
import { IconButton } from '@mui/material';

import colors from 'src/constants/colors';

export const InputRow = styled.div`
  display: flex;
  // кнопка отправки прижата к низу поля, как в мессенджерах
  align-items: flex-end;
  gap: 8px;
`;

export const FieldWrap = styled.div`
  position: relative;
  flex: 1;
`;

// иконка отправки: текстовая кнопка на узких экранах съедала половину поля ввода,
// дефолтный IconButton (40px) - тоже великоват; size="small" сжимает до 30px
export const SendButton = styled(IconButton)`
  color: ${colors.yellow};

  &:disabled {
    color: ${colors.grey};
  }
`;

// счетчик символов бейджем в углу поля: в потоке он сдвигал кнопку отправки
export const Counter = styled.div<{ $error?: boolean }>`
  position: absolute;
  top: 4px;
  right: 10px;
  padding: 0 4px;
  border-radius: 3px;
  background: ${colors.purple};
  pointer-events: none;

  font-size: 11px;
  color: ${(props) => (props.$error ? colors.yellow : `${colors.white}99`)};
`;
