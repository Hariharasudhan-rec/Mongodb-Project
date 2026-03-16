const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const studentRoutes = require('./routes/studentRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const adminRoutes = require('./routes/adminRoutes');
const unlockRequestRoutes = require('./routes/unlockRequestRoutes');

const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
}

const app = express();
const PORT = 5000;

// Middleware
app.use(cors());
app.use(express.json()); // Body parser

// Serve Frontend Static Files
app.use(express.static(path.join(__dirname, '../frontend')));
// Serve Uploads Folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Database Connection
mongoose.connect('mongodb://localhost:27017/studentDB')
    .then(() => {
        console.log('MongoDB Connected successfully to studentDB');
        seedAdmin(); // Seed default admin after DB connection
    })
    .catch(err => console.error('MongoDB Connection Error:', err));

// Seed Default Admin
async function seedAdmin() {
    try {
        const Admin = require('./models/Admin');
        const existingAdmin = await Admin.findOne({ username: 'admin' });
        if (!existingAdmin) {
            await Admin.create({ username: 'admin', password: 'admin123' });
            console.log('Default admin created (username: admin, password: admin123)');
        }

        // Also seed default settings if not exists
        const Settings = require('./models/Settings');
        const existingSettings = await Settings.findOne();
        if (!existingSettings) {
            await Settings.create({});
            console.log('Default settings created');
        }
    } catch (err) {
        console.error('Error seeding admin:', err);
    }
}

// Routes
app.use('/api/students', studentRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/unlock-requests', unlockRequestRoutes);

// Root Route - Serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../frontend', 'index.html'));
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
