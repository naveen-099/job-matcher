const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

function getScoreColor(score) {
  if (score >= 85) return '#10b981';
  if (score >= 70) return '#3b82f6';
  if (score >= 55) return '#f59e0b';
  return '#ef4444';
}

function getRecommendationEmoji(rec) {
  const map = { 'Apply Now': '🔥', 'Good Match': '✅', 'Consider': '⚠️', 'Skip': '❌' };
  return map[rec] || '📋';
}

function buildEmailHTML(profile, matchedJobs) {
  const topJobs = matchedJobs.slice(0, 10);
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  const jobCards = topJobs.map(item => {
    const { job, match } = item;
    const color = getScoreColor(match.score);
    const emoji = getRecommendationEmoji(match.recommendation);
    const matchingSkills = (match.matching_skills || []).slice(0, 4).map(s => `<span style="background:#1a2e4a;color:#3b82f6;padding:2px 8px;border-radius:10px;font-size:11px;margin:2px;">${s}</span>`).join('');
    const missingSkills = (match.missing_skills || []).slice(0, 3).map(s => `<span style="background:#2a1a1a;color:#ef4444;padding:2px 8px;border-radius:10px;font-size:11px;margin:2px;">${s}</span>`).join('');

    return `
    <div style="background:#0e1526;border:1px solid #1c2840;border-radius:14px;padding:20px;margin-bottom:16px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;">
        <div>
          <div style="font-size:16px;font-weight:700;color:#f0f4ff;margin-bottom:3px;">${job.title}</div>
          <div style="color:#8899bb;font-size:13px;">🏢 ${job.company} · 📍 ${job.location}</div>
        </div>
        <div style="text-align:center;background:${color}22;border:1px solid ${color}44;border-radius:12px;padding:8px 14px;min-width:70px;">
          <div style="font-size:22px;font-weight:800;color:${color};">${match.score}</div>
          <div style="font-size:10px;color:${color};opacity:0.8;">% match</div>
        </div>
      </div>
      <div style="color:#8899bb;font-size:13px;margin-bottom:10px;line-height:1.5;">${match.reason}</div>
      ${matchingSkills ? `<div style="margin-bottom:6px;"><span style="color:#8899bb;font-size:11px;">✓ Matching: </span>${matchingSkills}</div>` : ''}
      ${missingSkills ? `<div style="margin-bottom:12px;"><span style="color:#8899bb;font-size:11px;">✕ Missing: </span>${missingSkills}</div>` : ''}
      <div style="display:flex;align-items:center;justify-content:space-between;">
        <span style="color:#8899bb;font-size:12px;">💰 ${job.salary} · 🔗 ${job.source}</span>
        <a href="${job.apply_url}" style="background:linear-gradient(135deg,#3b82f6,#06b6d4);color:white;padding:8px 18px;border-radius:20px;text-decoration:none;font-size:13px;font-weight:600;">${emoji} ${match.recommendation}</a>
      </div>
    </div>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#080d1a;font-family:'DM Sans',Arial,sans-serif;">
  <div style="max-width:640px;margin:0 auto;padding:24px 16px;">

    <!-- Header -->
    <div style="text-align:center;padding:32px 0 24px;">
      <div style="display:inline-block;background:linear-gradient(135deg,#3b82f6,#06b6d4);border-radius:14px;padding:12px 20px;margin-bottom:16px;">
        <span style="font-size:28px;">🧠</span>
      </div>
      <h1 style="color:#f0f4ff;font-size:24px;font-weight:800;margin:0 0 6px;letter-spacing:-0.5px;">Your Daily Job Digest</h1>
      <p style="color:#8899bb;font-size:14px;margin:0;">${date}</p>
    </div>

    <!-- Stats bar -->
    <div style="background:#0e1526;border:1px solid #1c2840;border-radius:14px;padding:20px;margin-bottom:24px;display:flex;justify-content:space-around;text-align:center;">
      <div>
        <div style="font-size:28px;font-weight:800;color:#3b82f6;">${matchedJobs.length}</div>
        <div style="color:#8899bb;font-size:12px;">Jobs Matched</div>
      </div>
      <div style="border-left:1px solid #1c2840;padding-left:20px;">
        <div style="font-size:28px;font-weight:800;color:#10b981;">${matchedJobs.filter(j => j.match.score >= 80).length}</div>
        <div style="color:#8899bb;font-size:12px;">Strong Matches</div>
      </div>
      <div style="border-left:1px solid #1c2840;padding-left:20px;">
        <div style="font-size:28px;font-weight:800;color:#f59e0b;">${matchedJobs[0]?.match.score || 0}%</div>
        <div style="color:#8899bb;font-size:12px;">Best Match</div>
      </div>
    </div>

    <!-- Greeting -->
    <div style="background:linear-gradient(135deg,rgba(59,130,246,0.08),rgba(6,182,212,0.08));border:1px solid rgba(59,130,246,0.15);border-radius:14px;padding:16px 20px;margin-bottom:24px;">
      <p style="color:#f0f4ff;font-size:14px;margin:0;line-height:1.7;">
        👋 Hey <strong>${profile.name || 'there'}</strong>! Here are today's top job matches for your profile as a <strong>${profile.current_role}</strong> with ${profile.experience_years}+ years of experience. I found <strong>${matchedJobs.length} matching roles</strong> — here are the best ones:
      </p>
    </div>

    <!-- Job Cards -->
    <h2 style="color:#f0f4ff;font-size:16px;font-weight:700;margin:0 0 16px;">🎯 Top Matching Jobs</h2>
    ${jobCards}

    <!-- Footer -->
    <div style="text-align:center;padding:24px 0;border-top:1px solid #1c2840;margin-top:8px;">
      <p style="color:#3d5070;font-size:12px;margin:0;">Built with ❤️ by Naveen M · AI Job Matcher</p>
      <p style="color:#3d5070;font-size:11px;margin:6px 0 0;">This digest is sent daily at 8:00 AM. Scores are AI-generated estimates.</p>
    </div>
  </div>
</body>
</html>`;
}

async function sendDailyDigest(profile, matchedJobs) {
  if (!matchedJobs || matchedJobs.length === 0) {
    console.log('No jobs to email.');
    return;
  }

  const topScore = matchedJobs[0]?.match.score || 0;
  const strongCount = matchedJobs.filter(j => j.match.score >= 80).length;

  const subject = strongCount > 0
    ? `🔥 ${strongCount} strong job matches found today! (Best: ${topScore}% match)`
    : `📋 ${matchedJobs.length} job matches found for you today`;

  await transporter.sendMail({
    from: `"AI Job Matcher 🧠" <${process.env.GMAIL_USER}>`,
    to: profile.email,
    subject,
    html: buildEmailHTML(profile, matchedJobs),
  });

  console.log(`✅ Email sent to ${profile.email}`);
}

module.exports = { sendDailyDigest };
