import styled from 'styled-components';
import { IconButton } from '@mui/material';

import colors from 'src/constants/colors';
import { ButtonShared } from 'src/shared/Button';

export const UserBubble = styled.div`
  align-self: flex-end;
  max-width: 90%;
  text-align: right;
  color: ${colors.yellow};
  font-size: 15px;
  line-height: 20px;
`;

export const Bubble = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  max-width: 100%;

  color: ${colors.white};
  font-size: 15px;
  line-height: 20px;
`;

// вопрос ассистента требует ответа - подсвечиваем
export const QuestionLine = styled.div`
  color: ${colors.yellow};
`;

export const NoteLine = styled.div`
  font-size: 13px;
  line-height: 18px;
  opacity: 0.6;
`;

export const CardsWrap = styled.div<{ $applied?: boolean }>`
  display: flex;
  flex-direction: column;
  width: 100%;
  margin-top: 4px;
  opacity: ${(props) => (props.$applied ? 0.6 : 1)};
`;

export const ApplyButton = styled(ButtonShared)`
  align-self: center;
  margin-top: 8px;
`;

export const AppliedMark = styled.span`
  align-self: center;
  margin-top: 8px;
  color: ${colors.green};
  font-size: 13px;
`;

// строка ошибки: текст слева, иконка повтора прижата к правому краю
export const ErrorLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
`;

// иконка повторного запроса в пузыре ошибки
export const RetryButton = styled(IconButton)`
  padding: 4px;

  color: ${colors.yellow};
`;
