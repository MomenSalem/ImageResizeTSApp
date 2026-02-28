import fs from 'node:fs';
import path from 'node:path';
import { resizeImage } from '../../utils/imageResizer';

describe('Image Resizer Utility', () => {
  it('creates a resized jpg image and returns its path', async () => {
    const outputPath = await resizeImage('fjord', 123, 123);

    expect(outputPath.endsWith('.jpg')).toBeTrue();
    expect(fs.existsSync(outputPath)).toBeTrue();
  });

  it('returns a cached image path for repeated requests', async () => {
    const firstPath = await resizeImage('fjord', 124, 124);
    const secondPath = await resizeImage('fjord', 124, 124);

    expect(secondPath).toEqual(firstPath);
    expect(fs.existsSync(path.resolve(secondPath))).toBeTrue();
  });

  it('reuses one in-flight resize for concurrent identical requests', async () => {
    const [firstPath, secondPath] = await Promise.all([
      resizeImage('fjord', 125, 125),
      resizeImage('fjord', 125, 125)
    ]);

    expect(firstPath).toEqual(secondPath);
    expect(fs.existsSync(path.resolve(firstPath))).toBeTrue();
  });
});
