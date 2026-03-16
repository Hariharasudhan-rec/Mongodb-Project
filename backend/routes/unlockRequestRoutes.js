const express = require('express');
const router = express.Router();
const UnlockRequest = require('../models/UnlockRequest');

// POST /api/unlock-requests — Student submits unlock request
router.post('/', async (req, res) => {
    try {
        const { studentName, studentEmail, rollNo, reason, requestType } = req.body;

        if (!studentName || !studentEmail || !rollNo || !reason || !requestType) {
            return res.status(400).json({ success: false, message: 'All fields are required.' });
        }

        // Check if there's already a pending request for the same email
        const existingRequest = await UnlockRequest.findOne({
            studentEmail,
            status: 'pending'
        });

        if (existingRequest) {
            return res.status(400).json({
                success: false,
                message: 'You already have a pending unlock request. Please wait for admin to review it.'
            });
        }

        const newRequest = new UnlockRequest({
            studentName,
            studentEmail,
            rollNo,
            reason,
            requestType
        });

        await newRequest.save();
        res.status(201).json({
            success: true,
            message: 'Unlock request submitted successfully. Admin will review your request.',
            data: newRequest
        });
    } catch (err) {
        console.error('Error submitting unlock request:', err);
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/unlock-requests/status — Check request status by email
router.get('/status', async (req, res) => {
    try {
        const { email } = req.query;
        if (!email) {
            return res.status(400).json({ success: false, message: 'Email is required.' });
        }

        const requests = await UnlockRequest.find({ studentEmail: email }).sort({ createdAt: -1 });
        res.status(200).json({ success: true, data: requests });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

module.exports = router;
