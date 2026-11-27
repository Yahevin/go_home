import React, { useState } from 'react';
import { FormControlLabel, RadioGroup } from '@mui/material';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs, { Dayjs } from 'dayjs';

import text from 'src/constants/text';
import { FormControl } from 'src/shared/FormControl';
import { Modal } from 'src/shared/Modal';
import { valueTable } from 'src/constants/timeValues';
import { resolvePickedTimestamp } from 'src/utils/resolvePickedTime';
import { RadioBtn } from 'src/components/PrepareScreen/TimeSelect/Radio';
import {
  PickerWrap,
  pickerTextFieldSx,
  StyledSubtitle as TimeSubtitle,
} from 'src/components/PrepareScreen/TimeSelect/styles';
import { RadioSX } from 'src/components/PrepareScreen/DrinksList/EditDrinkModal/styles';
import { Wrap, TimeWrap, ButtonWrap, Button } from './styles';

type Props = {
  onSubmit: (timestamp: number) => void;
  onClose: () => void;
};

// спрашивает время выпитого, когда бек не распознал его из фразы;
// по сабмиту фронт сам вносит записи - без нового запроса к LLM
export const TimePickModal = ({ onSubmit, onClose }: Props) => {
  const [time, setTime] = useState(valueTable[0].value);
  const [exactTime, setExactTime] = useState<Dayjs | null>(null);

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTime(parseInt((event.target as HTMLInputElement).value));
    setExactTime(null);
  };

  const handlePickerChange = (value: Dayjs | null) => {
    if (!value || !value.isValid()) return;

    setExactTime(value);
  };

  const handleSubmit = () => {
    onSubmit(exactTime ? resolvePickedTimestamp(exactTime.valueOf()) : new Date().getTime() - time);
  };

  return (
    <Modal isOpen={true} onClose={onClose}>
      <Wrap>
        <TimeWrap>
          <TimeSubtitle>{text.ASSISTANT_TIME_TITLE}</TimeSubtitle>
          <FormControl>
            <RadioGroup
              name="assistant-time-select"
              value={exactTime ? '' : time}
              onChange={handleTimeChange}
              row
              sx={RadioSX}
            >
              {valueTable.map(({ key, value }) => (
                <FormControlLabel key={key} value={value} control={<RadioBtn content={key} />} label="" />
              ))}
            </RadioGroup>
          </FormControl>

          <PickerWrap>
            <TimeSubtitle>{text.TIME_EXACT_TITLE}</TimeSubtitle>
            <TimePicker
              ampm={false}
              value={exactTime ?? dayjs(Date.now() - time)}
              onChange={handlePickerChange}
              slotProps={{ textField: { sx: pickerTextFieldSx, size: 'small' } }}
            />
          </PickerWrap>
        </TimeWrap>

        <ButtonWrap>
          <Button variant={'outlined'} color="secondary" onClick={handleSubmit}>
            {text.INPUT_SUBMIT}
          </Button>
          <Button variant={'text'} color="secondary" onClick={onClose}>
            {text.EDIT_CANCEL}
          </Button>
        </ButtonWrap>
      </Wrap>
    </Modal>
  );
};
