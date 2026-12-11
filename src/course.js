export const panelDepth = 390;
export const runnerDepth = 365;
export const sectorLength = 14;
export const sectorNames = ['Platform', 'Service tunnel', 'Last train'];

const gaps = [
  [3, [0]], [6, [1]], [9, [0, 3]], [12, [1, 2]],
  [16, [2, 3]], [19, [0, 3]], [21, [1, 2]], [24, [0, 1]], [25, [0, 1]],
  [30, [0, 2]], [32, [1, 3]], [34, [0, 2]], [36, [1, 2]], [37, [1, 2]], [39, [0, 3]], [40, [2, 3]],
];
const hurdles = [
  [5, [0]], [8, [2]], [11, [3]], [14, [2]], [17, [0, 1]], [22, [0, 3]],
  [26, [2, 3]], [28, [1]], [31, [1, 3]], [33, [0, 2]], [35, [1, 3]], [38, [0, 2]], [40, [1]],
];
const sparks = [
  [2, 0], [4, 1], [5, 0], [8, 3], [10, 2], [13, 2],
  [15, 0], [17, 1], [18, 1], [20, 2], [23, 3], [26, 2], [27, 3],
  [29, 0], [31, 3], [33, 2], [35, 1], [38, 2], [41, 0],
];
export const course = Array.from({ length: sectorLength * sectorNames.length }, (_, row) => ({
  gap: gaps.find(([index]) => row === index)?.[1] ?? [],
  hurdle: hurdles.find(([index]) => row === index)?.[1] ?? [],
  spark: sparks.find(([index]) => row === index)?.[1],
}));
export const courseRows = course.length;
export const maxSparks = sparks.length;

export function runSpeed(distance) {
  const progress = Math.max(0, Math.min(1, distance / (courseRows * panelDepth)));
  return 430 + 525 * progress;
}

export function wallIndex(wall) {
  return ((wall % 4) + 4) % 4;
}
