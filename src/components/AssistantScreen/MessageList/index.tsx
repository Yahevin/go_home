import React, { useEffect, useRef } from 'react';

import text from 'src/constants/text';
import { AssistantMessage } from 'src/types';
import { Message } from '../Message';
import { List, Greeting, Typing, Dots, Dot, CancelButton } from './styles';

type Props = {
  messages: AssistantMessage[];
  pending: boolean;
  onCancel: () => void;
  onPickTime?: (messageId: string) => void;
};

export const MessageList = ({ messages, pending, onCancel, onPickTime }: Props) => {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, pending]);

  return (
    <List>
      {messages.length === 0 && !pending && <Greeting>{text.ASSISTANT_GREETING}</Greeting>}
      {messages.map((message) => (
        <Message key={message.id} message={message} onPickTime={onPickTime} />
      ))}
      {pending && (
        <Typing>
          {text.ASSISTANT_THINKING}
          <Dots>
            <Dot delay={0} />
            <Dot delay={0.2} />
            <Dot delay={0.4} />
          </Dots>
          <CancelButton variant={'text'} color="error" onClick={onCancel}>
            {text.ASSISTANT_CANCEL}
          </CancelButton>
        </Typing>
      )}
      <div ref={bottomRef} />
    </List>
  );
};
