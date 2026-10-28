import React, { useState } from 'react';
import { FormControlLabel, RadioGroup } from '@mui/material';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs, { Dayjs } from 'dayjs';

import text from 'src/constants/text';
import { useStore } from 'src/hooks/useStore';
import { FormControl } from 'src/shared/FormControl';
import { valueTable } from 'src/constants/timeValues';
import { resolvePickedTimestamp } from 'src/utils/resolvePickedTime';
import { Wrap, SX, StyledSubtitle, PickerWrap, pickerTextFieldSx } from './styles';
import { RadioBtn } from './Radio';

export const TimeSelect = () => {
  const isVisibleTips = useStore((state) => state.isVisibleTips);
  const time = useStore((state) => state.time);
  const setTime = useStore((state) => state.setTime);

  // null = работает режим радио-кнопок; значение = точное время из пикера (перекрывает радио)
  const [exactTime, setExactTime] = useState<Dayjs | null>(null);

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTime(parseInt((event.target as HTMLInputElement).value));
    setExactTime(null);
  };

  const handlePickerChange = (value: Dayjs | null) => {
    if (!value || !value.isValid()) return;

    setExactTime(value);
    setTime(Date.now() - resolvePickedTimestamp(value.valueOf()));
  };

  return (
    <Wrap>
      {isVisibleTips && <StyledSubtitle>Как давно было выпито?</StyledSubtitle>}
      <FormControl>
        <RadioGroup name="time-select" value={exactTime ? '' : time} onChange={handleTimeChange} row sx={SX}>
          {valueTable.map(({ key, value }) => (
            <FormControlLabel key={key} value={value} control={<RadioBtn content={key} />} label="" />
          ))}
        </RadioGroup>
      </FormControl>

      <PickerWrap>
        {isVisibleTips && <StyledSubtitle>{text.TIME_EXACT_TITLE}</StyledSubtitle>}
        <TimePicker
          ampm={false}
          value={exactTime ?? dayjs(Date.now() - time)}
          onChange={handlePickerChange}
          slotProps={{ textField: { sx: pickerTextFieldSx, size: 'small' } }}
        />
      </PickerWrap>
    </Wrap>
  );
};
