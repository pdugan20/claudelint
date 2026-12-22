// Silent ora for every test (aliased in vitest.config.mts), so output has no spinner
const oraMock = {
  start: vi.fn().mockReturnThis(),
  stop: vi.fn().mockReturnThis(),
  succeed: vi.fn().mockReturnThis(),
  fail: vi.fn().mockReturnThis(),
  warn: vi.fn().mockReturnThis(),
  info: vi.fn().mockReturnThis(),
  text: '',
};

const ora = vi.fn(() => oraMock);

export default ora;
export type Ora = typeof oraMock;
