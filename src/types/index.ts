// timestamp: время начала
// volume: объем в литрах
// strength: крепость в градусах
// percentage: доля осиленного в %
// kind: 'start' - отметка «начало» сессии, объем и крепость несут нули

export type Drink = {
  timestamp: number;
  volume: number;
  strength: number;
  percentage: number;
  id: string;
  kind?: 'start';
  uid?: string; // контейнер стакана: «допил тот стакан» суммирует долю в ту же запись
};

// устаревший тип, используется только миграцией (migrateDrinks)
export type Note = { timestamp: number; volume: number; strength: number };

// ==== ассистент (контракт зеркалит backend/app/schemas.py) ====

export type AssistantTurn = { role: 'user' | 'assistant'; text: string };

export type StrengthSource = 'specified' | 'searched' | 'fallback';

export type ParsedDrink = {
  volume: number; // литры
  strength: number; // градусы
  percentage: number; // доля осиленного, %
  drink_uid: string; // контейнер стакана: продолжения («допил») наследуют его
  raw_description: string;
  minutes_ago: number | null; // заполнено одно из двух; оба null = время не распознано,
  clock_time: string | null; // фронт спросит пикером и внесет запись локально, дату резолвит фронт
  strength_source: StrengthSource;
};

export type Clarification = {
  field: 'volume' | 'strength' | 'time' | 'drink';
  question: string;
  drink_index: number | null;
};

export type AssistantStatus = 'parsed' | 'needs_clarification' | 'empty' | 'chat';

export type SessionStartInfo = {
  // «начал час назад» / «начал в 19:00»: фронт сдвигает якорь «начало» сессии
  minutes_ago: number | null;
  clock_time: string | null; // «HH:MM»
};

export type ParseResponse = {
  status: AssistantStatus;
  drinks: ParsedDrink[];
  questions: Clarification[];
  notes: string[];
  session_start: SessionStartInfo | null;
  reply: string | null; // ответ собеседника при status='chat'
};

// сообщение переписки с ассистентом; сохраняется в LS
export type AssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  ts: number;
  text?: string; // фраза юзера / текст ошибки / empty-ответ
  drinks?: ParsedDrink[]; // только assistant
  questions?: Clarification[];
  notes?: string[];
  session_start?: SessionStartInfo; // сдвиг якоря «начало» при внесении
  applied?: boolean; // напитки уже внесены в протокол — кнопка одноразовая
  isError?: boolean; // текст ошибки (сеть/таймаут) — не показываем LLM в истории
  retryText?: string; // исходная фраза юзера - для повторного запроса из пузыря ошибки
};
