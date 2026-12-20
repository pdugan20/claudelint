import { AsyncLocalStorage } from 'async_hooks';
import { resolve } from 'path';

// A validator can run alongside others in the same process. Keep the paths each
// one reads separate, including lookups during discovery and missing files.
const inputs = new AsyncLocalStorage<(path: string) => void>();

export function withInputTracking<T>(observe: (path: string) => void, run: () => T): T {
  return inputs.run(observe, run);
}

export function trackInput(file: string): void {
  inputs.getStore()?.(resolve(file));
}
