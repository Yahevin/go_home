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
};

// устаревший тип, используется только миграцией (migrateDrinks)
export type Note = { timestamp: number; volume: number; strength: number };
