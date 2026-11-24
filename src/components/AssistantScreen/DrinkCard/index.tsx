import React from 'react';

import text from 'src/constants/text';
import { ParsedDrink, StrengthSource } from 'src/types';
import { formatDrinkTime } from 'src/utils/formatDrinkTime';
import { resolveDrinkTimestamp } from 'src/utils/applyAssistantDrinks';
import { Card, Row, Sub, Badge } from './styles';

const labelBySource: Record<StrengthSource, string> = {
  specified: text.ASSISTANT_SOURCE_SPECIFIED,
  searched: text.ASSISTANT_SOURCE_SEARCHED,
  fallback: text.ASSISTANT_SOURCE_FALLBACK,
};

// карточка распознанного напитка: строка как в «Истории» + описание и источник крепости
export const DrinkCard = ({ drink }: { drink: ParsedDrink }) => (
  <Card>
    <Row>
      {drink.volume}L - {drink.strength}% - {formatDrinkTime(resolveDrinkTimestamp(drink))} - {drink.percentage}%
    </Row>
    <Sub>
      {drink.raw_description} <Badge $source={drink.strength_source}>{labelBySource[drink.strength_source]}</Badge>
    </Sub>
  </Card>
);
