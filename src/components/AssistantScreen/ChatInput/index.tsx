import React, { useState } from 'react';
import TextField from '@mui/material/TextField';
import SendIcon from '@mui/icons-material/Send';
import type { SxProps } from '@mui/system/styleFunctionSx/styleFunctionSx';

import text from 'src/constants/text';
import colors from 'src/constants/colors';
import { FieldWrap, InputRow, SendButton, Counter } from './styles';

const MAX_LENGTH = 500;

type Props = {
  disabled: boolean;
  onSend: (value: string) => void;
};

// поле ввода на фиолетовом фоне, в духе pickerTextFieldSx из TimeSelect
const inputSX: SxProps = {
  width: '100%',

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
};

export const ChatInput = ({ disabled, onSend }: Props) => {
  const [value, setValue] = useState('');
  const tooLong = value.length > MAX_LENGTH;
  const canSend = !disabled && value.trim().length > 0 && !tooLong;

  const submit = () => {
    if (!canSend) return;

    onSend(value);
    setValue('');
  };

  return (
    <InputRow>
      <FieldWrap>
        <TextField
          fullWidth
          multiline
          maxRows={3}
          value={value}
          disabled={disabled}
          placeholder={text.ASSISTANT_PLACEHOLDER}
          sx={inputSX}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            // Enter отправляет, Shift+Enter - перенос строки
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        {value.length > 450 && <Counter $error={tooLong}>{`${value.length}/${MAX_LENGTH}`}</Counter>}
      </FieldWrap>

      <SendButton aria-label={text.ASSISTANT_SEND} title={text.ASSISTANT_SEND} disabled={!canSend} onClick={submit}>
        <SendIcon />
      </SendButton>
    </InputRow>
  );
};
