import React, { useCallback, useRef } from 'react';
import { throttle } from 'lodash';

import text from 'src/constants/text';
import { useStore } from 'src/hooks/useStore';
import { addDrink } from 'src/utils/addDrink';
import { DoneArrow } from 'src/components/PrepareScreen/DoneArrow';
import { ValueInput } from 'src/components/PrepareScreen/ValueInput';
import { TimeSelect } from 'src/components/PrepareScreen/TimeSelect';
import { DrinksList } from 'src/components/PrepareScreen/DrinksList';
import { Button, Wrap } from './styles';

export const PrepareScreen = () => {
  const isVisibleTips = useStore((state) => state.isVisibleTips);
  const onSubmitEvent = useRef<() => void>();

  const handleSubmit = useCallback(
    throttle(() => {
      onSubmitEvent.current?.();

      addDrink();
    }, 1000),
    []
  );

  return (
    <>
      {isVisibleTips && <Wrap>{text.TIME_SELECT_DESCRIPTION}</Wrap>}
      <ValueInput />
      <TimeSelect />

      <Button variant={'outlined'} color="secondary" onClick={handleSubmit}>
        {text.INPUT_SUBMIT}
      </Button>

      <DrinksList />
      <DoneArrow ref={onSubmitEvent} />
    </>
  );
};
