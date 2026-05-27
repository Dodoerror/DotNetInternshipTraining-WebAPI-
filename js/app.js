/**
 * Student Attendance Management System
 * Offline app using localStorage, jQuery, and Bootstrap 5
 */

// ============================================
// LOCALSTORAGE KEYS
// ============================================
const STORAGE_KEYS = {
    students: 'students',
    classes: 'classes',
    studentClasses: 'studentClasses',
    attendance: 'attendance'
};

// Track what we are deleting (used by confirmation modal)
let pendingDelete = { type: null, id: null };

// ============================================
// HELPER FUNCTIONS
// ============================================

/** Read array from localStorage */
function getData(key) {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

/** Save array to localStorage */
function setData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

/** Find student by id */
function getStudentById(id) {
    return getData(STORAGE_KEYS.students).find(s => s.id === id);
}

/** Find class by id */
function getClassById(id) {
    return getData(STORAGE_KEYS.classes).find(c => c.id === id);
}

/** Show Bootstrap alert (auto hides after 4 seconds) */
function showAlert(message, type) {
    const alertHtml = `
        <div class="alert alert-${type} alert-dismissible fade show" role="alert">
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>`;
    $('#alertContainer').html(alertHtml);
    setTimeout(function () {
        $('#alertContainer .alert').alert('close');
    }, 4000);
}

/** Simple email format check */
function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

/** Switch visible section */
function showSection(sectionId) {
    $('.app-section').addClass('d-none');
    $('#' + sectionId).removeClass('d-none');
    $('.nav-link').removeClass('active');
    $(`.nav-link[data-section="${sectionId}"]`).addClass('active');

    // Refresh data when opening a section
    if (sectionId === 'students') loadStudents();
    if (sectionId === 'classes') loadClasses();
    if (sectionId === 'studentClasses') {
        populateStudentDropdown('#scStudentId');
        populateClassDropdown('#scClassId');
        loadStudentClasses();
    }
    if (sectionId === 'attendance') {
        populateClassDropdown('#attClassId');
        loadAttendance();
        // Default date to today
        if (!$('#attDate').val()) {
            $('#attDate').val(new Date().toISOString().split('T')[0]);
        }
    }
    if (sectionId === 'reports') {
        populateStudentDropdown('#reportStudentId');
        populateClassDropdown('#reportClassId');
        loadOverallReport();
    }
}

/** Open delete confirmation modal */
function openDeleteModal(type, id, message) {
    pendingDelete = { type: type, id: id };
    $('#deleteModalMessage').text(message || 'Are you sure you want to delete this record?');
    const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
    modal.show();
}

/** Populate student dropdown */
function populateStudentDropdown(selector) {
    const students = getData(STORAGE_KEYS.students);
    let options = '<option value="">-- Select Student --</option>';
    students.forEach(function (s) {
        options += `<option value="${s.id}">${s.name} (${s.rollNo})</option>`;
    });
    $(selector).html(options);
}

/** Populate class dropdown */
function populateClassDropdown(selector) {
    const classes = getData(STORAGE_KEYS.classes);
    let options = '<option value="">-- Select Class --</option>';
    classes.forEach(function (c) {
        options += `<option value="${c.id}">${c.className}</option>`;
    });
    $(selector).html(options);
}

/** Empty table message row */
function emptyTableRow(colspan, message) {
    return `<tr class="empty-row"><td colspan="${colspan}">${message}</td></tr>`;
}

// ============================================
// STUDENTS MODULE
// ============================================

function validateStudentForm() {
    const name = $('#studentName').val().trim();
    const rollNo = $('#studentRollNo').val().trim();
    const email = $('#studentEmail').val().trim();

    if (!name) {
        showAlert('Name is required.', 'danger');
        return false;
    }
    if (!rollNo) {
        showAlert('Roll No is required.', 'danger');
        return false;
    }
    if (!email) {
        showAlert('Email is required.', 'danger');
        return false;
    }
    if (!isValidEmail(email)) {
        showAlert('Please enter a valid email address.', 'danger');
        return false;
    }
    return true;
}

function clearStudentForm() {
    $('#studentId').val('');
    $('#studentName').val('');
    $('#studentRollNo').val('');
    $('#studentEmail').val('');
    $('#studentFormTitle').text('Add Student');
    $('#studentSubmitBtn').text('Save Student');
}

function saveStudent() {
    if (!validateStudentForm()) return;

    const students = getData(STORAGE_KEYS.students);
    const newStudent = {
        id: crypto.randomUUID(),
        name: $('#studentName').val().trim(),
        rollNo: $('#studentRollNo').val().trim(),
        email: $('#studentEmail').val().trim()
    };
    students.push(newStudent);
    setData(STORAGE_KEYS.students, students);

    clearStudentForm();
    loadStudents();
    showAlert('Student added successfully!', 'success');
}

function updateStudent() {
    if (!validateStudentForm()) return;

    const id = $('#studentId').val();
    let students = getData(STORAGE_KEYS.students);
    const index = students.findIndex(s => s.id === id);

    if (index === -1) {
        showAlert('Student not found.', 'danger');
        return;
    }

    students[index] = {
        id: id,
        name: $('#studentName').val().trim(),
        rollNo: $('#studentRollNo').val().trim(),
        email: $('#studentEmail').val().trim()
    };
    setData(STORAGE_KEYS.students, students);

    clearStudentForm();
    loadStudents();
    showAlert('Student updated successfully!', 'success');
}

function editStudent(id) {
    const student = getStudentById(id);
    if (!student) return;

    $('#studentId').val(student.id);
    $('#studentName').val(student.name);
    $('#studentRollNo').val(student.rollNo);
    $('#studentEmail').val(student.email);
    $('#studentFormTitle').text('Edit Student');
    $('#studentSubmitBtn').text('Update Student');

    // Scroll to form on small screens
    $('html, body').animate({ scrollTop: $('#studentForm').offset().top - 80 }, 300);
}

function deleteStudent(id) {
    let students = getData(STORAGE_KEYS.students);
    students = students.filter(s => s.id !== id);
    setData(STORAGE_KEYS.students, students);

    // Also remove related studentClasses and attendance records
    let studentClasses = getData(STORAGE_KEYS.studentClasses);
    studentClasses = studentClasses.filter(sc => sc.studentId !== id);
    setData(STORAGE_KEYS.studentClasses, studentClasses);

    let attendance = getData(STORAGE_KEYS.attendance);
    attendance = attendance.filter(a => a.studentId !== id);
    setData(STORAGE_KEYS.attendance, attendance);

    loadStudents();
    showAlert('Student deleted successfully!', 'success');
}

function loadStudents(searchTerm) {
    let students = getData(STORAGE_KEYS.students);
    const tbody = $('#studentsTableBody');
    tbody.empty();

    // Filter by search term if provided
    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        students = students.filter(s => s.name.toLowerCase().includes(term));
    }

    if (students.length === 0) {
        tbody.html(emptyTableRow(5, 'No students found. Add your first student!'));
        return;
    }

    students.forEach(function (student, index) {
        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${student.name}</td>
                <td>${student.rollNo}</td>
                <td>${student.email}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1 btn-edit-student" data-id="${student.id}">Edit</button>
                    <button class="btn btn-sm btn-outline-danger btn-delete-student" data-id="${student.id}">Delete</button>
                </td>
            </tr>`;
        tbody.append(row);
    });
}

// ============================================
// CLASSES MODULE
// ============================================

function validateClassForm() {
    const className = $('#className').val().trim();
    const startDate = $('#classStartDate').val();
    const endDate = $('#classEndDate').val();

    if (!className) {
        showAlert('Class name is required.', 'danger');
        return false;
    }
    if (!startDate) {
        showAlert('Start date is required.', 'danger');
        return false;
    }
    if (!endDate) {
        showAlert('End date is required.', 'danger');
        return false;
    }
    if (endDate < startDate) {
        showAlert('End date cannot be before start date.', 'danger');
        return false;
    }
    return true;
}

function clearClassForm() {
    $('#classId').val('');
    $('#className').val('');
    $('#classStartDate').val('');
    $('#classEndDate').val('');
    $('#classFormTitle').text('Add Class');
    $('#classSubmitBtn').text('Save Class');
}

function saveClass() {
    if (!validateClassForm()) return;

    const classes = getData(STORAGE_KEYS.classes);
    const newClass = {
        id: crypto.randomUUID(),
        className: $('#className').val().trim(),
        startDate: $('#classStartDate').val(),
        endDate: $('#classEndDate').val()
    };
    classes.push(newClass);
    setData(STORAGE_KEYS.classes, classes);

    clearClassForm();
    loadClasses();
    showAlert('Class added successfully!', 'success');
}

function updateClass() {
    if (!validateClassForm()) return;

    const id = $('#classId').val();
    let classes = getData(STORAGE_KEYS.classes);
    const index = classes.findIndex(c => c.id === id);

    if (index === -1) {
        showAlert('Class not found.', 'danger');
        return;
    }

    classes[index] = {
        id: id,
        className: $('#className').val().trim(),
        startDate: $('#classStartDate').val(),
        endDate: $('#classEndDate').val()
    };
    setData(STORAGE_KEYS.classes, classes);

    clearClassForm();
    loadClasses();
    showAlert('Class updated successfully!', 'success');
}

function editClass(id) {
    const cls = getClassById(id);
    if (!cls) return;

    $('#classId').val(cls.id);
    $('#className').val(cls.className);
    $('#classStartDate').val(cls.startDate || '');
    $('#classEndDate').val(cls.endDate || '');
    $('#classFormTitle').text('Edit Class');
    $('#classSubmitBtn').text('Update Class');
}

function deleteClass(id) {
    let classes = getData(STORAGE_KEYS.classes);
    classes = classes.filter(c => c.id !== id);
    setData(STORAGE_KEYS.classes, classes);

    // Remove related assignments and attendance
    let studentClasses = getData(STORAGE_KEYS.studentClasses);
    studentClasses = studentClasses.filter(sc => sc.classId !== id);
    setData(STORAGE_KEYS.studentClasses, studentClasses);

    let attendance = getData(STORAGE_KEYS.attendance);
    attendance = attendance.filter(a => a.classId !== id);
    setData(STORAGE_KEYS.attendance, attendance);

    loadClasses();
    showAlert('Class deleted successfully!', 'success');
}

function loadClasses() {
    const classes = getData(STORAGE_KEYS.classes);
    const tbody = $('#classesTableBody');
    tbody.empty();

    if (classes.length === 0) {
        tbody.html(emptyTableRow(5, 'No classes found. Add your first class!'));
        return;
    }

    classes.forEach(function (cls, index) {
        const startDate = cls.startDate || '-';
        const endDate = cls.endDate || '-';
        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${cls.className}</td>
                <td>${startDate}</td>
                <td>${endDate}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary me-1 btn-edit-class" data-id="${cls.id}">Edit</button>
                    <button class="btn btn-sm btn-outline-danger btn-delete-class" data-id="${cls.id}">Delete</button>
                </td>
            </tr>`;
        tbody.append(row);
    });
}

