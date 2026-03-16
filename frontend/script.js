const API_URL = 'http://localhost:5000/api/students';

// Page Elements
const studentForm = document.getElementById('studentForm');
const studentBody = document.getElementById('studentBody');
const messageDiv = document.getElementById('message');
const modal = document.getElementById('updateModal');
const closeModal = document.querySelector('.close');
const updateForm = document.getElementById('updateForm');

// Initialize based on page
document.addEventListener('DOMContentLoaded', () => {
    // If we are on the list page
    if (studentBody) {
        fetchStudents();
        document.getElementById('applyFilters').addEventListener('click', () => {
            const cgpa = document.getElementById('filterCgpa').value;
            const dept = document.getElementById('filterDept').value;
            const skill = document.getElementById('filterSkill').value;
            fetchStudents(cgpa, dept, skill);
        });
    }

    // Modal Events (Only if modal exists on page)
    if (modal) {
        closeModal.onclick = () => modal.style.display = "none";
        window.onclick = (event) => {
            if (event.target == modal) {
                modal.style.display = "none";
            }
        }
    }

    // Check lock status for registration page
    if (studentForm) {
        checkRegistrationLock();
    }

    // Check lock status for student list page (disable edit/delete)
    if (studentBody) {
        checkListPageLock();
    }
});

// Check if registration is locked (for registration page)
async function checkRegistrationLock() {
    try {
        const res = await fetch('http://localhost:5000/api/admin/settings');
        const data = await res.json();

        if (data.success && data.data.registrationLocked) {
            // Disable the form
            studentForm.classList.add('form-disabled');

            // Insert lock banner before the form container
            const container = document.querySelector('.container');
            const lockBanner = document.createElement('div');
            lockBanner.className = 'lock-banner';
            lockBanner.innerHTML = `
                <i class="fas fa-lock"></i>
                <h3>Registration Closed</h3>
                <p>${data.data.lockMessage}</p>
                <button class="btn-request-unlock" onclick="showUnlockRequestForm()">
                    <i class="fas fa-envelope"></i> Request Unlock
                </button>
            `;
            container.insertBefore(lockBanner, container.firstChild.nextSibling);

            // Add unlock request form (hidden initially)
            const requestForm = document.createElement('div');
            requestForm.id = 'unlockRequestSection';
            requestForm.style.display = 'none';
            requestForm.className = 'unlock-request-form';
            requestForm.innerHTML = `
                <h3><i class="fas fa-envelope-open-text"></i> Request Registration Access</h3>
                <form id="unlockRequestForm">
                    <div class="input-group">
                        <label>Your Name</label>
                        <input type="text" id="reqName" placeholder="Full Name" required>
                    </div>
                    <div class="input-group">
                        <label>Email</label>
                        <input type="email" id="reqEmail" placeholder="Your Email" required>
                    </div>
                    <div class="input-group">
                        <label>Roll Number</label>
                        <input type="text" id="reqRollNo" placeholder="Your Roll Number" required>
                    </div>
                    <div class="input-group">
                        <label>Request Type</label>
                        <select id="reqType" required>
                            <option value="register">New Registration</option>
                            <option value="edit">Edit Existing Record</option>
                        </select>
                    </div>
                    <div class="input-group">
                        <label>Reason</label>
                        <textarea id="reqReason" rows="3" placeholder="Explain why you need access..." required></textarea>
                    </div>
                    <button type="submit" class="btn-request-unlock" style="width:100%;">
                        <i class="fas fa-paper-plane"></i> Submit Request
                    </button>
                </form>
                <div id="reqMessage" style="margin-top: 10px;"></div>
            `;
            container.insertBefore(requestForm, lockBanner.nextSibling);

            // Handle unlock request form submission
            setTimeout(() => {
                const unlockForm = document.getElementById('unlockRequestForm');
                if (unlockForm) {
                    unlockForm.addEventListener('submit', submitUnlockRequest);
                }
            }, 100);
        }
    } catch (err) {
        console.error('Error checking lock status:', err);
    }
}

function showUnlockRequestForm() {
    const section = document.getElementById('unlockRequestSection');
    if (section) {
        section.style.display = section.style.display === 'none' ? 'block' : 'none';
    }
}

