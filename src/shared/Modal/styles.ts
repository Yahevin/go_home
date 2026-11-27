import styled from 'styled-components';
import colors from 'src/constants/colors';

export const Overlay = styled.div`
  background-color: ${colors.purple}cc;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  min-height: 100dvh;

  // без z-index элементы страницы с z-index (например инпуты радио MUI) рисуются поверх модалки
  z-index: 100;
`;

export const Wrap = styled.div`
  width: calc(100% - 120px);
  // на широких экранах модалка без ограничения растягивалась на весь монитор
  max-width: 480px;

  background-color: ${colors.purple};
  border: 1px solid ${colors.grey};
  box-shadow: 0 0 4px ${colors.yellow};
  border-radius: 4px;
  padding: 24px;

  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
`;
