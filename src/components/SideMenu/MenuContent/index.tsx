import React from 'react';

import Undo from '@mui/icons-material/Undo';
import AltRouteIcon from '@mui/icons-material/AltRoute';
import AutorenewIcon from '@mui/icons-material/Autorenew';
import LocalLibraryIcon from '@mui/icons-material/LocalLibrary';
import QueryStatsIcon from '@mui/icons-material/QueryStats';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import EditNoteIcon from '@mui/icons-material/EditNote';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import VisibilityIcon from '@mui/icons-material/Visibility';

import text from 'src/constants/text';
import { stage } from 'src/constants/stages';
import { useStore } from 'src/hooks/useStore';
import { ButtonShared as Button } from 'src/shared/Button';
import { updateConcentration } from 'src/utils/updateConcentration';
import { isSessionStart } from 'src/utils/sessionRecord';
import { Wrap, Spacer, ButtonSX } from './styles';

export const MenuContent = () => {
  const setCurrentStage = useStore((state) => state.setCurrentStage);
  const setDrinks = useStore((state) => state.setDrinks);
  const setConcentration = useStore((state) => state.setConcentration);
  const setMessages = useStore((state) => state.setMessages);
  const isVisibleTips = useStore((state) => state.isVisibleTips);
  const setVisibleTips = useStore((state) => state.setVisibleTips);

  const handleChange = () => {
    setCurrentStage(stage.SELECT_LEVEL);
  };

  const handleInfo = () => {
    setCurrentStage(stage.INTOXICATION_INFO);
  };

  const handleGraph = () => {
    setCurrentStage(stage.GRAPH);
  };

  const handleAssistant = () => {
    setCurrentStage(stage.ASSISTANT);
  };

  const handleManualInput = () => {
    setCurrentStage(stage.PREPARE_TO_INPUT);
  };

  const handleTips = () => {
    setVisibleTips();
  };

  const handleBackward = () => {
    const { drinks, setDrinks } = useStore.getState();
    const last = drinks[drinks.length - 1];

    // якорь волны без напитков убираем вместе с волной; единственное «начало»
    // не отменяем - без него сессия теряет точку отсчета
    const hasEarlierAnchor = drinks.slice(0, -1).some(isSessionStart);

    if (last && (!isSessionStart(last) || hasEarlierAnchor)) {
      setDrinks(drinks.slice(0, -1));
    }
    updateConcentration();
  };

  const handleReset = () => {
    setDrinks([]);
    setMessages([]);
    setCurrentStage(stage.INITIAL);
    setConcentration(0);
  };

  return (
    <Wrap>
      <Button variant={'text'} color="secondary" onClick={handleChange} sx={ButtonSX}>
        <AltRouteIcon /> {text.CHANGE_LEVEL}
      </Button>

      <Button variant={'text'} color="secondary" onClick={handleInfo} sx={ButtonSX}>
        <LocalLibraryIcon /> {text.INTOXICATION_INFO}
      </Button>

      <Button variant={'text'} color="secondary" onClick={handleGraph} sx={ButtonSX}>
        <QueryStatsIcon /> {text.GRAPH}
      </Button>

      <Button variant={'text'} color="secondary" onClick={handleAssistant} sx={ButtonSX}>
        <SmartToyIcon /> {text.ASSISTANT_MENU}
      </Button>

      <Button variant={'text'} color="secondary" onClick={handleManualInput} sx={ButtonSX}>
        <EditNoteIcon /> {text.MANUAL_INPUT}
      </Button>

      <Button variant={'text'} color="secondary" onClick={handleTips} sx={ButtonSX}>
        {isVisibleTips ? (
          <>
            <VisibilityOffIcon /> {text.HIDE_TIPS}
          </>
        ) : (
          <>
            <VisibilityIcon /> {text.SHOW_TIPS}
          </>
        )}
      </Button>

      <Button variant={'text'} color="error" onClick={handleBackward} sx={ButtonSX}>
        <Undo /> {text.BACKWARD}
      </Button>

      <Spacer />

      <Button variant={'text'} color="error" onClick={handleReset} sx={ButtonSX}>
        <AutorenewIcon /> {text.RESET}
      </Button>
    </Wrap>
  );
};
