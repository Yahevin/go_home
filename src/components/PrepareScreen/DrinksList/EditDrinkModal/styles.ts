import styled from 'styled-components';
import { SxProps } from '@mui/system/styleFunctionSx/styleFunctionSx';
import { ButtonShared, ButtonType } from 'src/shared/Button';
import { Slider } from 'src/components/PrepareScreen/ValueInput/styles';

export const Wrap = styled.div`
  display: flex;
  flex-direction: column;
`;

export const TimeWrap = styled.div`
  margin-top: 16px;
`;

// бокс модалки уже основного экрана: пресеты идут сеткой 2×2, а не в один ряд
export const RadioSX: SxProps = {
  flexWrap: 'wrap',
  justifyContent: 'center',
  rowGap: '8px',

  '& .MuiFormControlLabel-root': {
    flexBasis: '40%',
    justifyContent: 'center',
    marginRight: 0,
  },
};

export const PercentSlider = styled(Slider)`
  margin-top: 0;
`;

export const ButtonWrap = styled.div`
  margin-top: 24px;

  display: flex;
  justify-content: center;
`;

export const Button: ButtonType = styled(ButtonShared)`
  margin: 0 auto;

  & + & {
    margin-left: 12px;
  }
`;
