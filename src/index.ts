import express from 'express';
import imageRoutes from './routes/images';

const app = express();
const port = 3000;

app.get('/', (_req, res) => {
  res.send(
    'Image Resize API is running. Placeholder mode: /api/images/placeholder?width=<w>&height=<h>&filename=<name>. Library mode: /api/images/library?filename=<name>&width=<w>&height=<h>'
  );
});

app.use('/api/images', imageRoutes);

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`Server started on http://localhost:${port}`);
  });
}

export default app;
