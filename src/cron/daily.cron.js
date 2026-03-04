const cron = require('node-cron');
const { runDailyMatchingForAll } = require('../utils/matcher.utils');

function startCron() {
  const schedule = process.env.CRON_SCHEDULE || '0 8 * * *';

  console.log(`⏰ Cron scheduler started — runs at: ${schedule}`);

  cron.schedule(schedule, async () => {
    console.log(`\n🕐 [${new Date().toLocaleString()}] Running daily job matching...`);
    try {
      await runDailyMatchingForAll();
    } catch (err) {
      console.error('Cron job failed:', err.message);
    }
  }, {
    timezone: 'Asia/Kolkata' // IST timezone
  });
}

module.exports = { startCron };
