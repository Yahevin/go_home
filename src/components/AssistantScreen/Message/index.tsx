import React from 'react';
import ReplayIcon from '@mui/icons-material/Replay';

import text from 'src/constants/text';
import { AssistantMessage } from 'src/types';
import { applyAssistantDrinks } from 'src/utils/applyAssistantDrinks';
import { DrinkCard } from '../DrinkCard';
import {
  Bubble,
  UserBubble,
  QuestionLine,
  NoteLine,
  CardsWrap,
  ApplyButton,
  AppliedMark,
  ErrorLine,
  RetryButton,
} from './styles';

type Props = {
  message: AssistantMessage;
  onPickTime?: (messageId: string) => void;
  onRetry?: (retryText: string) => void;
};

export const Message = ({ message, onPickTime, onRetry }: Props) => {
  if (message.role === 'user') {
    return <UserBubble>{message.text}</UserBubble>;
  }

  if (message.isError) {
    return (
      <Bubble>
        <ErrorLine>
          {message.text}
          {message.retryText && onRetry && (
            <RetryButton
              aria-label="повторить запрос"
              title="Повторить запрос"
              onClick={() => onRetry(message.retryText as string)}
            >
              <ReplayIcon />
            </RetryButton>
          )}
        </ErrorLine>
      </Bubble>
    );
  }

  const drinks = message.drinks ?? [];
  // напитки без времени: вместо записи открываем пикер
  const needsTimePick = drinks.some((drink) => drink.minutes_ago == null && drink.clock_time == null);

  const handleApply = () => {
    if (message.applied) return;

    if (needsTimePick && onPickTime) {
      onPickTime(message.id);
    } else {
      applyAssistantDrinks(message.id);
    }
  };

  return (
    <Bubble>
      {message.text && <div>{message.text}</div>}
      {(message.questions ?? []).map((item, i) => (
        <QuestionLine key={i}>{item.question}</QuestionLine>
      ))}
      {(message.notes ?? []).map((item, i) => (
        <NoteLine key={i}>{item}</NoteLine>
      ))}
      {drinks.length > 0 && (
        <CardsWrap $applied={message.applied}>
          {drinks.map((drink, i) => (
            <DrinkCard key={i} drink={drink} />
          ))}
        </CardsWrap>
      )}
      {drinks.length > 0 &&
        (message.applied ? (
          <AppliedMark>{text.ASSISTANT_APPLIED}</AppliedMark>
        ) : (
          <ApplyButton variant={'outlined'} color="secondary" onClick={handleApply}>
            {text.INPUT_SUBMIT}
          </ApplyButton>
        ))}
    </Bubble>
  );
};
