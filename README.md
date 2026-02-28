# Image Resize API (TypeScript)

A TypeScript API built with Express and Sharp that supports two use cases:

1. **Placeholder mode** for rapid frontend prototyping using URL size params.
2. **Library mode** for serving cached, properly scaled images from stored originals.

## Setup

1. Install dependencies:
   npm install

2. Add source images to:
   src/images/full

   Example:
   src/images/full/fjord.jpg

3. Run in development:
   npm run dev

4. Call endpoints:
   - Placeholder: `http://localhost:3000/api/images/placeholder?width=300&height=300&filename=fjord`
   - Library: `http://localhost:3000/api/images/library?filename=fjord&width=300&height=300`

## Endpoints

### GET /api/images
Returns available endpoint examples.

### GET /api/images/placeholder
Use this for quick design/dev placeholders.

Required query params:
- `width` (positive integer)
- `height` (positive integer)

Optional query params:
- `filename` (default: `fjord`)
- `grayscale` (`true|false`)
- `blur` (integer 1-100)

Example:
`/api/images/placeholder?width=500&height=300&filename=fjord&grayscale=true&blur=2`

### GET /api/images/library
Use this as an image-serving library with cached resized outputs.

Required query params:
- `filename`
- `width` (positive integer)
- `height` (positive integer)

Optional query params:
- `fit` (`cover|contain|fill|inside|outside`)
- `quality` (integer 1-100)

Example:
`/api/images/library?filename=fjord&width=800&height=450&fit=contain&quality=85`

## Caching behavior

Generated images are stored in `src/images/resized` and reused for identical transformations.

## Scripts

- npm run dev: Start in development mode
- npm run build: Compile TypeScript
- npm start: Run compiled app
