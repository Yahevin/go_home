import React from 'react';
import text from 'src/constants/text';
import { Button } from 'src/components/GraphScreen/styles';
import { stage } from 'src/constants/stages';
import { useStore } from 'src/hooks/useStore';

export const NextButton = () => {
  const setCurrentStage = useStore((state) => state.setCurrentStage);

  const handleClick = () => {
    // основной поток теперь идет через ассистента; ручной ввод - из бокового меню
    setCurrentStage(stage.ASSISTANT);
  };

  return (
    <Button variant="outlined" color="secondary" onClick={handleClick}>
      {text.NEXT}
    </Button>
  );
};
