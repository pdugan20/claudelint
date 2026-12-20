import { join } from 'path';
import { tmpdir } from 'os';
import { indexNestedPackages } from '../../src/utils/workspace/detector';

it('groups nested packages by ancestor without mixing similarly named siblings', () => {
  const app = join(tmpdir(), 'app');
  const other = join(tmpdir(), 'app-tools');
  const child = join(app, 'src', 'docs');
  const grandchild = join(child, 'examples');
  const result = indexNestedPackages([app, other, child, grandchild]);
  expect(result.get(app)).toEqual([child, grandchild]);
  expect(result.get(child)).toEqual([grandchild]);
  expect(result.get(other)).toEqual([]);
  expect(result.get(grandchild)).toEqual([]);
});