async function submitUnlockRequest(e) {
    e.preventDefault();
    const msgDiv = document.getElementById('reqMessage');

    const requestData = {
        studentName: document.getElementById('reqName').value,
        studentEmail: document.getElementById('reqEmail').value,
        rollNo: document.getElementById('reqRollNo').value,
        requestType: document.getElementById('reqType').value,
        reason: document.getElementById('reqReason').value
    };

    try {
        const res = await fetch('http://localhost:5000/api/unlock-requests', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(requestData)
        });
        const data = await res.json();

        if (data.success) {
            msgDiv.textContent = '✅ ' + data.message;
            msgDiv.style.color = '#065f46';
            msgDiv.style.background = '#d1fae5';
            msgDiv.style.padding = '10px';
            msgDiv.style.borderRadius = '6px';
            document.getElementById('unlockRequestForm').reset();
        } else {
            msgDiv.textContent = '❌ ' + data.message;
            msgDiv.style.color = '#991b1b';
            msgDiv.style.background = '#fee2e2';
            msgDiv.style.padding = '10px';
            msgDiv.style.borderRadius = '6px';
        }
    } catch (err) {
        console.error(err);
        msgDiv.textContent = '❌ Server error. Please try again.';
        msgDiv.style.color = '#991b1b';
    }
}

// Check lock for student list page
let isRegistrationLocked = false;

async function checkListPageLock() {
    try {
        const res = await fetch('http://localhost:5000/api/admin/settings');
        const data = await res.json();
        if (data.success && data.data.registrationLocked) {
            isRegistrationLocked = true;
        }
    } catch (err) {
        console.error('Error checking lock status:', err);
    }
}

// Event Listener for Registration (Index Page)
if (studentForm) {
    studentForm.addEventListener('submit', addStudent);
}

// Event Listener for Update (Students Page)
if (updateForm) {
    updateForm.addEventListener('submit', updateStudent);
}

async function fetchStudents(minCgpa = '', department = '', skill = '') {
    try {
        let url = `${API_URL}/all`;
        let params = [];
        if (minCgpa) params.push(`minCgpa=${minCgpa}`);
        if (department) params.push(`department=${department}`);
        if (skill) params.push(`skill=${skill}`);

        if (params.length > 0) {
            url += `?${params.join('&')}`;
        }

        const res = await fetch(url);
        const data = await res.json();

        if (data.success) {
            renderStudents(data.data);
        } else {
            console.error('Failed to fetch students:', data.message);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function renderStudents(students) {
    if (!studentBody) return;
    studentBody.innerHTML = '';

    if (students.length === 0) {
        studentBody.innerHTML = '<tr><td colspan="9" style="text-align:center;">No students found</td></tr>';
        return;
    }

    students.forEach(student => {
        const row = document.createElement('tr');

        const statusClass = `status-${student.placementStatus.toLowerCase()}`;
        const resumeLink = student.resume ? `<a href="${student.resume}" target="_blank">View</a>` : 'N/A';

        row.innerHTML = `
            <td><strong>${student.rollNo || 'N/A'}</strong></td>
            <td>${student.name}</td>
            <td>${student.department}</td>
            <td>${student.cgpa || 'N/A'}</td>
            <td title="${student.skills}">${student.skills ? (student.skills.substring(0, 15) + (student.skills.length > 15 ? '...' : '')) : 'N/A'}</td>
            <td><span class="badge ${statusClass}">${student.placementStatus}</span></td>
            <td>${resumeLink}</td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn shortlist-btn" onclick='shortlistStudent("${student._id}")' title="Shortlist"><i class="fas fa-check-circle"></i></button>
                    <button class="action-btn edit-btn" onclick='openUpdateModal(${JSON.stringify(student)})' title="Edit" ${isRegistrationLocked ? 'disabled style="opacity:0.4;cursor:not-allowed"' : ''}><i class="fas fa-edit"></i></button>
                    <button class="action-btn delete-btn" onclick="deleteStudent('${student._id}')" title="Delete" ${isRegistrationLocked ? 'disabled style="opacity:0.4;cursor:not-allowed"' : ''}><i class="fas fa-trash"></i></button>
                </div>
            </td>
        `;
        studentBody.appendChild(row);
    });
}

async function shortlistStudent(id) {
    const company = prompt("Enter Company Name for Shortlisting:");
    if (!company) return;

    try {
        const res = await fetch(`${API_URL}/shortlist/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ companyName: company })
        });
        const data = await res.json();

        if (data.success) {
            showToast(`Shortlisted by ${company}`, 'success');
            fetchStudents(); // Refresh

            // Send Notification (Mock)
            await fetch(`${API_URL}/notify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    studentId: id,
                    message: `Congratulations! You have been shortlisted by ${company}.`
                })
            });
        } else {
            showToast(data.message || 'Shortlisting failed', 'error');
        }
    } catch (error) {
        console.error(error);
        showToast('Error shortlisting student', 'error');
    }
}

