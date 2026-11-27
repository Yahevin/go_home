import { AssistantMessage, AssistantTurn } from 'src/types';

const HISTORY_LIMIT = 12;

// человекочитаемое время напитка для контекста LLM
const drinkTimeLabel = (item: { minutes_ago: number | null; clock_time: string | null }): string => {
  if (item.minutes_ago != null) {
    return `${item.minutes_ago} мин назад`;
  }

  return item.clock_time ?? 'время не указано';
};

// сводка assistant-сообщения для контекста LLM: вопросы, заметки и напитки одной строкой
const summarize = (message: AssistantMessage): string => {
  const parts = [
    ...(message.session_start ? [sessionStartLabel(message.session_start)] : []),
    ...(message.questions ?? []).map((item) => item.question),
    ...(message.notes ?? []),
    ...(message.drinks ?? []).map(
      (item) =>
        `[#${item.drink_uid}] ${item.volume} л, ${item.strength}%, выпито ${item.percentage}%, ${drinkTimeLabel(item)}`
    ),
  ];

  return parts.join(' | ') || message.text || '';
};

// контекст про якорь сессии для LLM: «начал час назад» уже применен при внесении
const sessionStartLabel = (start: NonNullable<AssistantMessage['session_start']>): string => {
  if (start.minutes_ago != null) {
    return `начало сессии: ${start.minutes_ago} мин назад`;
  }

  return `начало сессии: ${start.clock_time ?? ''}`;
};

// последние сообщения переписки как контекст для бекенда; ошибки сети не несут смысла — фильтруем
export const buildAssistantHistory = (messages: AssistantMessage[]): AssistantTurn[] =>
  messages
    .filter((message) => !message.isError)
    .slice(-HISTORY_LIMIT)
    .map((message) => ({
      role: message.role,
      text: message.role === 'user' ? (message.text ?? '') : summarize(message),
    }));
