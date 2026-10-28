import React, { useEffect, useMemo, useState } from 'react';

import text from 'src/constants/text';
import { useStore } from 'src/hooks/useStore';
import { getGraphData } from 'src/utils/getGraphData';
import { ConcentrationChart } from './ConcentrationChart';
import { Wrap, Empty } from './styles';
import { NextButton } from 'src/shared/NextButton';

export const GraphScreen = () => {
  const drinks = useStore((state) => state.drinks);
  const level = useStore((state) => state.level);
  const weight = useStore((state) => state.weight);
  const isVisibleTips = useStore((state) => state.isVisibleTips);

  // тик каждые 3 секунды, чтобы точка «сейчас» двигалась вместе со счетчиком
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setTick((value) => value + 1), 3000);

    return () => clearInterval(timer);
  }, []);

  const graphData = useMemo(() => getGraphData(), [drinks, level, weight, tick]);

  return (
    <>
      {isVisibleTips && <Wrap>{text.GRAPH_DESCRIPTION}</Wrap>}

      {graphData.history.length === 0 ? <Empty>{text.EMPTY_GRAPH}</Empty> : <ConcentrationChart {...graphData} />}

      <NextButton />
    </>
  );
};
