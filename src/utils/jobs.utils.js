const axios = require('axios');

// Himalayas — free, no key, great remote tech jobs with salary
async function fetchHimalayasJobs(keyword) {
  const jobs = [];
  try {
    console.log(`  📡 Himalayas: "${keyword}"`);
    // Fetch multiple pages
    for (let offset = 0; offset < 40; offset += 20) {
      const res = await axios.get('https://himalayas.app/jobs/api', {
        params: { limit: 20, offset },
        timeout: 12000,
      });
      const results = res.data?.jobs || [];
      if (!results.length) break;

      // Filter by keyword
      const kw = keyword.toLowerCase();
      const filtered = results.filter(j => {
        const text = `${j.title} ${(j.companyName || '')} ${(j.categories || []).join(' ')}`.toLowerCase();
        return kw.split(' ').some(k => k.length > 3 && text.includes(k));
      });

      filtered.forEach(j => {
        jobs.push({
          external_id: `himalayas_${j.id || j.slug}`,
          title: j.title,
          company: j.companyName || 'Unknown',
          location: (j.locationRestrictions || ['Remote']).join(', '),
          salary: j.minSalary ? `$${j.minSalary/1000}k - $${j.maxSalary/1000}k` : 'Not disclosed',
          description: (j.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
          apply_url: j.applicationUrl || `https://himalayas.app/jobs/${j.slug}`,
          source: 'Himalayas',
          posted_at: j.publishedAt || new Date().toISOString(),
        });
      });
      await new Promise(r => setTimeout(r, 300));
    }
    console.log(`  ✅ Himalayas: ${jobs.length} matching jobs`);
  } catch (err) {
    console.error(`  ❌ Himalayas error: ${err.message}`);
  }
  return jobs;
}

// RemoteOK — free, no key, popular remote tech board
async function fetchRemoteOKJobs(tag) {
  const jobs = [];
  try {
    // RemoteOK uses tags like "node" "backend" "javascript"
    const cleanTag = tag.toLowerCase().replace(/[^a-z0-9]/g, '').replace('nodejs', 'node').replace('expressjs', 'express');
    console.log(`  📡 RemoteOK tag: "${cleanTag}"`);
    const res = await axios.get(`https://remoteok.com/api?tag=${cleanTag}`, {
      timeout: 12000,
      headers: { 'User-Agent': 'JobMatcherApp/1.0' }
    });

    const results = Array.isArray(res.data) ? res.data.slice(1) : []; // first item is metadata
    console.log(`  ✅ RemoteOK: ${results.length} jobs`);

    results.slice(0, 25).forEach(j => {
      if (!j.position) return;
      jobs.push({
        external_id: `remoteok_${j.id}`,
        title: j.position,
        company: j.company || 'Unknown',
        location: 'Remote',
        salary: j.salary || 'Not disclosed',
        description: (j.description || '').replace(/<[^>]*>/g, '').substring(0, 500),
        apply_url: j.url || j.apply_url || '',
        source: 'RemoteOK',
        posted_at: j.date || new Date().toISOString(),
      });
    });
  } catch (err) {
    console.error(`  ❌ RemoteOK error: ${err.message}`);
  }
  return jobs;
}

// Jobicy — free, no key, remote tech jobs
async function fetchJobicyJobs(keyword) {
  const jobs = [];
  try {
    console.log(`  📡 Jobicy: "${keyword}"`);
    const res = await axios.get('https://jobicy.com/api/v2/remote-jobs', {
      params: { count: 30, tag: keyword.split(' ')[0] },
      timeout: 12000,
    });

    const results = res.data?.jobs || [];
    console.log(`  ✅ Jobicy: ${results.length} jobs`);

    results.forEach(j => {
      jobs.push({
        external_id: `jobicy_${j.id}`,
        title: j.jobTitle,
        company: j.companyName || 'Unknown',
        location: j.jobGeo || 'Remote',
        salary: j.annualSalaryMin ? `$${j.annualSalaryMin/1000}k-$${j.annualSalaryMax/1000}k` : 'Not disclosed',
        description: (j.jobDescription || '').replace(/<[^>]*>/g, '').substring(0, 500),
        apply_url: j.url || '',
        source: 'Jobicy',
        posted_at: j.pubDate || new Date().toISOString(),
      });
    });
  } catch (err) {
    console.error(`  ❌ Jobicy error: ${err.message}`);
  }
  return jobs;
}

// Main function called by matcher
async function fetchJobsForProfile(profile) {
  const skills = Array.isArray(profile.skills) ? profile.skills : [];
  const primarySkill = skills[0] || 'nodejs';
  const secondSkill  = skills[1] || 'backend';

  console.log(`🔍 Fetching jobs for: ${profile.current_role}`);

  // Fetch from all 3 sources in parallel
  const [himalayasJobs, remoteOKJobs1, remoteOKJobs2, jobicyJobs] = await Promise.all([
    fetchHimalayasJobs('node backend'),
    fetchRemoteOKJobs(primarySkill),
    fetchRemoteOKJobs('backend'),
    fetchJobicyJobs(primarySkill),
  ]);

  // Deduplicate by external_id
  const allJobs = [];
  const seenIds = new Set();

  [...himalayasJobs, ...remoteOKJobs1, ...remoteOKJobs2, ...jobicyJobs].forEach(job => {
    if (!seenIds.has(job.external_id)) {
      seenIds.add(job.external_id);
      allJobs.push(job);
    }
  });

  console.log(`📦 Found ${allJobs.length} total unique jobs`);
  return allJobs;
}

module.exports = { fetchJobsForProfile };