import styled from 'styled-components';

import { ButtonShared, ButtonType } from 'src/shared/Button';

export const Wrap = styled.div`
  display: flex;
  flex-direction: column;
`;

export const TimeWrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
`;

export const ButtonWrap = styled.div`
  margin-top: 24px;

  display: flex;
  justify-content: center;

  & > * + * {
    margin-left: 12px;
  }
`;

export const Button: ButtonType = styled(ButtonShared)``;
