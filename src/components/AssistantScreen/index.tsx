import React, { useCallback, useEffect, useRef, useState } from 'react';
import { v4 as uuid } from 'uuid';

import text from 'src/constants/text';
import { useStore } from 'src/hooks/useStore';
import { parseAssistantMessage } from 'src/utils/assistantApi';
import { buildAssistantHistory } from 'src/utils/assistantHistory';
import { applyAssistantDrinks } from 'src/utils/applyAssistantDrinks';
import { DrinksList } from 'src/components/PrepareScreen/DrinksList';
import { CollapsiblePanel } from './CollapsiblePanel';
import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { TimePickModal } from './TimePickModal';
import { PanelsWrap } from './styles';

type PanelName = 'chat' | 'history';

export const AssistantScreen = () => {
  const messages = useStore((state) => state.messages);
  const appendMessage = useStore((state) => state.appendMessage);

  const [pending, setPending] = useState(false);
  const [openPanel, setOpenPanel] = useState<PanelName>('chat');
  // сообщение, для которого открыт пикер времени (бек не распознал время из фразы)
  const [timePickId, setTimePickId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // юзер сам нажал «Отменить»: запрос рвется тихо, без пузыря ошибки
  const userCancelledRef = useRef(false);

  // уход с экрана отменяет незавершенный запрос (это не юзер-отмена - появится пузырь с повтором)
  useEffect(() => () => abortRef.current?.abort(), []);

  const handleSend = useCallback(
    async (value: string) => {
      const message = value.trim();
      if (!message || message.length > 500 || pending) return;

      // снапшот истории ДО добавления фразы юзера
      const history = buildAssistantHistory(useStore.getState().messages);

      appendMessage({ id: uuid(), role: 'user', text: message, ts: Date.now() });
      setPending(true);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await parseAssistantMessage(message, history, controller.signal);

        const assistantMessage = {
          id: uuid(),
          role: 'assistant' as const,
          ts: Date.now(),
          text:
            response.status === 'chat'
              ? (response.reply ?? text.ASSISTANT_EMPTY)
              : response.status === 'empty'
                ? text.ASSISTANT_EMPTY
                : undefined,
          drinks: response.drinks,
          questions: response.questions,
          notes: response.notes,
          session_start: response.session_start ?? undefined,
        };

        appendMessage(assistantMessage);

        // напитки без времени - сразу открываем пикер, запись произойдет на сабмите
        const needsTime = response.questions.some((item) => item.field === 'time') && response.drinks.length > 0;
        if (needsTime) {
          setTimePickId(assistantMessage.id);
        }
      } catch (e) {
        const cancelledByUser = userCancelledRef.current;
        userCancelledRef.current = false;

        // осознанная отмена - молча: фраза юзера остается в чате без ответа
        if (!cancelledByUser) {
          appendMessage({
            id: uuid(),
            role: 'assistant',
            ts: Date.now(),
            text: (e as Error).message,
            isError: true,
            retryText: message,
          });
        }
      } finally {
        setPending(false);
        abortRef.current = null;
      }
    },
    [appendMessage, pending]
  );

  const handleToggle = (panel: PanelName) => () => setOpenPanel(panel);

  const handleCancel = () => {
    userCancelledRef.current = true;
    abortRef.current?.abort();
  };

  const handleRetry = (retryText: string) => {
    // повтор не должен блокироваться флагом pending из неудачного запроса - он уже сброшен
    handleSend(retryText);
  };

  return (
    <PanelsWrap>
      <CollapsiblePanel title={text.ASSISTANT_TITLE} expanded={openPanel === 'chat'} onToggle={handleToggle('chat')}>
        <MessageList
          messages={messages}
          pending={pending}
          onCancel={handleCancel}
          onPickTime={setTimePickId}
          onRetry={handleRetry}
        />
        <ChatInput disabled={pending} onSend={handleSend} />
      </CollapsiblePanel>

      <CollapsiblePanel title={text.HISTORY_PAGE} expanded={openPanel === 'history'} onToggle={handleToggle('history')}>
        <DrinksList isBare />
      </CollapsiblePanel>

      {timePickId && (
        <TimePickModal
          onSubmit={(timestamp) => {
            applyAssistantDrinks(timePickId, timestamp);
            setTimePickId(null);
          }}
          onClose={() => setTimePickId(null)}
        />
      )}
    </PanelsWrap>
  );
};
