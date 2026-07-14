import express from 'express';
import cors from 'cors';
import profileRoutes from './routes/profileRoutes.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }))

// Simple request logger
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} | ${req.method} ${req.originalUrl}`);
  next();
});

// Health check
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'GitHub Profile Analyzer API is running 🚀',
    endpoints: {
      analyze: 'POST /api/profile/analyze/:username',
      listAll: 'GET /api/profile',
      getOne: 'GET /api/profile/:username',
      delete: 'DELETE /api/profile/:username',
    },
  });
})

app.use('/api/profile', profileRoutes);


app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Global error handler (fallback)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Something went wrong', error: err.message });
});

export default app;
