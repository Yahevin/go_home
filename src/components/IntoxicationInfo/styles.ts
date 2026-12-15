import styled from 'styled-components';
import text from 'src/constants/text';
import colors from 'src/constants/colors';
import { ButtonShared, ButtonType } from 'src/shared/Button';
import { Description } from 'src/shared/Description';

export const Wrap = Description(text.INFO_TITLE);

export const Button: ButtonType = styled(ButtonShared)`
  margin: 24px auto;
`;

// версия приложения внизу страницы: приглушенная, чтобы не спорила с контентом
export const Version = styled.div`
  margin: 16px auto 0;
  text-align: center;
  color: ${colors.frame};
  font-size: 12px;
`;