// ============================================
// STUDENT CLASSES MODULE
// ============================================

function validateStudentClassForm() {
    const studentId = $('#scStudentId').val();
    const classId = $('#scClassId').val();

    if (!studentId) {
        showAlert('Please select a student.', 'danger');
        return false;
    }
    if (!classId) {
        showAlert('Please select a class.', 'danger');
        return false;
    }
    return true;
}

function isDuplicateAssignment(studentId, classId) {
    const studentClasses = getData(STORAGE_KEYS.studentClasses);
    return studentClasses.some(sc => sc.studentId === studentId && sc.classId === classId);
}

function saveStudentClass() {
    if (!validateStudentClassForm()) return;

    const studentId = $('#scStudentId').val();
    const classId = $('#scClassId').val();

    if (isDuplicateAssignment(studentId, classId)) {
        showAlert('This student is already assigned to this class.', 'warning');
        return;
    }

    const studentClasses = getData(STORAGE_KEYS.studentClasses);
    const assignment = {
        id: crypto.randomUUID(),
        studentId: studentId,
        classId: classId
    };
    studentClasses.push(assignment);
    setData(STORAGE_KEYS.studentClasses, studentClasses);

    $('#scStudentId').val('');
    $('#scClassId').val('');
    loadStudentClasses();
    showAlert('Student assigned to class successfully!', 'success');
}

