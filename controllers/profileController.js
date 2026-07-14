import { pool } from '../config/db.js';
import { githubService } from '../services/githubService.js';

/**
 * POST /api/profile/analyze/:username
 * Fetches a GitHub user's public profile + repos, computes insights,
 * and upserts the result into MySQL.
 */
const analyzeProfile = async (req, res) => {
  const { username } = req.params;

  if (!username || !username.trim()) {
    return res.status(400).json({ success: false, message: 'Username is required' });
  }

  try {
    const insights = await githubService.analyzeUser(username.trim());

    const columns = Object.keys(insights);
    const values = Object.values(insights);
    const placeholders = columns.map(() => '?').join(', ');
    const updateClause = columns
      .filter((c) => c !== 'github_id') // don't need to re-update the unique key
      .map((c) => `${c} = VALUES(${c})`)
      .join(', ');

    const sql = `
      INSERT INTO profiles (${columns.join(', ')})
      VALUES (${placeholders})
      ON DUPLICATE KEY UPDATE ${updateClause}, last_refreshed_at = CURRENT_TIMESTAMP
    `;

    await pool.query(sql, values);

    const [rows] = await pool.query('SELECT * FROM profiles WHERE username = ?', [insights.username]);

    return res.status(200).json({
      success: true,
      message: `Profile for "${insights.username}" analyzed and stored successfully.`,
      data: rows[0],
    });
  } catch (err) {
    return handleError(res, err);
  }
}

/**
 * GET /api/profile
 * Returns the list of all previously analyzed profiles.
 * Supports optional query params: ?sortBy=followers&order=desc&limit=20&page=1
 */
const getAllProfiles = async (req, res) => {
  try {
    const allowedSortFields = [
      'followers', 'following', 'public_repos', 'total_stars',
      'activity_score', 'analyzed_at', 'username',
    ];
    const sortBy = allowedSortFields.includes(req.query.sortBy) ? req.query.sortBy : 'analyzed_at';
    const order = req.query.order?.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const limit = Math.min(parseInt(req.query.limit, 10) || 50, 100);
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const offset = (page - 1) * limit;

    const [rows] = await pool.query(
      `SELECT * FROM profiles ORDER BY ${sortBy} ${order} LIMIT ? OFFSET ?`,
      [limit, offset]
    );
    const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM profiles');

    return res.status(200).json({
      success: true,
      count: rows.length,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      data: rows,
    });
  } catch (err) {
    return handleError(res, err);
  }
}

/**
 * GET /api/profile/:username
 * Returns stored analysis data for a single profile.
 */
const getProfileByUsername = async (req, res) => {
  const { username } = req.params;
  try {
    const [rows] = await pool.query('SELECT * FROM profiles WHERE username = ?', [username]);

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: `No stored analysis found for "${username}". POST /api/profile/analyze/${username} first.`,
      });
    }

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    return handleError(res, err);
  }
}

/**
 * DELETE /api/profile/:username
 * Removes a stored profile (bonus/utility endpoint).
 */
const deleteProfile = async (req, res) => {
  const { username } = req.params;
  try {
    const [result] = await pool.query('DELETE FROM profiles WHERE username = ?', [username]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: `No profile found for "${username}"` });
    }
    return res.status(200).json({ success: true, message: `Profile "${username}" deleted.` });
  } catch (err) {
    return handleError(res, err);
  }
}

function handleError(res, err) {
  if (err.name === 'GitHubNotFoundError') {
    return res.status(404).json({ success: false, message: err.message });
  }
  if (err.name === 'GitHubRateLimitError') {
    return res.status(429).json({ success: false, message: err.message });
  }
  console.error('Unhandled error:', err);
  return res.status(500).json({ success: false, message: 'Internal server error', error: err.message });
}

export {
  analyzeProfile,
  getAllProfiles,
  getProfileByUsername,
  deleteProfile,
};
