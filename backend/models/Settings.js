const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
    registrationLocked: {
        type: Boolean,
        default: false
    },
    lockMessage: {
        type: String,
        default: 'Registration is currently closed. The deadline has passed. Please contact admin for assistance.'
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Settings', settingsSchema);
