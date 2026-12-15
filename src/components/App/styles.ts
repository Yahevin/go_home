import styled from 'styled-components';
import colors from 'src/constants/colors';

export const Wrap = styled.div`
  display: flex;
  flex-direction: column;
  position: relative;
  background: ${colors.purple};
  min-height: 100dvh;

  max-width: 768px;
  margin: 0 auto;
`;

export const Content = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 150px 40px 100px 40px;

  // на телефоне боковые и вертикальные отступы съедали треть экрана -
  // контент (и чат в первую очередь) должен занимать почти всю ширину
  @media (max-width: 600px) {
    padding: 120px 16px 40px;
  }
`;

export const Footer = styled.footer`
  flex: 0 0 50px;
  display: flex;
  flex-direction: row;
  justify-content: center;
  align-items: center;
`;
