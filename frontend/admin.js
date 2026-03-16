const API_URL = 'http://localhost:5000/api';
const token = localStorage.getItem('adminToken');

// Auth check — redirect to login if no token
if (!token) {
    window.location.href = 'admin-login.html';
}

// Helper: Get auth headers
function authHeaders() {
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// Helper: Toast notification
function showAdminToast(msg, type) {
    const toast = document.getElementById('adminToast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = `toast show ${type}`;
    toast.style.color = type === 'success' ? '#065f46' : '#991b1b';
    toast.style.backgroundColor = type === 'success' ? '#d1fae5' : '#fee2e2';
    setTimeout(() => {
        toast.className = 'toast';
        toast.textContent = '';
        toast.style.backgroundColor = 'transparent';
    }, 3000);
}

// ===========================
// Initialize Dashboard
// ===========================
document.addEventListener('DOMContentLoaded', () => {
    loadStats();
    loadLockSettings();
    loadStudents();
    loadUnlockRequests();
    setupEventListeners();

    // Show admin name
    const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
    const welcomeEl = document.getElementById('welcomeText');
    if (welcomeEl && adminUser.username) {
        welcomeEl.textContent = `Welcome, ${adminUser.username}`;
    }
});

// ===========================
// Stats
// ===========================
async function loadStats() {
    try {
        const res = await fetch(`${API_URL}/admin/stats`, { headers: authHeaders() });
        const data = await res.json();

        if (data.success) {
            document.getElementById('totalStudents').textContent = data.data.totalStudents;
            document.getElementById('placedStudents').textContent = data.data.placedStudents;
            document.getElementById('shortlistedStudents').textContent = data.data.shortlistedStudents;
            document.getElementById('pendingRequests').textContent = data.data.pendingRequests;

            // Update request badge
            const badge = document.getElementById('requestBadgeCount');
            if (data.data.pendingRequests > 0) {
                badge.textContent = data.data.pendingRequests;
                badge.style.display = 'inline-flex';
            } else {
                badge.style.display = 'none';
            }
        }
    } catch (err) {
        console.error('Error loading stats:', err);
    }
}

// ===========================
// Lock Settings
// ===========================
async function loadLockSettings() {
    try {
        const res = await fetch(`${API_URL}/admin/settings`);
        const data = await res.json();

        if (data.success) {
            const toggle = document.getElementById('lockToggle');
            const badge = document.getElementById('lockStatusBadge');
            const msgInput = document.getElementById('lockMessageInput');

            toggle.checked = data.data.registrationLocked;
            msgInput.value = data.data.lockMessage || '';
            updateLockBadge(data.data.registrationLocked);
        }
    } catch (err) {
        console.error('Error loading lock settings:', err);
    }
}

function updateLockBadge(isLocked) {
    const badge = document.getElementById('lockStatusBadge');
    if (isLocked) {
        badge.innerHTML = '<i class="fas fa-lock"></i> Locked';
        badge.className = 'lock-badge locked';
    } else {
        badge.innerHTML = '<i class="fas fa-lock-open"></i> Open';
        badge.className = 'lock-badge unlocked';
    }
}

async function saveLockSettings() {
    const isLocked = document.getElementById('lockToggle').checked;
    const lockMessage = document.getElementById('lockMessageInput').value;

    try {
        const res = await fetch(`${API_URL}/admin/settings/lock`, {
            method: 'POST',
            headers: authHeaders(),
            body: JSON.stringify({ registrationLocked: isLocked, lockMessage })
        });
        const data = await res.json();

        if (data.success) {
            updateLockBadge(data.data.registrationLocked);
            showAdminToast(data.message, 'success');
        } else {
            showAdminToast(data.message || 'Failed to update settings', 'error');
        }
    } catch (err) {
        console.error('Error saving lock settings:', err);
        showAdminToast('Server error', 'error');
    }
}

// ===========================
// Students
// ===========================
async function loadStudents(filters = {}) {
    try {
        let params = new URLSearchParams();
        if (filters.search) params.append('search', filters.search);
        if (filters.department) params.append('department', filters.department);
        if (filters.minCgpa) params.append('minCgpa', filters.minCgpa);
        if (filters.skill) params.append('skill', filters.skill);
        if (filters.status) params.append('status', filters.status);

        const url = `${API_URL}/admin/students?${params.toString()}`;
        const res = await fetch(url, { headers: authHeaders() });
        const data = await res.json();

        if (res.status === 401) {
            localStorage.removeItem('adminToken');
            localStorage.removeItem('adminUser');
            window.location.href = 'admin-login.html';
            return;
        }

        if (data.success) {
            renderAdminStudents(data.data);
            document.getElementById('studentCount').textContent = `${data.count} student${data.count !== 1 ? 's' : ''} found`;
        }
    } catch (err) {
        console.error('Error loading students:', err);
    }
}

function renderAdminStudents(students) {
    const tbody = document.getElementById('adminStudentBody');
    tbody.innerHTML = '';

    if (students.length === 0) {
        tbody.innerHTML = '<tr><td colspan="10" style="text-align:center; padding: 30px; color: #94a3b8;">No students found</td></tr>';
        return;
    }

    students.forEach(student => {
        const row = document.createElement('tr');
        const statusClass = `status-${student.placementStatus.toLowerCase()}`;
        const resumeLink = student.resume ? `<a href="${student.resume}" target="_blank" class="resume-link"><i class="fas fa-file-pdf"></i></a>` : '<span style="color:#94a3b8">N/A</span>';
        const skillsShort = student.skills ? (student.skills.substring(0, 20) + (student.skills.length > 20 ? '...' : '')) : 'N/A';

        row.innerHTML = `
            <td><strong>${student.rollNo || 'N/A'}</strong></td>
            <td>${student.name}</td>
            <td><span class="email-text">${student.email}</span></td>
            <td>${student.department}</td>
            <td>${student.year}</td>
            <td>${student.cgpa || 'N/A'}</td>
            <td title="${student.skills || ''}">${skillsShort}</td>
            <td><span class="badge ${statusClass}">${student.placementStatus}</span></td>
            <td>${resumeLink}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn edit-btn" onclick='openAdminEditModal(${JSON.stringify(student).replace(/'/g, "\\'")})' title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" onclick="adminDeleteStudent('${student._id}')" title="Delete">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// ===========================
// Admin Edit Student
// ===========================
function openAdminEditModal(student) {
    document.getElementById('adminEditId').value = student._id;
    document.getElementById('adminEditName').value = student.name;
    document.getElementById('adminEditEmail').value = student.email;
    document.getElementById('adminEditAge').value = student.age;
    document.getElementById('adminEditDepartment').value = student.department;
    document.getElementById('adminEditYear').value = student.year;
    document.getElementById('adminEditRollNo').value = student.rollNo;
    document.getElementById('adminEditContact').value = student.contact;
    document.getElementById('adminEditAddress').value = student.address;
    document.getElementById('adminEditCgpa').value = student.cgpa || '';
    document.getElementById('adminEditSkills').value = student.skills || '';
    document.getElementById('adminEditStatus').value = student.placementStatus || 'Registered';

    document.getElementById('adminEditModal').style.display = 'flex';
}

async function adminUpdateStudent(e) {
    e.preventDefault();

    const id = document.getElementById('adminEditId').value;
    const updatedData = {
        name: document.getElementById('adminEditName').value,
        email: document.getElementById('adminEditEmail').value,
        age: document.getElementById('adminEditAge').value,
        department: document.getElementById('adminEditDepartment').value,
        year: document.getElementById('adminEditYear').value,
        rollNo: document.getElementById('adminEditRollNo').value,
        contact: document.getElementById('adminEditContact').value,
        address: document.getElementById('adminEditAddress').value,
        cgpa: document.getElementById('adminEditCgpa').value,
        skills: document.getElementById('adminEditSkills').value,
        placementStatus: document.getElementById('adminEditStatus').value
    };

    try {
        const res = await fetch(`${API_URL}/admin/students/${id}`, {
            method: 'PUT',
            headers: authHeaders(),
            body: JSON.stringify(updatedData)
        });
        const data = await res.json();

        if (data.success) {
            document.getElementById('adminEditModal').style.display = 'none';
            loadStudents();
            loadStats();
            showAdminToast('Student updated successfully!', 'success');
        } else {
            showAdminToast(data.message || 'Update failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showAdminToast('Error updating student', 'error');
    }
}

async function adminDeleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student? This action cannot be undone.')) return;

    try {
        const res = await fetch(`${API_URL}/admin/students/${id}`, {
            method: 'DELETE',
            headers: authHeaders()
        });
        const data = await res.json();

        if (data.success) {
            loadStudents();
            loadStats();
            showAdminToast('Student deleted successfully', 'success');
        } else {
            showAdminToast('Failed to delete student', 'error');
        }
    } catch (err) {
        console.error(err);
        showAdminToast('Error deleting student', 'error');
    }
}

// ===========================
// Unlock Requests
// ===========================
async function loadUnlockRequests(statusFilter = '') {
    try {
        let url = `${API_URL}/admin/unlock-requests`;
        if (statusFilter) url += `?status=${statusFilter}`;

        const res = await fetch(url, { headers: authHeaders() });
        const data = await res.json();

        if (data.success) {
            renderUnlockRequests(data.data);
        }
    } catch (err) {
        console.error('Error loading unlock requests:', err);
    }
}

function renderUnlockRequests(requests) {
    const container = document.getElementById('requestsList');
    container.innerHTML = '';

    if (requests.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No unlock requests found</p></div>';
        return;
    }

    requests.forEach(req => {
        const card = document.createElement('div');
        card.className = `request-card request-${req.status}`;

        const date = new Date(req.createdAt).toLocaleString();
        const statusIcon = req.status === 'pending' ? 'clock' : req.status === 'approved' ? 'check-circle' : 'times-circle';
        const typeLabel = req.requestType === 'register' ? 'New Registration' : 'Edit Existing Record';

        card.innerHTML = `
            <div class="request-header">
                <div class="request-info">
                    <h4><i class="fas fa-user"></i> ${req.studentName}</h4>
                    <span class="request-type-badge ${req.requestType}">${typeLabel}</span>
                </div>
                <span class="request-status ${req.status}">
                    <i class="fas fa-${statusIcon}"></i> ${req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                </span>
            </div>
            <div class="request-details">
                <p><i class="fas fa-envelope"></i> ${req.studentEmail}</p>
                <p><i class="fas fa-id-badge"></i> Roll No: ${req.rollNo}</p>
                <p><i class="fas fa-calendar"></i> ${date}</p>
            </div>
            <div class="request-reason">
                <strong>Reason:</strong> ${req.reason}
            </div>
            ${req.status === 'pending' ? `
                <div class="request-actions">
                    <button class="btn-approve" onclick="handleRequest('${req._id}', 'approved')">
                        <i class="fas fa-check"></i> Approve
                    </button>
                    <button class="btn-reject" onclick="handleRequest('${req._id}', 'rejected')">
                        <i class="fas fa-times"></i> Reject
                    </button>
                </div>
            ` : `
                ${req.adminNote ? `<div class="admin-note"><strong>Admin Note:</strong> ${req.adminNote}</div>` : ''}
            `}
        `;
        container.appendChild(card);
    });
}

async function handleRequest(id, status) {
    const adminNote = status === 'rejected' ? prompt('Add a note for the student (optional):') || '' : '';

    try {
        const res = await fetch(`${API_URL}/admin/unlock-requests/${id}`, {
            method: 'PATCH',
            headers: authHeaders(),
            body: JSON.stringify({ status, adminNote })
        });
        const data = await res.json();

        if (data.success) {
            loadUnlockRequests();
            loadStats();
            showAdminToast(`Request ${status}`, 'success');
        } else {
            showAdminToast(data.message || 'Action failed', 'error');
        }
    } catch (err) {
        console.error(err);
        showAdminToast('Error processing request', 'error');
    }
}

// ===========================
// Event Listeners
// ===========================
function setupEventListeners() {
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminUser');
        window.location.href = 'admin-login.html';
    });

    // Lock toggle visual update
    document.getElementById('lockToggle').addEventListener('change', (e) => {
        updateLockBadge(e.target.checked);
    });

    // Save lock settings
    document.getElementById('saveLockBtn').addEventListener('click', saveLockSettings);

    // Student filters
    document.getElementById('adminApplyFilters').addEventListener('click', () => {
        loadStudents({
            search: document.getElementById('adminSearch').value,
            department: document.getElementById('adminFilterDept').value,
            minCgpa: document.getElementById('adminFilterCgpa').value,
            skill: document.getElementById('adminFilterSkill').value,
            status: document.getElementById('adminFilterStatus').value
        });
    });

    document.getElementById('adminClearFilters').addEventListener('click', () => {
        document.getElementById('adminSearch').value = '';
        document.getElementById('adminFilterDept').value = '';
        document.getElementById('adminFilterCgpa').value = '';
        document.getElementById('adminFilterSkill').value = '';
        document.getElementById('adminFilterStatus').value = '';
        loadStudents();
    });

    // Tab switching
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            document.getElementById(btn.dataset.tab).classList.add('active');
        });
    });

    // Request filter buttons
    document.querySelectorAll('.req-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.req-filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            loadUnlockRequests(btn.dataset.status);
        });
    });

    // Admin edit form
    document.getElementById('adminEditForm').addEventListener('submit', adminUpdateStudent);

    // Modal close
    document.getElementById('adminModalClose').addEventListener('click', () => {
        document.getElementById('adminEditModal').style.display = 'none';
    });
    window.addEventListener('click', (e) => {
        if (e.target === document.getElementById('adminEditModal')) {
            document.getElementById('adminEditModal').style.display = 'none';
        }
    });

    // Enter key on search
    document.getElementById('adminSearch').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            document.getElementById('adminApplyFilters').click();
        }
    });
}
