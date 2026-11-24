import styled from 'styled-components';

export const PanelsWrap = styled.div`
  display: flex;
  flex-direction: column;

  & > * + * {
    margin-top: 44px;
  }
`;
