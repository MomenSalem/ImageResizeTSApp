import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const fullDir = path.resolve('src/images/full');
const resizedDir = path.resolve('src/images/resized');
const inFlightResizes = new Map<string, Promise<string>>();

export interface ResizeOptions {
  fit?: keyof sharp.FitEnum;
  quality?: number;
  grayscale?: boolean;
  blur?: number;
}

const createCacheKey = (filename: string, width: number, height: number, options: ResizeOptions): string => {
  const fit = options.fit ?? 'cover';
  const quality = options.quality ?? 80;
  const grayscale = options.grayscale ? 'g1' : 'g0';
  const blur = options.blur ?? 0;

  return `${filename}-${width}x${height}-fit_${fit}-q_${quality}-${grayscale}-b_${blur}.jpg`;
};

export const resizeImage = async (
  filename: string,
  width: number,
  height: number,
  options: ResizeOptions = {}
): Promise<string> => {
  fs.mkdirSync(resizedDir, { recursive: true });

  const inputPath = path.join(fullDir, `${filename}.jpg`);
  const outputFilename = createCacheKey(filename, width, height, options);
  const outputPath = path.join(resizedDir, outputFilename);

  if (fs.existsSync(outputPath)) {
    return outputPath;
  }

  const existingInFlightResize = inFlightResizes.get(outputPath);
  if (existingInFlightResize) {
    return existingInFlightResize;
  }

  const resizePromise = (async (): Promise<string> => {
    let pipeline = sharp(inputPath).resize(width, height, { fit: options.fit ?? 'cover' });

    if (options.grayscale) {
      pipeline = pipeline.grayscale();
    }

    if (options.blur !== undefined) {
      pipeline = pipeline.blur(options.blur);
    }

    await pipeline
      .jpeg({ quality: options.quality ?? 80 })
      .toFile(outputPath);

    return outputPath;
  })();

  inFlightResizes.set(outputPath, resizePromise);

  try {
    return await resizePromise;
  } finally {
    inFlightResizes.delete(outputPath);
  }
};
