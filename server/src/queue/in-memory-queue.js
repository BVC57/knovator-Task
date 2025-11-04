// Simple in-memory queue implementation for when Redis is not available
const EventEmitter = require('events');

class InMemoryQueue extends EventEmitter {
  constructor(name) {
    super();
    this.name = name;
    this.jobs = [];
    this.processing = false;
  }

  async add(jobName, data, opts = {}) {
    const job = {
      id: Date.now().toString(),
      name: jobName,
      data,
      opts,
      timestamp: new Date(),
      result: null,
      error: null
    };
    this.jobs.push(job);
    this.emit('added', job);
    return job;
  }

  async process(processor) {
    if (this.processing) return;
    this.processing = true;

    const processNext = async () => {
      if (this.jobs.length === 0) {
        setTimeout(processNext, 1000); // Check again in 1 second
        return;
      }

      const job = this.jobs.shift();
      try {
        const result = await processor(job);
        job.result = result;
        this.emit('completed', job, result);
      } catch (error) {
        job.error = error;
        this.emit('failed', job, error);
        
        // Handle retries if configured
        if (job.opts.attempts > 1) {
          job.opts.attempts--;
          // Add back to queue with exponential backoff
          const delay = job.opts.backoff?.delay || 1000;
          setTimeout(() => {
            this.jobs.push(job);
          }, delay * (job.opts.attempts + 1));
        }
      }
      
      setImmediate(processNext);
    };

    processNext();
  }
}

// Export a queue factory function
function createQueue(name) {
  return new InMemoryQueue(name);
}

module.exports = { createQueue, InMemoryQueue };