import store from 'store2';
import { create } from 'zustand';
import { AssistantMessage, Drink } from 'src/types';
import { Stage } from 'src/constants/stages';
import { valueTable } from 'src/constants/timeValues';
import { LevelKeys, levelTableKeys } from 'src/constants/levels';
import {
  assistant_history,
  drinks as drinks_key,
  selected_level,
  selected_weight,
  tips_visibility,
} from 'src/constants/storeKeys';
import { initialStrength, initialVolume, strengthScale, volumeScale } from 'src/utils/inputScale';
import { initSession } from 'src/utils/initSession';

// инициализация сессии (миграция, просрочка, «начало») должна отработать до создания стора
const initialSession = initSession();

interface StoreType {
  //
  currentStage: Stage;
  setCurrentStage: (stage: Stage) => void;
  // resistance level
  level: LevelKeys;
  setLevel: (val: LevelKeys) => void;
  weight: number;
  setWeight: (val: number) => void;
  // drink inputs
  volume: number;
  setVolume: (val: number) => void;
  strength: number;
  setStrength: (val: number) => void;
  time: number;
  setTime: (val: number) => void;
  // alcohol
  concentration: number;
  setConcentration: (val: number) => void;
  // all drinks list
  drinks: Drink[];
  setDrinks: (val: Drink[]) => void;
  // assistant chat
  messages: AssistantMessage[];
  setMessages: (val: AssistantMessage[]) => void;
  appendMessage: (val: AssistantMessage) => void;
  markMessageApplied: (id: string) => void;
  // tips visibility
  isVisibleTips: boolean;
  setVisibleTips: () => void;
}

export const useStore = create<StoreType>()((set) => ({
  //
  currentStage: initialSession.stage,
  setCurrentStage: (val) => set({ currentStage: val }),
  //
  level: store.get(selected_level) ?? levelTableKeys.b,
  setLevel: (val) => {
    store.set(selected_level, val);

    return set({ level: val });
  },
  weight: store.get(selected_weight) ?? 80,
  setWeight: (val) => {
    store.set(selected_weight, val);

    return set({ weight: val });
  },
  //
  volume: volumeScale(initialVolume),
  setVolume: (val) => set({ volume: val }),
  strength: strengthScale(initialStrength),
  setStrength: (val) => set({ strength: val }),
  time: valueTable[0].value,
  setTime: (val) => set({ time: val }),
  //
  concentration: initialSession.concentration,
  setConcentration: (val) => set({ concentration: val }),
  //
  drinks: initialSession.drinks,
  setDrinks: (val) => {
    store.set(drinks_key, val);

    return set({ drinks: val });
  },
  messages: store.get(assistant_history) ?? [],
  setMessages: (val) => {
    store.set(assistant_history, val);

    return set({ messages: val });
  },
  appendMessage: (val) =>
    set((state) => {
      const messages = [...state.messages, val];
      store.set(assistant_history, messages);

      return { messages };
    }),
  markMessageApplied: (id) =>
    set((state) => {
      const messages = state.messages.map((item) => (item.id === id ? { ...item, applied: true } : item));
      store.set(assistant_history, messages);

      return { messages };
    }),
  //
  isVisibleTips: store.get(tips_visibility) ?? true,
  setVisibleTips: () =>
    set((state) => {
      const newValue = !state.isVisibleTips;
      store.set(tips_visibility, newValue);

      return { isVisibleTips: newValue };
    }),
}));
