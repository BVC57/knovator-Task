const mongoose = require('mongoose');

const ImportLogSchema = new mongoose.Schema({
  fileName: String,
  sourceUrl: String,
  timestamp: { type: Date, default: Date.now },
  totalFetched: Number,
  totalImported: Number,
  newJobs: Number,
  updatedJobs: Number,
  failedJobs: [{ job: mongoose.Schema.Types.Mixed, reason: String }]
});

module.exports = mongoose.model('ImportLog', ImportLogSchema);