async function addStudent(e) {
    e.preventDefault();

    const formData = new FormData();
    formData.append('name', document.getElementById('name').value);
    formData.append('email', document.getElementById('email').value);
    formData.append('age', document.getElementById('age').value);
    formData.append('department', document.getElementById('department').value);
    formData.append('year', document.getElementById('year').value);
    formData.append('rollNo', document.getElementById('rollNo').value);
    formData.append('contact', document.getElementById('contact').value);
    formData.append('address', document.getElementById('address').value);
    formData.append('cgpa', document.getElementById('cgpa').value);
    formData.append('skills', document.getElementById('skills').value);

    const resumeFile = document.getElementById('resume').files[0];
    if (resumeFile) {
        formData.append('resume', resumeFile);
    }

    try {
        const res = await fetch(`${API_URL}/add`, {
            method: 'POST',
            body: formData
            // Note: Don't set Content-Type header when sending FormData; 
            // the browser will set it automatically with the boundary.
        });
        const data = await res.json();

        if (data.success) {
            showToast('Student registered successfully! Redirecting...', 'success');
            studentForm.reset();
            setTimeout(() => {
                window.location.href = 'students.html';
            }, 1500);
        } else {
            showToast(data.message || 'Registration failed', 'error');
        }
    } catch (error) {
        showToast(`Error: ${error.message}`, 'error');
        console.error(error);
    }
}

async function deleteStudent(id) {
    if (!confirm('Are you sure you want to delete this student?')) return;

    try {
        const res = await fetch(`${API_URL}/delete/${id}`, {
            method: 'DELETE'
        });
        const data = await res.json();

        if (data.success) {
            showToast('Student deleted successfully', 'success');
            fetchStudents(); // Refresh list
        } else {
            showToast('Failed to delete student', 'error');
        }
    } catch (error) {
        console.error(error);
        showToast('Error deleting student', 'error');
    }
}

function openUpdateModal(student) {
    if (!modal) return;

    document.getElementById('updateId').value = student._id;
    document.getElementById('updateName').value = student.name;
    document.getElementById('updateEmail').value = student.email;
    document.getElementById('updateAge').value = student.age;
    document.getElementById('updateDepartment').value = student.department;
    document.getElementById('updateYear').value = student.year;
    document.getElementById('updateRollNo').value = student.rollNo;
    document.getElementById('updateContact').value = student.contact;
    document.getElementById('updateAddress').value = student.address;
    document.getElementById('updateCgpa').value = student.cgpa || '';
    document.getElementById('updateSkills').value = student.skills || '';

    modal.style.display = "flex";
}

async function updateStudent(e) {
    e.preventDefault();

    const id = document.getElementById('updateId').value;
    const updatedData = {
        name: document.getElementById('updateName').value,
        email: document.getElementById('updateEmail').value,
        age: document.getElementById('updateAge').value,
        department: document.getElementById('updateDepartment').value,
        year: document.getElementById('updateYear').value,
        rollNo: document.getElementById('updateRollNo').value,
        contact: document.getElementById('updateContact').value,
        address: document.getElementById('updateAddress').value,
        cgpa: document.getElementById('updateCgpa').value,
        skills: document.getElementById('updateSkills').value
    };

    try {
        const res = await fetch(`${API_URL}/update/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updatedData)
        });
        const data = await res.json();

        if (data.success) {
            modal.style.display = "none";
            fetchStudents();
            showToast('Student updated successfully!', 'success');
        } else {
            showToast(data.message || 'Update failed', 'error');
        }
    } catch (error) {
        console.error(error);
        showToast('Error updating student', 'error');
    }
}

// Feedback Form Handling
const feedbackForm = document.getElementById('feedbackForm');
const feedbackMessageDisplay = document.getElementById('feedbackMessageDisplay');

if (feedbackForm) {
    feedbackForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const feedback = {
            name: document.getElementById('feedbackName').value,
            email: document.getElementById('feedbackEmail').value,
            message: document.getElementById('feedbackMessage').value
        };

        try {
            const res = await fetch('http://localhost:5000/api/feedback/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(feedback)
            });
            const data = await res.json();

            if (data.success) {
                feedbackMessageDisplay.textContent = "Thank you for your feedback!";
                feedbackMessageDisplay.style.color = "green";
                feedbackForm.reset();
            } else {
                feedbackMessageDisplay.textContent = "Failed to submit feedback.";
                feedbackMessageDisplay.style.color = "red";
            }
        } catch (error) {
            console.error(error);
            feedbackMessageDisplay.textContent = "Server Error. Please try again.";
            feedbackMessageDisplay.style.color = "red";
        }
    });
}

function showToast(msg, type) {
    if (!messageDiv) return;

    messageDiv.textContent = msg;
    messageDiv.className = `toast show ${type}`;

    // Fallback for simple styling if toast class isn't fully defined
    messageDiv.style.color = type === 'success' ? '#10b981' : '#ef4444';
    messageDiv.style.backgroundColor = type === 'success' ? '#d1fae5' : '#fee2e2';

    setTimeout(() => {
        messageDiv.className = 'toast';
        messageDiv.textContent = '';
        messageDiv.style.backgroundColor = 'transparent';
    }, 3000);
}