function deleteStudentClass(id) {
    let studentClasses = getData(STORAGE_KEYS.studentClasses);
    studentClasses = studentClasses.filter(sc => sc.id !== id);
    setData(STORAGE_KEYS.studentClasses, studentClasses);
    loadStudentClasses();
    showAlert('Assignment removed successfully!', 'success');
}

function loadStudentClasses() {
    const studentClasses = getData(STORAGE_KEYS.studentClasses);
    const tbody = $('#studentClassesTableBody');
    tbody.empty();

    if (studentClasses.length === 0) {
        tbody.html(emptyTableRow(5, 'No assignments yet. Assign a student to a class!'));
        return;
    }

    studentClasses.forEach(function (sc, index) {
        const student = getStudentById(sc.studentId);
        const cls = getClassById(sc.classId);

        const studentName = student ? student.name : 'Unknown';
        const rollNo = student ? student.rollNo : '-';
        const className = cls ? cls.className : 'Unknown';

        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${studentName}</td>
                <td>${rollNo}</td>
                <td>${className}</td>
                <td>
                    <button class="btn btn-sm btn-outline-danger btn-delete-student-class" data-id="${sc.id}">Delete</button>
                </td>
            </tr>`;
        tbody.append(row);
    });
}

/** Get students assigned to a specific class */
function getStudentsInClass(classId) {
    const studentClasses = getData(STORAGE_KEYS.studentClasses);
    const studentIds = studentClasses
        .filter(sc => sc.classId === classId)
        .map(sc => sc.studentId);

    const students = getData(STORAGE_KEYS.students);
    return students.filter(s => studentIds.includes(s.id));
}

// ============================================
// ATTENDANCE MODULE
// ============================================

function loadAttendanceStudents() {
    const classId = $('#attClassId').val();
    const date = $('#attDate').val();
    const container = $('#attendanceCheckboxes');

    container.empty();
    $('#saveAttendanceWrapper').addClass('d-none');

    if (!classId) {
        showAlert('Please select a class.', 'danger');
        return;
    }
    if (!date) {
        showAlert('Please select a date.', 'danger');
        return;
    }

    const students = getStudentsInClass(classId);

    if (students.length === 0) {
        container.html('<p class="text-muted">No students assigned to this class.</p>');
        return;
    }

    const attendance = getData(STORAGE_KEYS.attendance);

    students.forEach(function (student) {
        // Check if attendance already exists for this student/class/date
        const existing = attendance.find(a =>
            a.studentId === student.id &&
            a.classId === classId &&
            a.attendanceDate === date
        );

        const checked = existing ? (existing.isPresent ? 'checked' : '') : 'checked';
        const disabled = existing ? 'disabled' : '';
        const note = existing ? '<small class="text-warning">(Already saved)</small>' : '';

        const row = `
            <div class="attendance-student-row">
                <div>
                    <strong>${student.name}</strong>
                    <span class="text-muted ms-2">(${student.rollNo})</span>
                    ${note}
                </div>
                <div class="form-check">
                    <input class="form-check-input att-checkbox" type="checkbox"
                        data-student-id="${student.id}"
                        id="att_${student.id}" ${checked} ${disabled}>
                    <label class="form-check-label" for="att_${student.id}">Present</label>
                </div>
            </div>`;
        container.append(row);
    });

    // Show save button only if there are unsaved students
    const hasUnsaved = students.some(s => !attendance.find(a =>
        a.studentId === s.id && a.classId === classId && a.attendanceDate === date
    ));
    if (hasUnsaved) {
        $('#saveAttendanceWrapper').removeClass('d-none');
    }
}

function saveAttendance() {
    const classId = $('#attClassId').val();
    const date = $('#attDate').val();

    if (!classId || !date) {
        showAlert('Please select class and date.', 'danger');
        return false;
    }

    const students = getStudentsInClass(classId);
    let attendance = getData(STORAGE_KEYS.attendance);
    let savedCount = 0;

    students.forEach(function (student) {
        // Skip if already recorded
        const exists = attendance.some(a =>
            a.studentId === student.id &&
            a.classId === classId &&
            a.attendanceDate === date
        );
        if (exists) return;

        const isPresent = $(`#att_${student.id}`).is(':checked');

        attendance.push({
            id: crypto.randomUUID(),
            studentId: student.id,
            classId: classId,
            attendanceDate: date,
            isPresent: isPresent
        });
        savedCount++;
    });

    if (savedCount === 0) {
        showAlert('Attendance already saved for all students on this date.', 'warning');
        return false;
    }

    setData(STORAGE_KEYS.attendance, attendance);
    loadAttendance();
    loadAttendanceStudents();
    showAlert(`Attendance saved for ${savedCount} student(s)!`, 'success');
    return false; // prevent form submit reload
}

