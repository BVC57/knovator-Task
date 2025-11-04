const mongoose = require('mongoose');

const JobSchema = new mongoose.Schema({
  externalId: { 
    type: String, 
    required: true,
    index: true 
  },
  title: { 
    type: String, 
    required: true 
  },
  company: { 
    type: String,
    default: 'Unknown'
  },
  location: { 
    type: String,
    default: 'Remote'
  },
  description: { 
    type: String,
    required: true 
  },
  url: { 
    type: String,
    required: true,
    index: true 
  },
  raw: mongoose.Schema.Types.Mixed,
  importDate: { 
    type: Date, 
    default: Date.now,
    index: true 
  }
}, { 
  timestamps: true,
  index: { 
    title: 'text',
    description: 'text',
    company: 'text',
    location: 'text'
  }
});

module.exports = mongoose.model('Job', JobSchema);
