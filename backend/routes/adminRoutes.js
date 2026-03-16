const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const Student = require('../models/Student');
const Settings = require('../models/Settings');
const UnlockRequest = require('../models/UnlockRequest');

const JWT_SECRET = 'studentportal_admin_secret_key_2026';

// Auth Middleware
function authenticateAdmin(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
    }

    const token = authHeader.split(' ')[1];
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.admin = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
    }
}

// POST /api/admin/login
router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ success: false, message: 'Username and password are required.' });
        }

        const admin = await Admin.findOne({ username });
        if (!admin) {
            return res.status(401).json({ success: false, message: 'Invalid credentials.' });
        }

        const isMatch = await admin.comparePassword(password);
        if (!isMatch) {
            return res.status(401).json({ success: false, message: 'Invalid credentials.' });
        }

        const token = jwt.sign(
            { id: admin._id, username: admin.username },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(200).json({
            success: true,
            message: 'Login successful',
            token,
            admin: { id: admin._id, username: admin.username }
        });
    } catch (err) {
        console.error('Admin login error:', err);
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/admin/settings — Get lock status (public, so registration page can check)
router.get('/settings', async (req, res) => {
    try {
        let settings = await Settings.findOne();
        if (!settings) {
            settings = await Settings.create({});
        }
        res.status(200).json({
            success: true,
            data: {
                registrationLocked: settings.registrationLocked,
                lockMessage: settings.lockMessage
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// POST /api/admin/settings/lock — Toggle lock (protected)
router.post('/settings/lock', authenticateAdmin, async (req, res) => {
    try {
        const { registrationLocked, lockMessage } = req.body;

        let settings = await Settings.findOne();
        if (!settings) {
            settings = new Settings();
        }

        if (typeof registrationLocked === 'boolean') {
            settings.registrationLocked = registrationLocked;
        }
        if (lockMessage) {
            settings.lockMessage = lockMessage;
        }
        settings.updatedAt = Date.now();

        await settings.save();
        res.status(200).json({
            success: true,
            message: settings.registrationLocked ? 'Registration locked' : 'Registration unlocked',
            data: {
                registrationLocked: settings.registrationLocked,
                lockMessage: settings.lockMessage
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/admin/students — Get all students with filters (protected)
router.get('/students', authenticateAdmin, async (req, res) => {
    try {
        const { department, minCgpa, skill, status, search } = req.query;
        let query = {};

        if (department) query.department = { $regex: department, $options: 'i' };
        if (minCgpa) query.cgpa = { $gte: parseFloat(minCgpa) };
        if (skill) query.skills = { $regex: skill, $options: 'i' };
        if (status) query.placementStatus = status;
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { rollNo: { $regex: search, $options: 'i' } }
            ];
        }

        const students = await Student.find(query).sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: students.length, data: students });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// PUT /api/admin/students/:id — Admin edit student (protected)
router.put('/students/:id', authenticateAdmin, async (req, res) => {
    try {
        const student = await Student.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student not found' });
        }

        res.status(200).json({ success: true, message: 'Student updated successfully', data: student });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// DELETE /api/admin/students/:id — Admin delete student (protected)
router.delete('/students/:id', authenticateAdmin, async (req, res) => {
    try {
        const student = await Student.findByIdAndDelete(req.params.id);

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student not found' });
        }

        res.status(200).json({ success: true, message: 'Student deleted successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/admin/unlock-requests — List unlock requests (protected)
router.get('/unlock-requests', authenticateAdmin, async (req, res) => {
    try {
        const { status } = req.query;
        let query = {};
        if (status) query.status = status;

        const requests = await UnlockRequest.find(query).sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: requests.length, data: requests });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// PATCH /api/admin/unlock-requests/:id — Approve/reject (protected)
router.patch('/unlock-requests/:id', authenticateAdmin, async (req, res) => {
    try {
        const { status, adminNote } = req.body;

        if (!['approved', 'rejected'].includes(status)) {
            return res.status(400).json({ success: false, message: 'Status must be either approved or rejected.' });
        }

        const request = await UnlockRequest.findByIdAndUpdate(
            req.params.id,
            { status, adminNote: adminNote || '', resolvedAt: Date.now() },
            { new: true }
        );

        if (!request) {
            return res.status(404).json({ success: false, message: 'Request not found' });
        }

        res.status(200).json({ success: true, message: `Request ${status}`, data: request });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/admin/stats — Dashboard stats (protected)
router.get('/stats', authenticateAdmin, async (req, res) => {
    try {
        const totalStudents = await Student.countDocuments();
        const placedStudents = await Student.countDocuments({ placementStatus: 'Placed' });
        const shortlistedStudents = await Student.countDocuments({ placementStatus: 'Shortlisted' });
        const pendingRequests = await UnlockRequest.countDocuments({ status: 'pending' });
        const settings = await Settings.findOne();

        res.status(200).json({
            success: true,
            data: {
                totalStudents,
                placedStudents,
                shortlistedStudents,
                pendingRequests,
                registrationLocked: settings ? settings.registrationLocked : false
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

module.exports = router;
