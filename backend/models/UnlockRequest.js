const mongoose = require('mongoose');

const unlockRequestSchema = new mongoose.Schema({
    studentName: {
        type: String,
        required: true
    },
    studentEmail: {
        type: String,
        required: true
    },
    rollNo: {
        type: String,
        required: true
    },
    reason: {
        type: String,
        required: true
    },
    requestType: {
        type: String,
        enum: ['register', 'edit'],
        required: true
    },
    status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
    },
    adminNote: {
        type: String,
        default: ''
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    resolvedAt: {
        type: Date
    }
});

module.exports = mongoose.model('UnlockRequest', unlockRequestSchema);
