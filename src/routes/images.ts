import { Response, Router } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { resizeImage, ResizeOptions } from '../utils/imageResizer';

const router = Router();
const allowedFits: ResizeOptions['fit'][] = ['cover', 'contain', 'fill', 'inside', 'outside'];
const maxDimension = 5000;
const isValidFilename = (value: string): boolean => /^[a-zA-Z0-9_-]+$/.test(value);

const readPositiveInt = (value: unknown): number | null => {
  const parsedValue = Number(value);
  if (!Number.isInteger(parsedValue) || parsedValue <= 0) {
    return null;
  }

  return parsedValue;
};

const readOptionalPositiveInt = (value: unknown): number | undefined => {
  if (value === undefined) {
    return undefined;
  }

  const parsed = readPositiveInt(value);
  return parsed === null ? undefined : parsed;
};

const readBoolean = (value: unknown): boolean | null | undefined => {
  if (value === undefined) {
    return undefined;
  }

  const normalized = String(value).toLowerCase();
  if (normalized === 'true' || normalized === '1') {
    return true;
  }

  if (normalized === 'false' || normalized === '0') {
    return false;
  }

  return null;
};

const readFit = (value: unknown): ResizeOptions['fit'] | undefined => {
  if (value === undefined) {
    return undefined;
  }

  const normalized = String(value).toLowerCase() as ResizeOptions['fit'];
  if (allowedFits.includes(normalized)) {
    return normalized;
  }

  return undefined;
};

const sendResizedImage = async (
  filename: string,
  width: number,
  height: number,
  options: ResizeOptions,
  res: Response
) => {
  const outputPath = await resizeImage(filename, width, height, options);
  return res.sendFile(outputPath);
};

router.get('/library', async (req, res) => {
  try {
    const filename = req.query.filename as string;
    const width = readPositiveInt(req.query.width);
    const height = readPositiveInt(req.query.height);
    const fit = readFit(req.query.fit);
    const quality = readOptionalPositiveInt(req.query.quality);

    if (!filename || width === null || height === null) {
      return res.status(400).json({
        error: 'Missing or invalid query parameters. Use filename, width, and height with positive numbers.'
      });
    }

    if (!isValidFilename(filename)) {
      return res.status(400).json({
        error: 'Invalid filename. Use only letters, numbers, hyphen, and underscore.'
      });
    }

    if (width > maxDimension || height > maxDimension) {
      return res.status(400).json({
        error: `Invalid dimensions. Width and height must be less than or equal to ${maxDimension}.`
      });
    }

    if (req.query.quality !== undefined && quality === undefined) {
      return res.status(400).json({
        error: 'Invalid quality. Use an integer between 1 and 100.'
      });
    }

    if (quality !== undefined && (quality < 1 || quality > 100)) {
      return res.status(400).json({
        error: 'Invalid quality. Use an integer between 1 and 100.'
      });
    }

    if (req.query.fit !== undefined && fit === undefined) {
      return res.status(400).json({
        error: 'Invalid fit. Use one of: cover, contain, fill, inside, outside.'
      });
    }

    const fullImagePath = path.resolve('src/images/full', `${filename}.jpg`);

    if (!fs.existsSync(fullImagePath)) {
      return res.status(404).json({
        error: `Image not found: ${filename}.jpg in src/images/full`
      });
    }

    return await sendResizedImage(
      filename,
      width,
      height,
      {
        fit,
        quality
      },
      res
    );
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to process image.',
      details: (error as Error).message
    });
  }
});

router.get('/placeholder', async (req, res) => {
  try {
    const width = readPositiveInt(req.query.width);
    const height = readPositiveInt(req.query.height);
    const grayscale = readBoolean(req.query.grayscale);
    const blur = readOptionalPositiveInt(req.query.blur);
    const filename = (req.query.filename as string) || 'fjord';

    if (width === null || height === null) {
      return res.status(400).json({
        error: 'Missing or invalid query parameters. Use width and height with positive integers.'
      });
    }

    if (!isValidFilename(filename)) {
      return res.status(400).json({
        error: 'Invalid filename. Use only letters, numbers, hyphen, and underscore.'
      });
    }

    if (width > maxDimension || height > maxDimension) {
      return res.status(400).json({
        error: `Invalid dimensions. Width and height must be less than or equal to ${maxDimension}.`
      });
    }

    if (req.query.grayscale !== undefined && grayscale === null) {
      return res.status(400).json({
        error: 'Invalid grayscale. Use true, false, 1, or 0.'
      });
    }

    if (req.query.blur !== undefined && blur === undefined) {
      return res.status(400).json({
        error: 'Invalid blur. Use an integer between 1 and 100.'
      });
    }

    if (blur !== undefined && (blur < 1 || blur > 100)) {
      return res.status(400).json({
        error: 'Invalid blur. Use an integer between 1 and 100.'
      });
    }

    const fullImagePath = path.resolve('src/images/full', `${filename}.jpg`);

    if (!fs.existsSync(fullImagePath)) {
      return res.status(404).json({
        error: `Image not found: ${filename}.jpg in src/images/full`
      });
    }

    return await sendResizedImage(
      filename,
      width,
      height,
      {
        fit: 'cover',
        grayscale: grayscale === null ? undefined : grayscale,
        blur
      },
      res
    );
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to process image.',
      details: (error as Error).message
    });
  }
});

router.get('/', async (req, res) => {
  try {
    const filename = req.query.filename as string | undefined;
    const width = readPositiveInt(req.query.width);
    const height = readPositiveInt(req.query.height);

    if (!filename && req.query.width === undefined && req.query.height === undefined) {
      return res.json({
        endpoints: {
          resize: '/api/images?filename=fjord&width=300&height=300',
          placeholder: '/api/images/placeholder?width=300&height=300&filename=fjord&grayscale=true&blur=2',
          library: '/api/images/library?filename=fjord&width=300&height=300&fit=cover&quality=80'
        }
      });
    }

    if (!filename || width === null || height === null) {
      return res.status(400).json({
        error: 'Missing or invalid query parameters. Use filename, width, and height with positive numbers.'
      });
    }

    if (!isValidFilename(filename)) {
      return res.status(400).json({
        error: 'Invalid filename. Use only letters, numbers, hyphen, and underscore.'
      });
    }

    if (width > maxDimension || height > maxDimension) {
      return res.status(400).json({
        error: `Invalid dimensions. Width and height must be less than or equal to ${maxDimension}.`
      });
    }

    const fullImagePath = path.resolve('src/images/full', `${filename}.jpg`);

    if (!fs.existsSync(fullImagePath)) {
      return res.status(404).json({
        error: `Image not found: ${filename}.jpg in src/images/full`
      });
    }

    return await sendResizedImage(
      filename,
      width,
      height,
      {
        fit: 'cover'
      },
      res
    );
  } catch (error) {
    return res.status(500).json({
      error: 'Failed to process image.',
      details: (error as Error).message
    });
  }
});

export default router;