function editAttendance(id) {
    const attendance = getData(STORAGE_KEYS.attendance);
    const record = attendance.find(a => a.id === id);
    if (!record) return;

    const student = getStudentById(record.studentId);
    const cls = getClassById(record.classId);

    $('#editAttendanceId').val(record.id);
    $('#editAttStudentName').val(student ? student.name : 'Unknown');
    $('#editAttClassName').val(cls ? cls.className : 'Unknown');
    $('#editAttDate').val(record.attendanceDate);
    $('#editAttIsPresent').prop('checked', record.isPresent);

    const modal = new bootstrap.Modal(document.getElementById('editAttendanceModal'));
    modal.show();
}

function updateAttendance() {
    const id = $('#editAttendanceId').val();
    let attendance = getData(STORAGE_KEYS.attendance);
    const index = attendance.findIndex(a => a.id === id);

    if (index === -1) {
        showAlert('Attendance record not found.', 'danger');
        return;
    }

    attendance[index].isPresent = $('#editAttIsPresent').is(':checked');
    setData(STORAGE_KEYS.attendance, attendance);

    bootstrap.Modal.getInstance(document.getElementById('editAttendanceModal')).hide();
    loadAttendance();
    showAlert('Attendance updated successfully!', 'success');
}

function loadAttendance() {
    const attendance = getData(STORAGE_KEYS.attendance);
    const tbody = $('#attendanceTableBody');
    tbody.empty();

    if (attendance.length === 0) {
        tbody.html(emptyTableRow(6, 'No attendance records yet.'));
        return;
    }

    // Sort by date descending
    const sorted = [...attendance].sort((a, b) => b.attendanceDate.localeCompare(a.attendanceDate));

    sorted.forEach(function (record, index) {
        const student = getStudentById(record.studentId);
        const cls = getClassById(record.classId);

        const studentName = student ? student.name : 'Unknown';
        const className = cls ? cls.className : 'Unknown';
        const status = record.isPresent
            ? '<span class="badge badge-present">Present</span>'
            : '<span class="badge badge-absent">Absent</span>';

        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${studentName}</td>
                <td>${className}</td>
                <td>${record.attendanceDate}</td>
                <td>${status}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary btn-edit-attendance" data-id="${record.id}">Edit</button>
                </td>
            </tr>`;
        tbody.append(row);
    });
}

// ============================================
// REPORTS MODULE
// ============================================

/** A. Student Attendance Summary */
function generateStudentSummary() {
    const studentId = $('#reportStudentId').val();
    const container = $('#studentSummaryResult');

    if (!studentId) {
        showAlert('Please select a student.', 'danger');
        return;
    }

    const student = getStudentById(studentId);
    const attendance = getData(STORAGE_KEYS.attendance).filter(a => a.studentId === studentId);

    const totalPresent = attendance.filter(a => a.isPresent).length;
    const totalAbsent = attendance.filter(a => !a.isPresent).length;
    const total = totalPresent + totalAbsent;
    const percentage = total > 0 ? ((totalPresent / total) * 100).toFixed(1) : '0.0';

    container.html(`
        <div class="row g-3">
            <div class="col-md-12">
                <h6>Summary for: <strong>${student.name}</strong> (${student.rollNo})</h6>
            </div>
            <div class="col-md-4">
                <div class="card summary-card present p-3">
                    <h6 class="text-muted">Total Present</h6>
                    <h3 class="text-success mb-0">${totalPresent}</h3>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card summary-card absent p-3">
                    <h6 class="text-muted">Total Absent</h6>
                    <h3 class="text-danger mb-0">${totalAbsent}</h3>
                </div>
            </div>
            <div class="col-md-4">
                <div class="card summary-card percentage p-3">
                    <h6 class="text-muted">Attendance %</h6>
                    <h3 class="text-warning mb-0">${percentage}%</h3>
                </div>
            </div>
        </div>
    `);
}

/** B. Class Monthly Report */
function generateClassMonthlyReport() {
    const classId = $('#reportClassId').val();
    const month = $('#reportMonth').val(); // format: YYYY-MM
    const tbody = $('#classMonthlyTableBody');
    tbody.empty();

    if (!classId) {
        showAlert('Please select a class.', 'danger');
        return;
    }
    if (!month) {
        showAlert('Please select a month.', 'danger');
        return;
    }

    const attendance = getData(STORAGE_KEYS.attendance).filter(a => {
        return a.classId === classId && a.attendanceDate.startsWith(month);
    });

    if (attendance.length === 0) {
        tbody.html(emptyTableRow(4, 'No attendance records for this class in the selected month.'));
        return;
    }

    attendance.sort((a, b) => a.attendanceDate.localeCompare(b.attendanceDate));

    attendance.forEach(function (record, index) {
        const student = getStudentById(record.studentId);
        const studentName = student ? student.name : 'Unknown';
        const status = record.isPresent
            ? '<span class="badge badge-present">Present</span>'
            : '<span class="badge badge-absent">Absent</span>';

        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${studentName}</td>
                <td>${record.attendanceDate}</td>
                <td>${status}</td>
            </tr>`;
        tbody.append(row);
    });
}

