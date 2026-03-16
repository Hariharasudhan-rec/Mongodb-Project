const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const Settings = require('../models/Settings');
const multer = require('multer');
const path = require('path');

// Multer Config
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// Helper: Check if registration is locked
async function checkLock() {
    const settings = await Settings.findOne();
    if (settings && settings.registrationLocked) {
        return { locked: true, message: settings.lockMessage };
    }
    return { locked: false };
}

// POST /api/students/add -> Add a student with resume upload
router.post('/add', upload.single('resume'), async (req, res) => {
    try {
        // Check if registration is locked
        const lockStatus = await checkLock();
        if (lockStatus.locked) {
            return res.status(403).json({ success: false, message: lockStatus.message, locked: true });
        }

        const { name, email, age, department, year, rollNo, contact, address, cgpa, skills } = req.body;
        const resume = req.file ? `/uploads/${req.file.filename}` : '';

        // Check if email or rollNo already exists
        const existingStudent = await Student.findOne({ $or: [{ email }, { rollNo }] });
        if (existingStudent) {
            return res.status(400).json({ success: false, message: 'Email or Roll No already registered' });
        }

        const newStudent = new Student({
            name,
            email,
            age,
            department,
            year,
            rollNo,
            contact,
            address,
            cgpa,
            skills,
            resume
        });

        await newStudent.save();
        res.status(201).json({ success: true, message: 'Student registered successfully', data: newStudent });
    } catch (err) {
        console.error('Error adding student:', err);
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// GET /api/students/all -> Get all students with optional filtering
router.get('/all', async (req, res) => {
    try {
        const { department, minCgpa, skill } = req.query;
        let query = {};

        if (department) query.department = department;
        if (minCgpa) query.cgpa = { $gte: parseFloat(minCgpa) };
        if (skill) query.skills = { $regex: skill, $options: 'i' };

        const students = await Student.find(query).sort({ createdAt: -1 });
        res.status(200).json({ success: true, count: students.length, data: students });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// PATCH /api/students/shortlist/:id -> Shortlist a student
router.patch('/shortlist/:id', async (req, res) => {
    try {
        const { companyName } = req.body;
        const student = await Student.findById(req.params.id);

        if (!student) {
            return res.status(404).json({ success: false, message: 'Student not found' });
        }

        student.placementStatus = 'Shortlisted';
        if (companyName && !student.shortlistedCompanies.includes(companyName)) {
            student.shortlistedCompanies.push(companyName);
        }

        await student.save();
        res.status(200).json({ success: true, message: `Student shortlisted by ${companyName}`, data: student });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// POST /api/students/notify -> Send "notification" (Mock)
router.post('/notify', async (req, res) => {
    try {
        const { studentId, message } = req.body;
        // In a real app, this would send an email or push notification
        console.log(`Notification to student ${studentId}: ${message}`);
        res.status(200).json({ success: true, message: 'Notification sent successfully' });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// PUT /api/students/update/:id -> Update student by ID
router.put('/update/:id', async (req, res) => {
    try {
        // Check if registration is locked
        const lockStatus = await checkLock();
        if (lockStatus.locked) {
            return res.status(403).json({ success: false, message: lockStatus.message, locked: true });
        }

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
        console.error('Error updating student:', err);
        res.status(500).json({ success: false, message: 'Server Error', error: err.message });
    }
});

// DELETE /api/students/delete/:id -> Delete student by ID
router.delete('/delete/:id', async (req, res) => {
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

module.exports = router;
