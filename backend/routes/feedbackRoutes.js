const express = require('express');
const router = express.Router();
const Feedback = require('../models/Feedback');

// POST /api/feedback/add -> Save feedback
router.post('/add', async (req, res) => {
    try {
        const { name, email, message } = req.body;

        const newFeedback = new Feedback({
            name,
            email,
            message
        });

        await newFeedback.save();
        res.status(201).json({ success: true, message: 'Feedback submitted successfully', data: newFeedback });
    } catch (err) {
        console.error('Error adding feedback:', err);
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/feedback/all -> Get all feedback (optional, for admin)
router.get('/all', async (req, res) => {
    try {
        const feedbacks = await Feedback.find().sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: feedbacks.length, data: feedbacks });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

module.exports = router;
