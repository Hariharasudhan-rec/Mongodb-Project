const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  email: {
    type: String,
    required: true,
    unique: true
  },
  age: {
    type: Number,
    required: true
  },
  department: {
    type: String,
    required: true
  },
  year: {
    type: Number,
    required: true
  },
  rollNo: {
    type: String,
    required: true,
    unique: true
  },
  contact: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  cgpa: {
    type: Number,
    required: true
  },
  skills: {
    type: String,
    required: true
  },
  resume: {
    type: String // We can store the filename or path
  },
  placementStatus: {
    type: String,
    default: 'Registered',
    enum: ['Registered', 'Applied', 'Shortlisted', 'Placed', 'Rejected']
  },
  shortlistedCompanies: [{
    type: String
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Student', studentSchema);