/** C. Overall Attendance Report */
function loadOverallReport() {
    const studentClasses = getData(STORAGE_KEYS.studentClasses);
    const attendance = getData(STORAGE_KEYS.attendance);
    const tbody = $('#overallReportTableBody');
    tbody.empty();

    if (studentClasses.length === 0) {
        tbody.html(emptyTableRow(6, 'No student-class assignments found.'));
        return;
    }

    studentClasses.forEach(function (sc, index) {
        const student = getStudentById(sc.studentId);
        const cls = getClassById(sc.classId);

        const studentName = student ? student.name : 'Unknown';
        const className = cls ? cls.className : 'Unknown';

        // Count attendance for this student in this class
        const records = attendance.filter(a =>
            a.studentId === sc.studentId && a.classId === sc.classId
        );
        const totalPresent = records.filter(a => a.isPresent).length;
        const totalAbsent = records.filter(a => !a.isPresent).length;
        const total = totalPresent + totalAbsent;
        const percentage = total > 0 ? ((totalPresent / total) * 100).toFixed(1) + '%' : 'N/A';

        const row = `
            <tr>
                <td>${index + 1}</td>
                <td>${studentName}</td>
                <td>${className}</td>
                <td>${totalPresent}</td>
                <td>${totalAbsent}</td>
                <td>${percentage}</td>
            </tr>`;
        tbody.append(row);
    });
}

