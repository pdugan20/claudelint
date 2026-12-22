// Plain chalk for every test (aliased in vitest.config.mts), so output has no color codes
const chalk = {
  red: (str: string) => str,
  yellow: (str: string) => str,
  green: (str: string) => str,
  blue: (str: string) => str,
  gray: (str: string) => str,
  bold: (str: string) => str,
  dim: (str: string) => str,
};

export default chalk;
