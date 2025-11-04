const { createQueue } = require('./in-memory-queue');

const QUEUE_NAME = process.env.QUEUE_NAME || 'job-import-queue';
let queue;

async function initQueue() {
  if (!queue) {
    queue = createQueue(QUEUE_NAME);
    console.log('In-memory queue initialized successfully');
  }
  return queue;
}

// Initialize queue on startup
initQueue();

module.exports = { queue, initQueue };
