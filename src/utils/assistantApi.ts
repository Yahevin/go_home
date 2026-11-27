import text from 'src/constants/text';
import { AssistantTurn, ParseResponse } from 'src/types';

const BASE_URL = process.env.REACT_APP_ASSISTANT_URL ?? '';
const ENDPOINT = `${BASE_URL}/api/assistant/parse`;
const TOKEN = process.env.REACT_APP_ASSISTANT_TOKEN ?? '';
// бекенд отвечает за 10-60 с, берем запас
const TIMEOUT_MS = 75_000;

const errorByStatus: Record<number, string> = {
  429: text.ASSISTANT_ERROR_RATE_LIMIT,
  422: text.ASSISTANT_ERROR_VALIDATION,
  502: text.ASSISTANT_ERROR_PARSE,
  503: text.ASSISTANT_ERROR_NO_KEY,
  504: text.ASSISTANT_ERROR_TIMEOUT,
};

// заглушка для верстки без бекенда: REACT_APP_ASSISTANT_MOCK=1
const mockParse = (message: string): Promise<ParseResponse> => {
  const chat: ParseResponse = {
    status: 'chat',
    drinks: [],
    questions: [],
    notes: [],
    session_start: null,
    reply: 'Привет! Опиши, что выпил, а я внесу это в протокол.',
  };
  const response: ParseResponse = message.includes('привет')
    ? chat
    : message.includes('?')
      ? {
          status: 'needs_clarification',
          drinks: [],
          questions: [
            { field: 'volume', question: 'Сколько именно и чего было выпито? Укажи объем', drink_index: null },
          ],
          notes: [],
          session_start: null,
          reply: null,
        }
      : {
          status: 'parsed',
          drinks: [
            {
              volume: 0.8,
              strength: 5.0,
              percentage: 100,
              drink_uid: 'a1b2c3d4',
              raw_description: 'два бокала пива',
              minutes_ago: 60,
              clock_time: null,
              strength_source: 'fallback',
            },
            {
              volume: 0.05,
              strength: 40.0,
              percentage: 100,
              drink_uid: 'e5f6a7b8',
              raw_description: 'рюмка водки',
              minutes_ago: 60,
              clock_time: null,
              strength_source: 'specified',
            },
          ],
          questions: [],
          notes: ['крепость «пиво» взята из таблицы типичных значений: 5%'],
          session_start: null,
          reply: null,
        };

  return new Promise((resolve) => setTimeout(() => resolve(response), 2000));
};

export const parseAssistantMessage = (
  message: string,
  history: AssistantTurn[] | null,
  externalSignal?: AbortSignal
): Promise<ParseResponse> => {
  if (process.env.REACT_APP_ASSISTANT_MOCK === '1') {
    return mockParse(message);
  }

  const controller = new AbortController();
  // таймаут и внешняя отмена (кнопка «Отменить» / уход с экрана) пробрасываются в один abort
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort);

  return fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(TOKEN ? { 'X-Api-Token': TOKEN } : {}) },
    body: JSON.stringify({ message, history }),
    signal: controller.signal,
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(errorByStatus[response.status] ?? text.ASSISTANT_ERROR_NETWORK);
      }

      return (await response.json()) as ParseResponse;
    })
    .catch((e: Error) => {
      if (e.name === 'AbortError') {
        // таймаут (внутренний контроллер) или внешний обрыв - юзер сам отменил или ушел с экрана
        throw new Error(externalSignal?.aborted ? text.ASSISTANT_ERROR_ABORTED : text.ASSISTANT_ERROR_TIMEOUT);
      }

      throw e instanceof Error ? e : new Error(text.ASSISTANT_ERROR_NETWORK);
    })
    .finally(() => {
      clearTimeout(timer);
      externalSignal?.removeEventListener('abort', onExternalAbort);
    });
};
