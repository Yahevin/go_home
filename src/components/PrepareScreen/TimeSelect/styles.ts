import styled from 'styled-components';
import { SxProps } from '@mui/system/styleFunctionSx/styleFunctionSx';
import colors from 'src/constants/colors';
import { Subtitle } from 'src/shared/Subtitle';

export const SX: SxProps = {
  '& .MuiFormControlLabel-root:last-child': {
    marginRight: 0,
  },
};

export const Wrap = styled.div`
  margin-top: 16px;
`;

export const StyledSubtitle = styled(Subtitle)`
  margin: 24px 0 12px 0;
`;

export const PickerWrap = styled.div`
  margin-top: 16px;

  display: flex;
  flex-direction: column;
  align-items: center;
`;

// общее оформление поля пикера на фиолетовом фоне (используется и в модалке редактирования)
export const pickerTextFieldSx: SxProps = {
  width: 160,

  '& .MuiInputBase-input': {
    color: colors.white,
    fontFamily: 'Kode Mono, monospace',
  },
  '& .MuiOutlinedInput-notchedOutline': {
    borderColor: `${colors.white}66`,
  },
  '& .MuiOutlinedInput-root:hover .MuiOutlinedInput-notchedOutline': {
    borderColor: colors.white,
  },
  '& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline': {
    borderColor: colors.yellow,
  },
  '& .MuiSvgIcon-root': {
    color: colors.yellow,
  },
};
