const axios = require('axios');
const xml2js = require('xml2js');
const Job = require('../models/job');
const ImportLog = require('../models/importLog');
const { queue } = require('../queue/queue');

const QUEUE_NAME = process.env.QUEUE_NAME || 'job-import-queue';

const DEFAULT_FEEDS = [
  'https://jobicy.com/?feed=job_feed',
  'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
  'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
  'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
  'https://jobicy.com/?feed=job_feed&job_categories=data-science',
  'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
  'https://jobicy.com/?feed=job_feed&job_categories=business',
  'https://jobicy.com/?feed=job_feed&job_categories=management',
  'https://www.higheredjobs.com/rss/articleFeed.cfm'
];

// If USE_MOCK_FEEDS env var is true, point to local mock feed endpoints for testing.
const feeds = (process.env.USE_MOCK_FEEDS === 'true')
  ? [(process.env.MOCK_BASE_URL || 'http://localhost:4000') + '/mock/feed1', (process.env.MOCK_BASE_URL || 'http://localhost:4000') + '/mock/feed2']
  : (process.env.FEEDS ? process.env.FEEDS.split(',') : DEFAULT_FEEDS);

async function xmlToJson(xml) {
  return xml2js.parseStringPromise(xml, { explicitArray: false });
}

async function runOnce() {
  const overall = { totalFetched: 0, queued: 0, failed: 0 };
  for (const url of feeds) {
    const importLog = new ImportLog({ fileName: url, sourceUrl: url });
    let totalFetched = 0;
    const failedJobs = [];
    try {
      const res = await axios.get(url, { timeout: 15000 });
      const json = await xmlToJson(res.data);
      // Note: feeds have different shapes; here we try to extract item entries generically
      const items = (json.rss && json.rss.channel && json.rss.channel.item) || (json.feed && json.feed.entry) || [];
      let arr = Array.isArray(items) ? items : [items];
      arr = arr.filter(Boolean);
      totalFetched = arr.length;
      overall.totalFetched += totalFetched;
      // enqueue each job for worker processing and attach importLogId so worker updates counters
      for (const item of arr) {
        // job retry settings
        const attempts = parseInt(process.env.JOB_ATTEMPTS || '3', 10);
        const backoffDelay = parseInt(process.env.JOB_BACKOFF_DELAY || '1000', 10);
        if (queue) {
          try {
            await queue.add('import-job', { item, source: url, importLogId: importLog._id }, {
              removeOnComplete: true,
              removeOnFail: false,
              attempts,
              backoff: {
                type: 'exponential',
                delay: backoffDelay
              }
            });
          } catch (e) {
            console.warn('Failed to enqueue job; recording as failed', e && e.message);
            failedJobs.push({ job: item, reason: `enqueue error ${e.message}` });
          }
        } else {
          // queue not available, record failure
          failedJobs.push({ job: item, reason: 'enqueue skipped; queue unavailable' });
        }
      }
    } catch (err) {
      console.error('Feed fetch error', url, err.message);
      failedJobs.push({ job: null, reason: `fetch error ${err.message}` });
    }

    importLog.totalFetched = totalFetched;
    importLog.failedJobs = failedJobs;
    await importLog.save();
    overall.queued += totalFetched;
    overall.failed += failedJobs.length;
  }

  return overall;
}

module.exports = { runOnce };
