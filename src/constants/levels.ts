// уровень резистентности рассчитывается на основании веса в кг
// ключ уровня сохраняется в localStorage (selected_level), поэтому новым уровням даётся
// новый ключ без переименования старых; порядок в интерфейсе задаётся вручную
export const levelTable = {
  e: 0.05, // 🐝 пчелка — самый лёгкий уровень
  a: 0.1, // 🦊 лиса
  b: 0.15, // 🐴
  c: 0.275, // 👾
  d: 0.4, // 🤖
};

export type LevelKeys = keyof typeof levelTable;

type LevelTableKeys = { [key in LevelKeys]: key };

export const levelTableKeys: LevelTableKeys = Object.keys(levelTable).reduce((acc, item) => {
  return { ...(acc ?? ({} as LevelTableKeys)), [item]: item };
}, {} as LevelTableKeys);