// ============================================
// DELETE CONFIRMATION HANDLER
// ============================================

function handleConfirmDelete() {
    const { type, id } = pendingDelete;

    if (type === 'student') deleteStudent(id);
    else if (type === 'class') deleteClass(id);
    else if (type === 'studentClass') deleteStudentClass(id);

    pendingDelete = { type: null, id: null };
    bootstrap.Modal.getInstance(document.getElementById('deleteModal')).hide();
}

// ============================================
// INITIALIZE APP
// ============================================

$(document).ready(function () {

    // ----- Navigation -----
    $('.nav-link[data-section]').on('click', function (e) {
        e.preventDefault();
        showSection($(this).data('section'));
    });

    // ----- Students -----
    $('#studentForm').on('submit', function (e) {
        e.preventDefault();
        const editId = $('#studentId').val();
        if (editId) {
            updateStudent();
        } else {
            saveStudent();
        }
    });

    $('#studentClearBtn').on('click', clearStudentForm);

    $('#studentSearch').on('input', function () {
        loadStudents($(this).val().trim());
    });

    $(document).on('click', '.btn-edit-student', function () {
        editStudent($(this).data('id'));
    });

    $(document).on('click', '.btn-delete-student', function () {
        const id = $(this).data('id');
        const student = getStudentById(id);
        openDeleteModal('student', id, `Delete student "${student.name}"? This will also remove their assignments and attendance.`);
    });

    // ----- Classes -----
    $('#classForm').on('submit', function (e) {
        e.preventDefault();
        const editId = $('#classId').val();
        if (editId) {
            updateClass();
        } else {
            saveClass();
        }
    });

    $('#classClearBtn').on('click', clearClassForm);

    $(document).on('click', '.btn-edit-class', function () {
        editClass($(this).data('id'));
    });

    $(document).on('click', '.btn-delete-class', function () {
        const id = $(this).data('id');
        const cls = getClassById(id);
        openDeleteModal('class', id, `Delete class "${cls.className}"? This will also remove assignments and attendance for this class.`);
    });

    // ----- Student Classes -----
    $('#studentClassForm').on('submit', function (e) {
        e.preventDefault();
        saveStudentClass();
    });

    $(document).on('click', '.btn-delete-student-class', function () {
        const id = $(this).data('id');
        openDeleteModal('studentClass', id, 'Remove this student-class assignment?');
    });

    // ----- Attendance -----
    $('#loadStudentsBtn').on('click', loadAttendanceStudents);

    $('#attendanceForm').on('submit', function (e) {
        e.preventDefault();
        saveAttendance();
    });

    $(document).on('click', '.btn-edit-attendance', function () {
        editAttendance($(this).data('id'));
    });

    $('#updateAttendanceBtn').on('click', updateAttendance);

    // ----- Reports -----
    $('#studentSummaryBtn').on('click', generateStudentSummary);
    $('#classMonthlyBtn').on('click', generateClassMonthlyReport);
    $('#overallReportBtn').on('click', loadOverallReport);

    // ----- Delete modal -----
    $('#confirmDeleteBtn').on('click', handleConfirmDelete);

    // ----- Load initial data -----
    loadStudents();
    $('#attDate').val(new Date().toISOString().split('T')[0]);

    // Set default month for reports
    const now = new Date();
    const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    $('#reportMonth').val(monthStr);
});
