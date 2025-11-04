const { createQueue } = require("../queue/in-memory-queue");
const Job = require("../models/job");
const ImportLog = require("../models/importLog");
const EventEmitter = require("events");

require("dotenv").config();

const QUEUE_NAME = process.env.QUEUE_NAME || "job-import-queue";

// Create an event emitter for pub/sub
const eventEmitter = new EventEmitter();

let inMemoryQueue;

async function processJob(job) {
  const { item, source } = job.data;
  const externalId = item.guid || item.id || item.link || (item.title && item.title.substring(0,50));
  
  const doc = {
    externalId: externalId && String(externalId),
    title: item.title || item["job:title"] || "",
    company: item.company || "",
    location: item.location || item["job:location"] || "",
    description: item.description || item.summary || "",
    url: item.link || "",
    raw: item
  };

  const filter = { $or: [{ externalId: doc.externalId }, { url: doc.url }] };
  const existing = await Job.findOne(filter);

  if (existing) {
    await Job.updateOne({ _id: existing._id }, { $set: doc });
    return { action: "updated" };
  } else {
    await Job.create(doc);
    return { action: "created" };
  }
}

async function handleImportUpdate(importLogId, action, job, error) {
  if (!importLogId) return null;
  
  try {
    if (error) {
      await ImportLog.findByIdAndUpdate(importLogId, {
        $push: { failedJobs: { job: job.data.item, reason: error.message } }
      });
    } else if (action === "created") {
      await ImportLog.findByIdAndUpdate(importLogId, { 
        $inc: { totalImported: 1, newJobs: 1 } 
      });
    } else if (action === "updated") {
      await ImportLog.findByIdAndUpdate(importLogId, { 
        $inc: { totalImported: 1, updatedJobs: 1 } 
      });
    } else {
      await ImportLog.findByIdAndUpdate(importLogId, { 
        $inc: { totalImported: 1 } 
      });
    }
    return await ImportLog.findById(importLogId);
  } catch (err) {
    console.error("Failed to update import log:", err);
    return null;
  }
}

async function initWorker() {
  try {
    if (!inMemoryQueue) {
      inMemoryQueue = createQueue(QUEUE_NAME);
      
      inMemoryQueue.on("failed", async (job, err) => {
        const updated = await handleImportUpdate(job.data.importLogId, null, job, err);
        if (updated) {
          eventEmitter.emit("import_updates", JSON.stringify({
            importLogId: job.data.importLogId,
            updated
          }));
        }
      });

      inMemoryQueue.on("completed", async (job, result) => {
        const updated = await handleImportUpdate(job.data.importLogId, result.action, job);
        if (updated) {
          eventEmitter.emit("import_updates", JSON.stringify({
            importLogId: job.data.importLogId,
            updated
          }));
        }
      });

      await inMemoryQueue.process(processJob);
      console.log("In-memory worker started for queue", QUEUE_NAME);
    }
  } catch (err) {
    console.error("Failed to initialize worker:", err);
    throw err;
  }
}

// Initialize worker on startup
initWorker().catch(err => {
  console.error("Worker initialization failed:", err);
});

module.exports = { initWorker, eventEmitter };
