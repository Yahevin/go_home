import styled, { keyframes } from 'styled-components';

import colors from 'src/constants/colors';
import { ButtonShared } from 'src/shared/Button';

export const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;

  max-height: 50dvh;
  margin: 8px 0;
  overflow-y: auto;

  // на телефоне чату отдаем больше высоты - десктопу хватает и половины
  @media (max-width: 600px) {
    max-height: 60dvh;
  }
`;

export const Greeting = styled.div`
  color: ${colors.white};
  font-size: 13px;
  line-height: 18px;
  opacity: 0.8;
`;

export const Typing = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  color: ${colors.white};
  font-size: 13px;
  opacity: 0.7;
`;

export const Dots = styled.span`
  display: inline-flex;
  gap: 3px;
`;

const blink = keyframes`
  0%, 60%, 100% { opacity: 0.2; }
  30% { opacity: 1; }
`;

export const Dot = styled.span<{ delay: number }>`
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: ${colors.yellow};
  animation: ${blink} 1.2s infinite;
  animation-delay: ${(props) => props.delay}s;
`;

export const CancelButton = styled(ButtonShared)`
  margin-left: auto;
  font-size: 13px;
`;
