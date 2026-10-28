import React from 'react';
import store from 'store2';

import text from 'src/constants/text';
import { stage } from 'src/constants/stages';
import { useStore } from 'src/hooks/useStore';
import { selected_level, selected_weight } from 'src/constants/storeKeys';
import { startSession } from 'src/utils/startSession';
import { Button, CalcWrap, Wrap } from './styles';

export const InitialScreen = () => {
  const setCurrentStage = useStore((state) => state.setCurrentStage);

  const handleClick = () => {
    // «Приступим!» - точка отсчета сессии
    startSession();

    // уровень и вес еще не настраивались - сначала их ввод
    // (store2.get отсутствующего ключа возвращает null, поэтому проверяем на falsy)
    const isFirstVisit = !store.get(selected_level) || !store.get(selected_weight);

    setCurrentStage(isFirstVisit ? stage.SELECT_LEVEL : stage.PREPARE_TO_INPUT);
  };

  return (
    <>
      <Wrap>{text.ABOUT_PROJECT}</Wrap>

      <CalcWrap>{text.ABOUT_CALCULATION}</CalcWrap>

      <Button variant="outlined" color="secondary" onClick={handleClick}>
        {text.LET_START}
      </Button>
    </>
  );
};
