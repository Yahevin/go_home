import styled from 'styled-components';

import colors from 'src/constants/colors';

export const Panel = styled.div`
  width: 100%;
  position: relative;
  border: 2px solid ${colors.white};
  border-radius: 5px;
  padding: 8px 12px 14px;
`;

// ярлык-фишка на верхней границе, как у Description
export const Label = styled.span`
  position: absolute;
  top: -14px;
  left: 10px;
  padding: 4px;
  background: ${colors.purple};
  line-height: 15px;
  font-size: 15px;
`;

export const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  min-height: 24px;
  cursor: pointer;
`;

export const Chevron = styled.div<{ $expanded: boolean }>`
  display: flex;
  color: ${colors.yellow};
  transform: rotate(${({ $expanded }) => ($expanded ? 90 : 0)}deg);
  transition: transform 0.3s;
`;

export const Content = styled.div``;
