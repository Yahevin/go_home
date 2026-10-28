import React from 'react';
import text from 'src/constants/text';
import { Button } from 'src/components/GraphScreen/styles';
import { stage } from 'src/constants/stages';
import { useStore } from 'src/hooks/useStore';

export const NextButton = () => {
  const setCurrentStage = useStore((state) => state.setCurrentStage);

  const handleClick = () => {
    setCurrentStage(stage.PREPARE_TO_INPUT);
  };

  return (
    <Button variant="outlined" color="secondary" onClick={handleClick}>
      {text.NEXT}
    </Button>
  );
};
