import React, { useState } from 'react';
import { FormControlLabel, RadioGroup } from '@mui/material';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';
import dayjs, { Dayjs } from 'dayjs';

import text from 'src/constants/text';
import { Drink } from 'src/types';
import { FormControl } from 'src/shared/FormControl';
import { Modal } from 'src/shared/Modal';
import { valueTable } from 'src/constants/timeValues';
import { updateDrink } from 'src/utils/updateDrink';
import { resolvePickedTimestamp } from 'src/utils/resolvePickedTime';
import { isSessionStart } from 'src/utils/sessionRecord';
import { inverseStrengthScale, inverseVolumeScale, strengthScale, volumeScale } from 'src/utils/inputScale';
import { marksStrength, marksValue } from 'src/components/PrepareScreen/ValueInput/constants';
import { Slider, StyledSubtitle } from 'src/components/PrepareScreen/ValueInput/styles';
import { RadioBtn } from 'src/components/PrepareScreen/TimeSelect/Radio';
// субтитл для временных секций: вариант из ValueInput имеет отрицательный нижний отступ
// под слайдеры (margin-top: 20px) и наезжает на пикер и радио-кнопки
import {
  PickerWrap,
  pickerTextFieldSx,
  StyledSubtitle as TimeSubtitle,
} from 'src/components/PrepareScreen/TimeSelect/styles';
import { Wrap, TimeWrap, RadioSX, PercentSlider, ButtonWrap, Button } from './styles';

type Props = {
  item: Drink;
  onClose: () => void;
};

export const EditDrinkModal = ({ item, onClose }: Props) => {
  // у «начала» правится только время: объем, крепость и доля несут нули
  const isStart = isSessionStart(item);

  // локальное состояние засеивается значениями записи при монтировании
  const [strengthState, setStrengthState] = useState(() => inverseStrengthScale(item.strength));
  const [volumeState, setVolumeState] = useState(() => inverseVolumeScale(item.volume));
  const [percentage, setPercentage] = useState(item.percentage);

  // ближайшая подсказка ко времени записи
  const [time, setTime] = useState(() => {
    const passed = new Date().getTime() - item.timestamp;

    return valueTable.reduce((acc, entry) =>
      Math.abs(entry.value - passed) < Math.abs(acc.value - passed) ? entry : acc
    ).value;
  });

  // запись близка к подсказке (±5 минут) - режим радио; иначе - пикер с точным временем записи
  const [exactTime, setExactTime] = useState<Dayjs | null>(() => {
    const passed = new Date().getTime() - item.timestamp;

    return valueTable.some((entry) => Math.abs(entry.value - passed) <= 5 * 60 * 1000) ? null : dayjs(item.timestamp);
  });

  const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setTime(parseInt((event.target as HTMLInputElement).value));
    setExactTime(null);
  };

  const handlePickerChange = (value: Dayjs | null) => {
    if (!value || !value.isValid()) return;

    setExactTime(value);
  };

  const handleSave = () => {
    updateDrink({
      id: item.id,
      timestamp: exactTime ? resolvePickedTimestamp(exactTime.valueOf()) : new Date().getTime() - time,
      volume: isStart ? item.volume : volumeScale(volumeState),
      strength: isStart ? item.strength : strengthScale(strengthState),
      percentage: isStart ? item.percentage : percentage,
      kind: item.kind,
    });

    onClose();
  };

  return (
    <Modal isOpen={true} onClose={onClose}>
      <Wrap>
        {!isStart && (
          <>
            <StyledSubtitle>Крепость бухлишка</StyledSubtitle>
            <Slider
              step={strengthState >= 12 ? 1 : 0.5}
              min={3}
              max={18}
              marks={marksStrength}
              scale={() => strengthScale(strengthState)}
              valueLabelDisplay="auto"
              color={'primary'}
              value={strengthState}
              onChange={(_: Event, newValue: number) => {
                if (_.type === 'mousedown') return;
                setStrengthState(newValue);
              }}
            />

            <StyledSubtitle>Объем стакана</StyledSubtitle>
            <Slider
              step={1}
              min={1}
              max={14}
              marks={marksValue}
              scale={() => volumeScale(volumeState)}
              valueLabelDisplay="auto"
              color={'primary'}
              value={volumeState}
              onChange={(_: Event, newValue: number) => {
                if (_.type === 'mousedown') return;
                setVolumeState(newValue);
              }}
            />

            <StyledSubtitle>{text.PERCENTAGE_TITLE}</StyledSubtitle>
            <PercentSlider
              step={10}
              min={0}
              max={100}
              valueLabelDisplay="auto"
              color={'primary'}
              value={percentage}
              onChange={(_: Event, newValue: number) => {
                if (_.type === 'mousedown') return;
                setPercentage(newValue);
              }}
            />
          </>
        )}

        <TimeWrap>
          <TimeSubtitle>{isStart ? text.EDIT_START_TIME_TITLE : 'Как давно было выпито?'}</TimeSubtitle>
          <FormControl>
            <RadioGroup
              name="edit-time-select"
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
          <Button variant={'outlined'} color="secondary" onClick={handleSave}>
            {text.EDIT_SUBMIT}
          </Button>
          <Button variant={'text'} color="secondary" onClick={onClose}>
            {text.EDIT_CANCEL}
          </Button>
        </ButtonWrap>
      </Wrap>
    </Modal>
  );
};
