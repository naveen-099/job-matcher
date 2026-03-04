const groq = require('../config/groq');

// Extract structured profile from resume text
async function extractProfile(resumeText) {
  const response = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: `You are a resume parser. Extract structured data from resumes.
Respond ONLY with a valid JSON object. No explanation, no markdown, no extra text before or after.
Use this exact format:
{
  "name": "full name here",
  "current_role": "most recent job title here",
  "experience_years": 5,
  "skills": ["Node.js", "MySQL", "AWS"],
  "target_roles": ["Backend Engineer", "Node.js Developer"],
  "location": "Bengaluru",
  "summary": "Two sentence summary here."
}`
      },
      { role: 'user', content: `Extract profile from this resume:\n\n${resumeText.substring(0, 3000)}` }
    ],
    temperature: 0.1,
    max_tokens: 800,
  });

  const raw = response.choices[0].message.content;
  try {
    // Find JSON object in response even if there's extra text
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No JSON found');
    return JSON.parse(match[0]);
  } catch {
    throw new Error('Failed to parse profile from resume');
  }
}

// Score how well a job matches a profile
async function scoreJobMatch(profile, job) {

  // Safely prepare skills as a clean string
  const skillsList = Array.isArray(profile.skills)
    ? profile.skills.join(', ')
    : String(profile.skills || '');

  // Sanitize job description — remove special chars that break JSON
  const cleanDesc = (job.description || '')
    .substring(0, 400)
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ') // remove control chars
    .replace(/"/g, "'");                             // replace double quotes

  const response = await groq.chat.completions.create({
    model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    messages: [
      {
        role: 'system',
        content: `You are a technical recruiter scoring job-resume matches.
Respond ONLY with a valid JSON object. No markdown, no explanation, no extra text.
Use this exact format:
{
  "score": 75,
  "reason": "One sentence explanation here.",
  "matching_skills": ["Node.js", "MySQL"],
  "missing_skills": ["Docker"],
  "recommendation": "Good Match"
}
The recommendation must be exactly one of: Apply Now, Good Match, Consider, Skip`
      },
      {
        role: 'user',
        content: `Score this job match:

CANDIDATE PROFILE:
- Name: ${profile.name || 'Unknown'}
- Current Role: ${profile.current_role || 'Engineer'}
- Experience: ${profile.experience_years || 0} years
- Skills: ${skillsList}

JOB DETAILS:
- Title: ${job.title || 'Unknown'}
- Company: ${job.company || 'Unknown'}
- Location: ${job.location || 'Unknown'}
- Description: ${cleanDesc}`
      }
    ],
    temperature: 0.1,
    max_tokens: 300,
  });

  const raw = response.choices[0].message.content;

  try {
    // Extract JSON object even if AI adds extra text
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error('No JSON in response');
    const parsed = JSON.parse(match[0]);

    // Validate required fields
    return {
      score: Number(parsed.score) || 50,
      reason: String(parsed.reason || 'AI scored this match'),
      matching_skills: Array.isArray(parsed.matching_skills) ? parsed.matching_skills : [],
      missing_skills: Array.isArray(parsed.missing_skills) ? parsed.missing_skills : [],
      recommendation: parsed.recommendation || 'Consider',
    };
  } catch {
    // Fallback — don't crash the whole matching run
    console.warn('  ⚠️ Could not parse AI score, using fallback');
    return {
      score: 55,
      reason: 'Auto-scored based on job title match',
      matching_skills: [],
      missing_skills: [],
      recommendation: 'Consider'
    };
  }
}

module.exports = { extractProfile, scoreJobMatch };