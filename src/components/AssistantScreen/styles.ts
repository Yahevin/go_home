import styled from 'styled-components';

export const PanelsWrap = styled.div`
  display: flex;
  flex-direction: column;
  // Content центрует детей (align-items: center) и те сжимаются по контенту - фиксируем ширину
  width: 100%;

  & > * + * {
    margin-top: 44px;
  }
`;
