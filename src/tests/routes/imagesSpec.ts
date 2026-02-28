import request from 'supertest';
import fs from 'node:fs';
import path from 'node:path';
import app from '../../index';

describe('Images API Endpoints', () => {
  it('GET /api/images returns endpoint metadata', async () => {
    const response = await request(app).get('/api/images');

    expect(response.status).toBe(200);
    expect(response.body.endpoints).toBeDefined();
    expect(response.body.endpoints.resize).toContain('/api/images?filename=');
  });

  it('GET /api/images returns resized image with valid query params', async () => {
    const response = await request(app)
      .get('/api/images')
      .query({ filename: 'fjord', width: 200, height: 200 });

    expect(response.status).toBe(200);
    expect(response.header['content-type']).toContain('image/jpeg');
  });

  it('GET /api/images returns 400 with invalid params', async () => {
    const response = await request(app)
      .get('/api/images')
      .query({ filename: 'fjord', width: -1, height: 200 });

    expect(response.status).toBe(400);
  });

  it('GET /api/images returns 400 with invalid filename characters', async () => {
    const response = await request(app)
      .get('/api/images')
      .query({ filename: '../fjord', width: 200, height: 200 });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Invalid filename');
  });

  it('GET /api/images returns 400 when dimensions are too large', async () => {
    const response = await request(app)
      .get('/api/images')
      .query({ filename: 'fjord', width: 6000, height: 200 });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Invalid dimensions');
  });

  it('GET /api/images/library returns 404 when image is missing', async () => {
    const response = await request(app)
      .get('/api/images/library')
      .query({ filename: 'missing-image', width: 200, height: 200 });

    expect(response.status).toBe(404);
  });

  it('GET /api/images/placeholder returns 400 with invalid grayscale value', async () => {
    const response = await request(app)
      .get('/api/images/placeholder')
      .query({ filename: 'fjord', width: 200, height: 200, grayscale: 'maybe' });

    expect(response.status).toBe(400);
    expect(response.body.error).toContain('Invalid grayscale');
  });

  it('GET /api/images reuses cached image on repeated requests', async () => {
    const query = { filename: 'fjord', width: 211, height: 211 };
    const cachedPath = path.resolve('src/images/resized/fjord-211x211-fit_cover-q_80-g0-b_0.jpg');

    if (fs.existsSync(cachedPath)) {
      fs.unlinkSync(cachedPath);
    }

    const firstResponse = await request(app).get('/api/images').query(query);
    expect(firstResponse.status).toBe(200);
    expect(fs.existsSync(cachedPath)).toBeTrue();

    const firstMtime = fs.statSync(cachedPath).mtimeMs;

    await new Promise((resolve) => setTimeout(resolve, 20));

    const secondResponse = await request(app).get('/api/images').query(query);
    expect(secondResponse.status).toBe(200);

    const secondMtime = fs.statSync(cachedPath).mtimeMs;
    expect(secondMtime).toEqual(firstMtime);
  });
});
