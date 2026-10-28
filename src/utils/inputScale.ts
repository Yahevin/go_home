export const initialStrength = 5;
export const initialVolume = 8;

export const strengthScale = (val: number) => {
  if (val < 13) {
    return val;
  } else if (val === 13) {
    return 18;
  } else {
    return (val - 13) * 5 + 20;
  }
};
export const volumeScale = (val: number) => {
  if (val < 5) {
    return (val + 1) / 100;
  } else {
    return (val - 4) / 10;
  }
};

// обратные шкалы: по реальному значению возвращают позицию слайдера
// шкалы не взаимно однозначны, поэтому недостижимые значения округляются до ближайшей засечки
export const inverseStrengthScale = (val: number) => {
  if (val < 13) {
    return Math.min(Math.max(val, 3), 12.5);
  } else if (val < 22.5) {
    return 13; // засечка 18°
  } else {
    return Math.min(Math.max(Math.round((val - 20) / 5) + 13, 14), 17); // 25 -> 14 ... 40 -> 17
  }
};

export const inverseVolumeScale = (val: number) => {
  if (val < 0.05) {
    return Math.min(Math.max(Math.round(val * 100 - 1), 1), 4);
  } else if (val < 0.1) {
    return 4; // засечка 0.05L
  } else {
    return Math.min(Math.max(Math.round(val * 10 + 4), 5), 14); // 0.1 -> 5 ... 1.0 -> 14
  }
};
