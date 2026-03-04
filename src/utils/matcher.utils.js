const { pool } = require('../config/db');
const { fetchJobsForProfile } = require('./jobs.utils');
const { scoreJobMatch } = require('./ai.utils');
const { sendDailyDigest } = require('./email.utils');

// Safely parse skills from DB — handles any format
function parseSkills(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  const str = String(value).trim();
  // Already JSON array
  if (str.startsWith('[')) {
    try { return JSON.parse(str); } catch {}
  }
  // Plain comma separated: "Node.js,Express,MySQL"
  return str.split(',').map(s => s.trim()).filter(Boolean);
}

// Save job to DB (skip duplicates)
async function saveJob(job) {
  try {
    const [result] = await pool.query(
      `INSERT IGNORE INTO jobs (external_id, title, company, location, salary, description, apply_url, source, posted_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [job.external_id, job.title, job.company, job.location, job.salary,
       job.description, job.apply_url, job.source, job.posted_at]
    );
    if (result.insertId) return result.insertId;
    const [rows] = await pool.query('SELECT id FROM jobs WHERE external_id = ?', [job.external_id]);
    return rows[0]?.id;
  } catch { return null; }
}

// Save application record
async function saveApplication(profileId, jobId, match) {
  try {
    await pool.query(
      `INSERT IGNORE INTO applications (profile_id, job_id, match_score, match_reason, missing_skills)
       VALUES (?, ?, ?, ?, ?)`,
      [profileId, jobId, match.score, match.reason,
       JSON.stringify(match.missing_skills || [])]
    );
  } catch {}
}

// Main matching engine — runs for one profile
async function runMatchingForProfile(profile) {
  console.log(`\n🚀 Running job matching for: ${profile.name} (${profile.email})`);

  // Always parse skills safely regardless of format
  profile.skills = parseSkills(profile.skills);
  console.log(`  Skills parsed: ${profile.skills.join(', ')}`);

  const rawJobs = await fetchJobsForProfile(profile);
  if (!rawJobs.length) { console.log('No jobs found.'); return []; }

  const matchedJobs = [];
  const MIN_SCORE = 60;

  for (let i = 0; i < Math.min(rawJobs.length, 30); i++) {
    const job = rawJobs[i];
    try {
      console.log(`  Scoring ${i + 1}/${Math.min(rawJobs.length, 30)}: ${job.title} @ ${job.company}`);
      const match = await scoreJobMatch(profile, job);

      if (match.score >= MIN_SCORE) {
        const jobId = await saveJob(job);
        if (jobId) {
          await saveApplication(profile.id, jobId, match);
          matchedJobs.push({ job, match });
        }
      }

      await new Promise(r => setTimeout(r, 300));
    } catch (err) {
      console.error(`  Error scoring job: ${err.message}`);
    }
  }

  matchedJobs.sort((a, b) => b.match.score - a.match.score);
  console.log(`✅ Found ${matchedJobs.length} matches above ${MIN_SCORE}%`);

  await sendDailyDigest(profile, matchedJobs);

  await pool.query(
    'INSERT INTO digests (profile_id, jobs_found, jobs_matched) VALUES (?, ?, ?)',
    [profile.id, rawJobs.length, matchedJobs.length]
  );

  return matchedJobs;
}

// Run for ALL profiles (called by cron)
async function runDailyMatchingForAll() {
  console.log('\n⏰ Daily job matching started...');
  const [profiles] = await pool.query('SELECT * FROM profiles');
  console.log(`Found ${profiles.length} profiles to process`);

  for (const profile of profiles) {
    profile.skills = parseSkills(profile.skills);
    profile.target_roles = parseSkills(profile.target_roles);
    await runMatchingForProfile(profile);
  }

  console.log('✅ Daily matching complete!');
}

module.exports = { runMatchingForProfile, runDailyMatchingForAll };