import express from 'express';
import {
  analyzeProfile,
  getAllProfiles,
  getProfileByUsername,
  deleteProfile,
} from '../controllers/profileController.js';

const router = express.Router();
// POST /api/profile/analyze/:username -> fetch from GitHub + store insights
router.post('/analyze/:username', analyzeProfile);

// GET /api/profile -> list all analyzed profiles
router.get('/', getAllProfiles);

// GET /api/profile/:username -> single stored profile
router.get('/:username', getProfileByUsername);

// DELETE /api/profile/:username -> remove a stored profile
router.delete('/:username', deleteProfile);

export default router;
