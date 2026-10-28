import styled from 'styled-components';
import { IconButton } from '@mui/material';
import text from 'src/constants/text';
import colors from 'src/constants/colors';
import { Description } from 'src/shared/Description';

export const Wrap = styled(Description(text.HISTORY_PAGE))`
  margin-top: 44px;
`;

export const Item = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;

  color: ${colors.yellow};
  line-height: 15px;
  font-size: 15px;

  & + & {
    margin-top: 12px;
  }
`;

export const Value = styled.div`
  flex: 1;
  text-align: left;
`;

export const Empty = styled.div`
  color: ${colors.white};
  text-align: center;
`;

export const EditBtn = styled(IconButton)`
  color: ${colors.yellow};
`;
