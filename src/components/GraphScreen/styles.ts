import styled from 'styled-components';
import text from 'src/constants/text';
import colors from 'src/constants/colors';
import { Description } from 'src/shared/Description';
import { ButtonShared, ButtonType } from 'src/shared/Button';

export const Wrap = styled(Description(text.GRAPH))`
  margin-top: 20px;
`;

export const Empty = styled.div`
  margin-top: 40px;

  color: ${colors.white};
  text-align: center;
`;

export const Button: ButtonType = styled(ButtonShared)`
  margin: 24px auto 0 auto;
`;
