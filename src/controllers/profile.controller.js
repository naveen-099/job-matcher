const { pool } = require('../config/db');
const { extractTextFromPDF } = require('../utils/pdf.utils');
const { extractProfile } = require('../utils/ai.utils');
const { runMatchingForProfile } = require('../utils/matcher.utils');

// Safely parse JSON — returns fallback if parsing fails
function safeJSON(value, fallback = []) {
  if (!value) return fallback;
  if (Array.isArray(value)) return value; // already parsed
  try {
    const parsed = JSON.parse(value);
    return parsed;
  } catch {
    // If it's a plain comma-separated string like "Node.js,Express"
    if (typeof value === 'string' && value.includes(',')) {
      return value.split(',').map(s => s.trim()).filter(Boolean);
    }
    return fallback;
  }
}

// POST /api/profile/upload
async function uploadResume(req, res) {
  const { email } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'Email is required' });
  if (!req.file) return res.status(400).json({ success: false, message: 'PDF file required' });

  try {
    const resumeText = await extractTextFromPDF(req.file.path);
    if (!resumeText || resumeText.length < 100)
      return res.status(400).json({ success: false, message: 'Could not read PDF' });

    console.log('Extracting profile with AI...');
    const aiProfile = await extractProfile(resumeText);

    // Always store skills as proper JSON string
    const skillsJSON = JSON.stringify(Array.isArray(aiProfile.skills) ? aiProfile.skills : []);
    const rolesJSON  = JSON.stringify(Array.isArray(aiProfile.target_roles) ? aiProfile.target_roles : []);

    const [existing] = await pool.query('SELECT id FROM profiles WHERE email = ?', [email]);

    let profileId;
    if (existing.length > 0) {
      profileId = existing[0].id;
      await pool.query(
        `UPDATE profiles SET name=?, current_role=?, experience=?, skills=?, target_roles=?, location=?, resume_text=? WHERE id=?`,
        [aiProfile.name, aiProfile.current_role, aiProfile.experience_years,
          skillsJSON, rolesJSON, aiProfile.location, resumeText, profileId]
      );
    } else {
      const [result] = await pool.query(
        `INSERT INTO profiles (email, name, current_role, experience, skills, target_roles, location, resume_text)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [email, aiProfile.name, aiProfile.current_role, aiProfile.experience_years,
          skillsJSON, rolesJSON, aiProfile.location, resumeText]
      );
      profileId = result.insertId;
    }

    const profile = { id: profileId, email, ...aiProfile };

    res.json({
      success: true,
      message: 'Resume uploaded! Running job matching in background...',
      profile: {
        name: aiProfile.name,
        current_role: aiProfile.current_role,
        experience_years: aiProfile.experience_years,
        skills: aiProfile.skills,
        location: aiProfile.location,
      }
    });

    runMatchingForProfile(profile).catch(err => console.error('Matching error:', err.message));

  } catch (err) {
    console.error(err);
    return res.status(500).json({ success: false, message: err.message });
  }
}

// GET /api/profile/:email/matches
async function getMatches(req, res) {
  const { email } = req.params;
  try {
    const [profiles] = await pool.query('SELECT * FROM profiles WHERE email = ?', [email]);
    if (!profiles.length) return res.status(404).json({ success: false, message: 'Profile not found' });

    const profile = profiles[0];

    const [applications] = await pool.query(
      `SELECT a.*, j.title, j.company, j.location, j.salary, j.apply_url, j.source, j.posted_at
       FROM applications a
       JOIN jobs j ON a.job_id = j.id
       WHERE a.profile_id = ?
       ORDER BY a.match_score DESC, a.created_at DESC
       LIMIT 50`,
      [profile.id]
    );

    return res.json({
      success: true,
      profile: {
        name: profile.name,
        current_role: profile.current_role,
        experience: profile.experience,
        skills: safeJSON(profile.skills, []),
      },
      total: applications.length,
      matches: applications
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// PATCH /api/profile/:email/matches/:applicationId/status
async function updateStatus(req, res) {
  const { applicationId } = req.params;
  const { status } = req.body;
  const validStatuses = ['matched', 'viewed', 'applied', 'interview', 'rejected', 'offer'];

  if (!validStatuses.includes(status))
    return res.status(400).json({ success: false, message: 'Invalid status' });

  try {
    await pool.query(
      `UPDATE applications SET status = ?, applied_at = ${status === 'applied' ? 'NOW()' : 'applied_at'} WHERE id = ?`,
      [status, applicationId]
    );
    return res.json({ success: true, message: 'Status updated' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

// POST /api/profile/:email/run-now
async function runNow(req, res) {
  const { email } = req.params;
  try {
    const [profiles] = await pool.query('SELECT * FROM profiles WHERE email = ?', [email]);
    if (!profiles.length) return res.status(404).json({ success: false, message: 'Profile not found' });

    const profile = profiles[0];

    // Safely parse skills — handles both JSON array and plain string
    profile.skills       = safeJSON(profile.skills, []);
    profile.target_roles = safeJSON(profile.target_roles, []);

    console.log(`▶ Running now for: ${email}`);
    console.log(`  Skills: ${profile.skills.join(', ')}`);

    res.json({ success: true, message: 'Job matching started! Check your email in ~2 minutes.' });

    runMatchingForProfile(profile).catch(err => console.error('Matching error:', err.message));
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
}

module.exports = { uploadResume, getMatches, updateStatus, runNow };