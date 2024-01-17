export const toBTC = (value: number): number => {
  return value / 100_000_000;
};

export const toSats = (value: number): number => {
  return value * 100_000_000;
};