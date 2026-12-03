/* ==========================================
   STUDENT PERFORMANCE ANALYZER - SCRIPT
   ========================================== */

// 1. MOCK DATABASE SEEDING SYSTEM
const DEFAULT_STUDENTS = [
  { name: "Aarav Sharma", email: "aarav@college.edu", branch: "Computer Science", semester: "Semester 5", cgpa: 9.80, attendance: 95, internals: 96, assignment: 98, studyHours: 18, registrationDate: "10/01/2026" },
  { name: "Priya Reddy", email: "priya@college.edu", branch: "Information Technology", semester: "Semester 5", cgpa: 9.60, attendance: 94, internals: 92, assignment: 95, studyHours: 16, registrationDate: "12/01/2026" },
  { name: "Rahul Verma", email: "rahul@college.edu", branch: "Computer Science", semester: "Semester 3", cgpa: 9.50, attendance: 91, internals: 90, assignment: 93, studyHours: 15, registrationDate: "15/01/2026" },
  { name: "Sneha Patel", email: "sneha@college.edu", branch: "Electronics & Communication", semester: "Semester 6", cgpa: 9.42, attendance: 89, internals: 88, assignment: 92, studyHours: 14, registrationDate: "18/01/2026" },
  { name: "Rohan Gupta", email: "rohan@college.edu", branch: "Information Technology", semester: "Semester 4", cgpa: 9.35, attendance: 88, internals: 86, assignment: 91, studyHours: 13, registrationDate: "20/01/2026" },
  { name: "Amit Kumar", email: "amit@college.edu", branch: "Civil Eng.", semester: "Semester 2", cgpa: 5.40, attendance: 62, internals: 55, assignment: 58, studyHours: 6, registrationDate: "22/01/2026" },
  { name: "Pooja Das", email: "pooja@college.edu", branch: "Mechanical Eng.", semester: "Semester 4", cgpa: 6.80, attendance: 74, internals: 68, assignment: 70, studyHours: 8, registrationDate: "25/01/2026" }
];

const DEFAULT_USERS = [
  { email: "teacher@college.edu", password: "teacher123", name: "Prof. Goutham", role: "teacher" },
  { email: "student@college.edu", password: "student123", name: "Aarav Sharma", role: "student" }
];

// Seed databases if they do not exist
if (!localStorage.getItem('students')) {
  localStorage.setItem('students', JSON.stringify(DEFAULT_STUDENTS));
}
if (!localStorage.getItem('users')) {
  localStorage.setItem('users', JSON.stringify(DEFAULT_USERS));
}

// Global Chart References
let studentCompChartRef = null;
let teacherGradeChartRef = null;
let teacherBranchChartRef = null;

// DOMContentLoaded Entrypoint
document.addEventListener('DOMContentLoaded', () => {
  // Enforce Role-Based Page Access Guards before executing script rendering
  enforceRoleGuards();

  // Render Lucide Icons
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Initialize Navigation bar states
  setupNavigation();

  // Page Specific Inits
  const pathname = window.location.pathname;
  if (document.getElementById('loginForm')) {
    initLoginPage();
  }
  if (document.getElementById('signupForm')) {
    initSignupPage();
  }
  if (document.getElementById('studentAnalysisForm')) {
    initStudentPage();
  }
  if (document.getElementById('teacherTableBody')) {
    initTeacherPage();
  }
  if (document.getElementById('chatBodyContainer')) {
    initChatbotPage();
  }
});

/* ==========================================
   ROLE-BASED AUTHENTICATION ACCESS GUARDS
   ========================================== */
function enforceRoleGuards() {
  const pathname = window.location.pathname;
  const user = getCurrentUser();

  // Protect student dashboard
  if (pathname.includes('student.html')) {
    if (!user) {
      window.location.href = 'login.html?role=student';
    } else if (user.role !== 'student') {
      window.location.href = 'teacher.html';
    }
  }

  // Protect teacher dashboard
  if (pathname.includes('teacher.html')) {
    if (!user) {
      window.location.href = 'login.html?role=teacher';
    } else if (user.role !== 'teacher') {
      window.location.href = 'student.html';
    }
  }
}

/* ==========================================
   NAVIGATION AND SESSION UTILITIES
   ========================================== */
function setupNavigation() {
  const container = document.getElementById('authNavContainer');
  if (!container) return;

  const currentUser = getCurrentUser();

  if (currentUser) {
    container.innerHTML = `
      <div class="nav-user">
        <div style="text-align: right;">
          <div class="nav-user-name">${currentUser.name}</div>
          <div class="nav-user-role">${currentUser.role}</div>
        </div>
        <button id="logoutBtn" class="btn btn-secondary btn-danger" style="padding: 6px 12px; color:#ffffff; font-size:12px;">
          <i data-lucide="log-out" style="width: 12px; height: 12px;"></i> Logout
        </button>
      </div>
    `;

    document.getElementById('logoutBtn').addEventListener('click', () => {
      logout();
    });
  } else {
    container.innerHTML = `
      <a href="login.html" class="btn btn-secondary" style="padding: 6px 14px;">Sign In</a>
    `;
  }

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }
}

function getCurrentUser() {
  const user = localStorage.getItem('currentUser');
  return user ? JSON.parse(user) : null;
}

function logout() {
  localStorage.removeItem('currentUser');
  showToast("Logged out successfully.", "info");
  setTimeout(() => {
    window.location.href = 'index.html';
  }, 800);
}

function showToast(message, type = 'info') {
  const toastContainer = document.getElementById('toastContainer');
  if (!toastContainer) return;

  const toast = document.createElement('div');
  toast.className = 'toast';

  let iconName = 'info';
  if (type === 'success') iconName = 'check-circle';
  if (type === 'warning') iconName = 'alert-triangle';
  if (type === 'danger') iconName = 'x-circle';

  toast.innerHTML = `
    <i data-lucide="${iconName}"></i>
    <span>${message}</span>
  `;

  toastContainer.appendChild(toast);
  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  setTimeout(() => {
    toast.remove();
  }, 3000);
}

/* ==========================================
   METRIC CALCULATION ENGINE
   ========================================== */
function calculateMetrics(student) {
  const cgpa = parseFloat(student.cgpa || 0);
  const attendance = parseFloat(student.attendance || 0);
  const internals = parseFloat(student.internals || 0);
  const assignment = parseFloat(student.assignment || 0);
  const studyHours = parseFloat(student.studyHours || 0);

  // Formula weighs: CGPA 40%, Attendance 20%, Internals 20%, Assignment 20%
  const normalizedCgpa = (cgpa / 10) * 100;
  let score = (normalizedCgpa * 0.4) + (attendance * 0.2) + (internals * 0.2) + (assignment * 0.2);

  // Study Hours bonus/penalty
  if (studyHours > 12) score += 2;
  else if (studyHours < 6) score -= 2;

  score = Math.min(100, Math.max(0, Math.round(score)));

  // Grade Selection
  let grade = 'F';
  if (score >= 90) grade = 'A';
  else if (score >= 80) grade = 'B';
  else if (score >= 70) grade = 'C';
  else if (score >= 60) grade = 'D';

  // Risk Level Selection
  let riskLevel = 'Low';
  if (attendance < 75 || score < 60) {
    riskLevel = 'High';
  } else if (attendance < 85 || score < 75) {
    riskLevel = 'Medium';
  }

  // Strengths
  const strengths = [];
  if (cgpa >= 8.5) strengths.push(`Excellent cumulative CGPA (${cgpa.toFixed(2)} / 10.0)`);
  if (attendance >= 90) strengths.push(`Consistent classroom attendance record (${attendance}%)`);
  if (assignment >= 90) strengths.push(`Outstanding assignment completions (${assignment}%)`);
  if (internals >= 85) strengths.push(`High internal assessment scoring levels (${internals}%)`);
  if (studyHours >= 14) strengths.push(`Excellent weekly study commitment (${studyHours} hrs/week)`);
  if (strengths.length === 0) strengths.push("Consistent base performance parameters.");

  // Weaknesses
  const weaknesses = [];
  if (cgpa < 7.0) weaknesses.push(`Sub-average CGPA status (${cgpa.toFixed(2)} / 10.0)`);
  if (attendance < 75) weaknesses.push(`Critical attendance level (${attendance}%)`);
  if (assignment < 75) weaknesses.push(`Unsubmitted homework workloads (${assignment}%)`);
  if (internals < 70) weaknesses.push(`Below target internal test ratings (${internals}%)`);
  if (studyHours < 8) weaknesses.push(`Insufficient study hours allocation (${studyHours} hrs/week)`);
  if (weaknesses.length === 0) weaknesses.push("No immediate bottleneck indicators flagged.");

  // Recommendations
  const recommendations = [];
  if (attendance < 80) {
    recommendations.push({
      title: "Improve attendance",
      desc: "Prioritize attending morning lectures. Attendance rates below 75% impact internal marks and core comprehension."
    });
  }
  if (studyHours < 10) {
    recommendations.push({
      title: "Increase weekly study hours",
      desc: "Dedicate an extra 4-5 hours per week focusing specifically on practice worksheets."
    });
  }
  if (assignment < 80) {
    recommendations.push({
      title: "Complete assignments on time",
      desc: "Resolve overdue submission lists to recover 20% of your performance score metrics."
    });
  }
  if (internals < 75) {
    recommendations.push({
      title: "Focus on weak subjects",
      desc: "Consult course instructors to identify and revise conceptual gaps prior to end-semester testing."
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      title: "Maintain consistency",
      desc: "Maintain your active pacing! Engage in peer study circles or advanced workshop offerings."
    });
  }

  return {
    score,
    grade,
    riskLevel,
    strengths,
    weaknesses,
    recommendations
  };
}

/* ==========================================
   AUTHENTICATION PAGE HANDLERS (LOGIN & SIGNUP)
   ========================================== */
function initLoginPage() {
  const form = document.getElementById('loginForm');
  const roleSelector = document.getElementById('loginRoleSelector');
  const formTitle = document.getElementById('loginFormTitle');
  const formSubtitle = document.getElementById('loginFormSubtitle');

  const linkStudent = document.getElementById('quickLinkStudentLogin');
  const linkTeacher = document.getElementById('quickLinkTeacherLogin');

  let selectedRole = 'student';

  const updateLoginUI = (role) => {
    selectedRole = role;

    // Toggle active classes on role toggle buttons
    roleSelector.querySelectorAll('.role-btn').forEach(btn => {
      if (btn.getAttribute('data-role') === role) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    // Update text
    if (role === 'teacher') {
      formTitle.textContent = "Teacher Login";
      formSubtitle.textContent = "Access the educator administration workspace";
    } else {
      formTitle.textContent = "Student Login";
      formSubtitle.textContent = "Access your academic progress and analysis tools";
    }
  };

  // Check query parameters for initial role loading (?role=teacher)
  const params = new URLSearchParams(window.location.search);
  const initialRole = params.get('role');
  if (initialRole === 'teacher' || initialRole === 'student') {
    updateLoginUI(initialRole);
  }

  // Toggler button events
  if (roleSelector) {
    roleSelector.addEventListener('click', (e) => {
      if (e.target.classList.contains('role-btn')) {
        updateLoginUI(e.target.getAttribute('data-role'));
      }
    });
  }

  // Quick link click listeners
  if (linkStudent) {
    linkStudent.addEventListener('click', (e) => {
      e.preventDefault();
      updateLoginUI('student');
    });
  }
  if (linkTeacher) {
    linkTeacher.addEventListener('click', (e) => {
      e.preventDefault();
      updateLoginUI('teacher');
    });
  }

  // Submit Listener
  if (form) {
    form.addEventListener('submit', () => {
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value.trim();

      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const match = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password && u.role === selectedRole);

      if (match) {
        localStorage.setItem('currentUser', JSON.stringify(match));
        showToast(`Welcome back, ${match.name}!`, "success");
        setTimeout(() => {
          if (match.role === 'teacher') {
            window.location.href = 'teacher.html';
          } else {
            window.location.href = 'student.html';
          }
        }, 800);
      } else {
        showToast(`Invalid credentials for ${selectedRole === 'student' ? 'Student' : 'Teacher'} portal.`, "danger");
      }
    });
  }
}

function initSignupPage() {
  const form = document.getElementById('signupForm');
  const roleSelector = document.getElementById('signupRoleSelector');
  const formTitle = document.getElementById('signupFormTitle');
  const formSubtitle = document.getElementById('signupFormSubtitle');
  const studentFields = document.getElementById('studentFieldsContainer');

  const linkStudent = document.getElementById('quickLinkStudentSignup');
  const linkTeacher = document.getElementById('quickLinkTeacherSignup');

  let selectedRole = 'student';

  const updateSignupUI = (role) => {
    selectedRole = role;

    roleSelector.querySelectorAll('.role-btn').forEach(btn => {
      if (btn.getAttribute('data-role') === role) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    if (role === 'teacher') {
      formTitle.textContent = "Teacher Sign Up";
      formSubtitle.textContent = "Create an educator administrative workspace account";
      if (studentFields) studentFields.style.display = 'none';
      document.getElementById('signupBranch').required = false;
      document.getElementById('signupSemester').required = false;
    } else {
      formTitle.textContent = "Student Sign Up";
      formSubtitle.textContent = "Create an account to track your academic progress";
      if (studentFields) studentFields.style.display = 'block';
      document.getElementById('signupBranch').required = true;
      document.getElementById('signupSemester').required = true;
    }
  };

  const params = new URLSearchParams(window.location.search);
  const initialRole = params.get('role');
  if (initialRole === 'teacher' || initialRole === 'student') {
    updateSignupUI(initialRole);
  }

  if (roleSelector) {
    roleSelector.addEventListener('click', (e) => {
      if (e.target.classList.contains('role-btn')) {
        updateSignupUI(e.target.getAttribute('data-role'));
      }
    });
  }

  if (linkStudent) {
    linkStudent.addEventListener('click', (e) => {
      e.preventDefault();
      updateSignupUI('student');
    });
  }
  if (linkTeacher) {
    linkTeacher.addEventListener('click', (e) => {
      e.preventDefault();
      updateSignupUI('teacher');
    });
  }

  // Submit Handler
  if (form) {
    form.addEventListener('submit', () => {
      const name = document.getElementById('signupName').value.trim();
      const email = document.getElementById('signupEmail').value.trim();
      const password = document.getElementById('signupPassword').value.trim();

      const users = JSON.parse(localStorage.getItem('users') || '[]');

      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        showToast("Email address already registered.", "warning");
        return;
      }

      const newUser = { email, password, name, role: selectedRole };

      if (selectedRole === 'student') {
        const branch = document.getElementById('signupBranch').value;
        const semester = document.getElementById('signupSemester').value;
        newUser.branch = branch;
        newUser.semester = semester;

        // 1. Save credentials to users list
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        // 2. Propagation: Instantly add new student to Teacher Dashboard student list
        const studentRegistry = JSON.parse(localStorage.getItem('students') || '[]');
        const newStudentProfile = {
          name: name,
          email: email,
          branch: branch,
          semester: semester,
          cgpa: 0.00,
          attendance: 0,
          internals: 0,
          assignment: 0,
          studyHours: 0,
          registrationDate: new Date().toLocaleDateString('en-GB')
        };
        studentRegistry.push(newStudentProfile);
        localStorage.setItem('students', JSON.stringify(studentRegistry));

        // Auto sign-in and redirect student to portal
        localStorage.setItem('currentUser', JSON.stringify(newUser));
        showToast("Account registered! Opening portal...", "success");
        setTimeout(() => {
          window.location.href = 'student.html';
        }, 800);

      } else {
        // Teacher Signup: Save and redirect to Teacher Login page
        users.push(newUser);
        localStorage.setItem('users', JSON.stringify(users));

        showToast("Teacher registered successfully!", "success");
        setTimeout(() => {
          window.location.href = 'login.html?role=teacher';
        }, 1000);
      }
    });
  }
}

/* ==========================================
   STUDENT PORTAL LOGIC
   ========================================== */
function initStudentPage() {
  const form = document.getElementById('studentAnalysisForm');
  if (!form) return;

  const emptyState = document.getElementById('analysisEmptyState');
  const loadingState = document.getElementById('analysisLoadingState');
  const resultContent = document.getElementById('analysisResultContent');

  const currentUser = getCurrentUser();
  if (!currentUser) return;

  // Retrieve student record matching currentUser
  const studentsList = JSON.parse(localStorage.getItem('students') || '[]');
  let activeStudent = studentsList.find(s => s.email && s.email.toLowerCase() === currentUser.email.toLowerCase());

  if (!activeStudent) {
    // Check by name if email is absent
    activeStudent = studentsList.find(s => s.name.toLowerCase() === currentUser.name.toLowerCase());
  }

  // If found, populate profile card and prefill form inputs
  if (activeStudent) {
    // Populate profile card elements
    updateStudentProfileCard(activeStudent);

    // Prefill form inputs
    document.getElementById('studentName').value = activeStudent.name;
    document.getElementById('studentBranch').value = activeStudent.branch || "";
    document.getElementById('studentSemester').value = activeStudent.semester || "";
    document.getElementById('studentCgpa').value = activeStudent.cgpa > 0 ? activeStudent.cgpa : "";
    document.getElementById('studentAttendance').value = activeStudent.attendance > 0 ? activeStudent.attendance : "";
    document.getElementById('studentInternals').value = activeStudent.internals > 0 ? activeStudent.internals : "";
    document.getElementById('studentAssignment').value = activeStudent.assignment > 0 ? activeStudent.assignment : "";
    document.getElementById('studentStudyHours').value = activeStudent.studyHours > 0 ? activeStudent.studyHours : "";

    // Display saved academic data instantly after login
    if (activeStudent.cgpa > 0 || activeStudent.attendance > 0) {
      const savedAnalytics = calculateMetrics(activeStudent);
      renderStudentAnalysis(savedAnalytics, activeStudent);
      emptyState.style.display = 'none';
      resultContent.style.display = 'block';
    }
  } else {
    // Seed new student profile elements
    const initialStudent = {
      name: currentUser.name,
      email: currentUser.email,
      branch: currentUser.branch || "",
      semester: currentUser.semester || "",
      cgpa: 0,
      attendance: 0,
      internals: 0,
      assignment: 0,
      studyHours: 0,
      registrationDate: new Date().toLocaleDateString('en-GB')
    };
    updateStudentProfileCard(initialStudent);

    document.getElementById('studentName').value = currentUser.name;
    if (currentUser.branch) document.getElementById('studentBranch').value = currentUser.branch;
    if (currentUser.semester) document.getElementById('studentSemester').value = currentUser.semester;
  }

  // Form Submission
  form.addEventListener('submit', () => {
    const name = document.getElementById('studentName').value.trim();
    const branch = document.getElementById('studentBranch').value;
    const semester = document.getElementById('studentSemester').value;
    const cgpa = parseFloat(document.getElementById('studentCgpa').value);
    const attendance = parseFloat(document.getElementById('studentAttendance').value);
    const internals = parseFloat(document.getElementById('studentInternals').value);
    const assignment = parseFloat(document.getElementById('studentAssignment').value);
    const studyHours = parseFloat(document.getElementById('studentStudyHours').value);

    // Toggle loader
    emptyState.style.display = 'none';
    resultContent.style.display = 'none';
    loadingState.style.display = 'block';

    setTimeout(() => {
      const registry = JSON.parse(localStorage.getItem('students') || '[]');

      // Locate active student profile
      let targetIdx = registry.findIndex(s => s.email && s.email.toLowerCase() === currentUser.email.toLowerCase());
      if (targetIdx === -1) {
        targetIdx = registry.findIndex(s => s.name.toLowerCase() === name.toLowerCase());
      }

      const updatedRecord = {
        name,
        email: currentUser.email,
        branch,
        semester,
        cgpa,
        attendance,
        internals,
        assignment,
        studyHours,
        registrationDate: (targetIdx !== -1 && registry[targetIdx].registrationDate) ? registry[targetIdx].registrationDate : new Date().toLocaleDateString('en-GB')
      };

      if (targetIdx !== -1) {
        registry[targetIdx] = updatedRecord;
      } else {
        registry.push(updatedRecord);
      }
      localStorage.setItem('students', JSON.stringify(registry));

      // Re-render Profile Card
      updateStudentProfileCard(updatedRecord);

      // Render analysis outputs
      const computedMetrics = calculateMetrics(updatedRecord);
      renderStudentAnalysis(computedMetrics, updatedRecord);

      loadingState.style.display = 'none';
      resultContent.style.display = 'block';

      showToast("Profile metrics recalculated and saved!", "success");
    }, 1200);
  });
}

function updateStudentProfileCard(student) {
  const profileCard = document.getElementById('studentProfileCard');
  if (!profileCard) return;

  const initials = student.name ? student.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() : "ST";

  document.getElementById('profileInitials').textContent = initials;
  document.getElementById('profileName').textContent = student.name || "Aarav Sharma";
  document.getElementById('profileEmail').textContent = student.email || "student@college.edu";
  document.getElementById('profileBranch').textContent = student.branch || "--";
  document.getElementById('profileSemester').textContent = student.semester || "--";
  document.getElementById('profileRegDate').textContent = student.registrationDate || new Date().toLocaleDateString('en-GB');
}

function renderStudentAnalysis(analytics, student) {
  document.getElementById('resPerformanceScore').textContent = `${analytics.score}%`;
  document.getElementById('resPredictedGrade').textContent = `Grade ${analytics.grade}`;

  const riskEl = document.getElementById('resRiskLevel');
  riskEl.textContent = `${analytics.riskLevel} Risk`;
  riskEl.className = 'badge';
  if (analytics.riskLevel === 'Low') riskEl.classList.add('badge-success');
  else if (analytics.riskLevel === 'Medium') riskEl.classList.add('badge-warning');
  else riskEl.classList.add('badge-danger');

  // Populate Strengths list
  const strengthsContainer = document.getElementById('resStrengths');
  strengthsContainer.innerHTML = analytics.strengths.map(s => `<div style="margin-bottom:6px;">• ${s}</div>`).join('');

  // Populate Weaknesses list
  const weaknessesContainer = document.getElementById('resWeaknesses');
  weaknessesContainer.innerHTML = analytics.weaknesses.map(w => `<div style="margin-bottom:6px;">• ${w}</div>`).join('');

  // Populate Recommendations list
  const recContainer = document.getElementById('resRecommendations');
  recContainer.innerHTML = analytics.recommendations.map(r => `
    <div class="rec-item">
      <div class="rec-icon"><i data-lucide="lightbulb" style="width:16px; height:16px;"></i></div>
      <div class="rec-info">
        <h4>${r.title}</h4>
        <p>${r.desc}</p>
      </div>
    </div>
  `).join('');

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Draw Comparison Chart
  drawStudentComparisonChart(student.attendance, student.internals, student.assignment);
}

function drawStudentComparisonChart(att, inter, assign) {
  const ctx = document.getElementById('studentComparisonChart');
  if (!ctx) return;

  if (studentCompChartRef) {
    studentCompChartRef.destroy();
  }

  studentCompChartRef = new Chart(ctx.getContext('2d'), {
    type: 'bar',
    data: {
      labels: ['Attendance (%)', 'Internals (%)', 'Assignments (%)'],
      datasets: [
        {
          label: 'Your Metrics',
          data: [att, inter, assign],
          backgroundColor: '#4f46e5',
          borderRadius: 6,
          barThickness: 20
        },
        {
          label: 'Class Average',
          data: [85, 78, 82],
          backgroundColor: '#94a3b8',
          borderRadius: 6,
          barThickness: 20
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { font: { family: 'Inter', size: 10 } }
        }
      },
      scales: {
        y: {
          min: 0,
          max: 100,
          ticks: { font: { family: 'Inter', size: 10 } }
        },
        x: {
          ticks: { font: { family: 'Inter', size: 10 } }
        }
      }
    }
  });
}

/* ==========================================
   TEACHER PORTAL LOGIC
   ========================================== */
function initTeacherPage() {
  const addBtn = document.getElementById('addStudentBtn');
  const modal = document.getElementById('addStudentModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const addForm = document.getElementById('addStudentForm');

  const searchInput = document.getElementById('teacherSearch');
  const branchFilter = document.getElementById('filterBranch');
  const semFilter = document.getElementById('filterSemester');
  const riskFilter = document.getElementById('filterRisk');
  const sortCgpa = document.getElementById('sortCgpa');

  const downloadBtn = document.getElementById('teacherDownloadBtn');

  // Load and render initial student list
  reloadTeacherDashboard();

  // Search, Filter and Sort event listeners
  if (searchInput) searchInput.addEventListener('input', reloadTeacherDashboard);
  if (branchFilter) branchFilter.addEventListener('change', reloadTeacherDashboard);
  if (semFilter) semFilter.addEventListener('change', reloadTeacherDashboard);
  if (riskFilter) riskFilter.addEventListener('change', reloadTeacherDashboard);
  if (sortCgpa) sortCgpa.addEventListener('change', reloadTeacherDashboard);

  // Modal event listeners
  if (addBtn && modal) {
    addBtn.addEventListener('click', () => modal.classList.add('open'));
  }

  const closeModalFunc = () => {
    if (modal) {
      modal.classList.remove('open');
      addForm.reset();
    }
  };

  if (closeBtn) closeBtn.addEventListener('click', closeModalFunc);
  if (cancelBtn) cancelBtn.addEventListener('click', closeModalFunc);

  if (addForm) {
    addForm.addEventListener('submit', () => {
      const name = document.getElementById('newStudentName').value.trim();
      const email = document.getElementById('newStudentEmail').value.trim();
      const branch = document.getElementById('newStudentBranch').value;
      const semester = document.getElementById('newStudentSemester').value;
      const cgpa = parseFloat(document.getElementById('newStudentCgpa').value);
      const attendance = parseFloat(document.getElementById('newStudentAttendance').value);
      const internals = parseFloat(document.getElementById('newStudentInternals').value);
      const assignment = parseFloat(document.getElementById('newStudentAssignment').value);
      const studyHours = parseFloat(document.getElementById('newStudentStudyHours').value);

      const newStudentObj = {
        name,
        email,
        branch,
        semester,
        cgpa,
        attendance,
        internals,
        assignment,
        studyHours,
        registrationDate: new Date().toLocaleDateString('en-GB')
      };

      const studentsList = JSON.parse(localStorage.getItem('students') || '[]');
      studentsList.push(newStudentObj);
      localStorage.setItem('students', JSON.stringify(studentsList));

      closeModalFunc();
      reloadTeacherDashboard();
      showToast(`Student record for ${name} created.`, "success");
    });
  }

  // Report Download Listener
  if (downloadBtn) {
    downloadBtn.addEventListener('click', () => {
      showToast("Compiling registry report file...", "info");

      const currentList = getFilteredStudentsList();
      if (currentList.length === 0) {
        showToast("No registry records found to download.", "warning");
        return;
      }

      setTimeout(() => {
        const csvRows = [
          ["Student Name", "Email Address", "Branch", "Semester", "CGPA", "Attendance (%)", "Internals (%)", "Assignment (%)", "Study Hours (Weekly)", "Performance Score", "Predicted Grade", "Risk Level", "Registration Date"]
        ];

        currentList.forEach(s => {
          const stats = calculateMetrics(s);
          csvRows.push([
            s.name,
            s.email || "N/A",
            s.branch,
            s.semester,
            s.cgpa.toFixed(2),
            s.attendance,
            s.internals,
            s.assignment,
            s.studyHours,
            stats.score,
            stats.grade,
            stats.riskLevel,
            s.registrationDate || "N/A"
          ]);
        });

        const csvString = csvRows.map(row => row.map(val => `"${val}"`).join(",")).join("\n");
        const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.setAttribute("href", url);
        link.setAttribute("download", `student_cohort_report_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        showToast("Report spreadsheet downloaded successfully!", "success");
      }, 1000);
    });
  }
}

function getFilteredStudentsList() {
  const searchInput = document.getElementById('teacherSearch');
  const branchFilter = document.getElementById('filterBranch');
  const semFilter = document.getElementById('filterSemester');
  const riskFilter = document.getElementById('filterRisk');
  const sortCgpa = document.getElementById('sortCgpa');

  const query = searchInput ? searchInput.value.toLowerCase().trim() : '';
  const branchVal = branchFilter ? branchFilter.value : 'ALL';
  const semVal = semFilter ? semFilter.value : 'ALL';
  const riskVal = riskFilter ? riskFilter.value : 'ALL';
  const sortVal = sortCgpa ? sortCgpa.value : 'NONE';

  let students = JSON.parse(localStorage.getItem('students') || '[]');

  // Apply filters & search query
  students = students.filter(s => {
    const metrics = calculateMetrics(s);

    const matchQuery = s.name.toLowerCase().includes(query) || s.branch.toLowerCase().includes(query) || metrics.grade.toLowerCase().includes(query);
    const matchBranch = branchVal === 'ALL' || s.branch === branchVal;
    const matchSem = semVal === 'ALL' || s.semester === semVal;
    const matchRisk = riskVal === 'ALL' || metrics.riskLevel === riskVal;

    return matchQuery && matchBranch && matchSem && matchRisk;
  });

  // Apply sorting options by CGPA
  if (sortVal === 'HIGH_TO_LOW') {
    students.sort((a, b) => b.cgpa - a.cgpa);
  } else if (sortVal === 'LOW_TO_HIGH') {
    students.sort((a, b) => a.cgpa - b.cgpa);
  }

  return students;
}

function reloadTeacherDashboard() {
  const filteredList = getFilteredStudentsList();
  const tableBody = document.getElementById('teacherTableBody');
  if (!tableBody) return;

  tableBody.innerHTML = '';

  const allStudentsCount = JSON.parse(localStorage.getItem('students') || '[]').length;

  if (allStudentsCount === 0) {
    // Entire database is empty
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; color:var(--text-secondary); padding: 40px 16px;">
          <div style="display:flex; flex-direction:column; align-items:center; gap:8px;">
            <i data-lucide="inbox" style="width: 32px; height: 32px; opacity:0.4;"></i>
            <span>No student records exist in the database. Click <strong>"Add Student Record"</strong> to populate.</span>
          </div>
        </td>
      </tr>
    `;
    updateTeacherKPIs([]);
    return;
  }

  if (filteredList.length === 0) {
    // Filter yields no matches
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; color:var(--text-secondary); padding: 32px 16px;">
          <span>No students found matching current search/filter criteria.</span>
        </td>
      </tr>
    `;
    updateTeacherKPIs([]);
    return;
  }

  // Populate Table
  filteredList.forEach((s, idx) => {
    const metrics = calculateMetrics(s);
    const row = document.createElement('tr');

    let badgeClass = 'badge-success';
    if (metrics.riskLevel === 'Medium') badgeClass = 'badge-warning';
    else if (metrics.riskLevel === 'High') badgeClass = 'badge-danger';

    let gradeClass = 'badge-success';
    if (metrics.grade === 'C' || metrics.grade === 'D') gradeClass = 'badge-warning';
    else if (metrics.grade === 'F') gradeClass = 'badge-danger';

    row.innerHTML = `
      <td><strong>${s.name}</strong></td>
      <td>${s.branch}</td>
      <td>${s.semester}</td>
      <td>${s.cgpa.toFixed(2)}</td>
      <td>${s.attendance}%</td>
      <td><span class="badge ${gradeClass}">Grade ${metrics.grade}</span></td>
      <td><span class="badge ${badgeClass}">${metrics.riskLevel} Risk</span></td>
      <td>
        <button class="btn btn-secondary btn-danger delete-row-btn" data-name="${s.name}" style="padding:4px 8px; font-size:11px; color:white; min-width:32px;">
          <i data-lucide="trash-2" style="width:12px; height:12px;"></i>
        </button>
      </td>
    `;
    tableBody.appendChild(row);
  });

  // Attach Fully Functional Delete Event Handlers
  tableBody.querySelectorAll('.delete-row-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const name = btn.getAttribute('data-name');
      deleteStudentFromRegistry(name);
    });
  });

  if (typeof lucide !== 'undefined') {
    lucide.createIcons();
  }

  // Update statistics KPIs instantly based on global list (to reflect delete operations instantly)
  const allStudents = JSON.parse(localStorage.getItem('students') || '[]');
  updateTeacherKPIs(allStudents);

  // Redraw dashboards analytics charts
  drawTeacherCharts(filteredList);
}

function deleteStudentFromRegistry(name) {
  // Show confirmation popup
  if (confirm(`Are you sure you want to delete the record for student "${name}"? This action cannot be undone.`)) {
    let list = JSON.parse(localStorage.getItem('students') || '[]');
    list = list.filter(s => s.name.toLowerCase() !== name.toLowerCase());
    localStorage.setItem('students', JSON.stringify(list));

    // Refresh table layout and statistics immediately
    reloadTeacherDashboard();
    showToast(`Deleted student record for ${name}.`, "warning");
  }
}

function updateTeacherKPIs(list) {
  const totalVal = document.getElementById('tKpiTotal');
  const cgpaVal = document.getElementById('tKpiCgpa');
  const attendanceVal = document.getElementById('tKpiAttendance');
  const riskVal = document.getElementById('tKpiRisk');

  if (!totalVal) return;

  if (list.length === 0) {
    totalVal.textContent = '0';
    cgpaVal.textContent = '0.00';
    attendanceVal.textContent = '0%';
    riskVal.textContent = '0';
    return;
  }

  let sumCgpa = 0;
  let sumAttendance = 0;
  let highRiskCount = 0;

  list.forEach(s => {
    const metrics = calculateMetrics(s);
    sumCgpa += s.cgpa;
    sumAttendance += s.attendance;
    if (metrics.riskLevel === 'High') {
      highRiskCount++;
    }
  });

  totalVal.textContent = list.length;
  cgpaVal.textContent = (sumCgpa / list.length).toFixed(2);
  attendanceVal.textContent = `${Math.round(sumAttendance / list.length)}%`;
  riskVal.textContent = highRiskCount;
}

function drawTeacherCharts(list) {
  const gradeCtx = document.getElementById('teacherGradeChart');
  if (gradeCtx) {
    if (teacherGradeChartRef) teacherGradeChartRef.destroy();

    const counts = { A: 0, B: 0, C: 0, D: 0, F: 0 };
    list.forEach(s => {
      const stats = calculateMetrics(s);
      counts[stats.grade]++;
    });

    teacherGradeChartRef = new Chart(gradeCtx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Grade A', 'Grade B', 'Grade C', 'Grade D', 'Grade F'],
        datasets: [{
          label: 'Student Count',
          data: [counts.A, counts.B, counts.C, counts.D, counts.F],
          backgroundColor: ['#10b981', '#0ea5e9', '#f59e0b', '#f59e0b', '#ef4444'],
          borderRadius: 6,
          barThickness: 24
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { stepSize: 1, font: { family: 'Inter', size: 10 } } },
          x: { ticks: { font: { family: 'Inter', size: 10 } } }
        }
      }
    });
  }

  const branchCtx = document.getElementById('teacherBranchChart');
  if (branchCtx) {
    if (teacherBranchChartRef) teacherBranchChartRef.destroy();

    const branchSums = {};
    const branchCounts = {};

    list.forEach(s => {
      const branch = s.branch;
      branchSums[branch] = (branchSums[branch] || 0) + s.cgpa;
      branchCounts[branch] = (branchCounts[branch] || 0) + 1;
    });

    const labels = Object.keys(branchSums);
    const dataValues = labels.map(lbl => (branchSums[lbl] / branchCounts[lbl]).toFixed(2));

    teacherBranchChartRef = new Chart(branchCtx.getContext('2d'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Average CGPA',
          data: dataValues,
          backgroundColor: '#1e293b',
          borderRadius: 6,
          barThickness: 22
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: { legend: { display: false } },
        scales: {
          x: { min: 0, max: 10, ticks: { font: { family: 'Inter', size: 10 } } },
          y: { ticks: { font: { family: 'Inter', size: 10 } } }
        }
      }
    });
  }
}

/* ==========================================
   AI ASSISTANT CHATBOT LOGIC
   ========================================== */
function initChatbotPage() {
  const container = document.getElementById('chatBodyContainer');
  const input = document.getElementById('chatInputField');
  const sendBtn = document.getElementById('chatSendBtn');
  const historyList = document.getElementById('chatHistoryList');

  // Set welcome message timestamp
  const welcomeTime = document.getElementById('welcomeTime');
  if (welcomeTime) {
    welcomeTime.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  const sendMessageFunc = () => {
    const text = input.value.trim();
    if (!text) return;

    // Append User Message bubble
    appendMessage(text, 'user');
    input.value = '';

    // Auto Scroll
    container.scrollTop = container.scrollHeight;

    // Spawn AI Typing state indicator
    const typingIndicator = spawnTypingIndicator();
    container.scrollTop = container.scrollHeight;

    // Simulate AI response delay (1.2 seconds)
    setTimeout(() => {
      typingIndicator.remove();

      const query = text.toLowerCase();
      let response = '';

      if (query.includes('attendance')) {
        response = "Attendance is a leading indicator of academic performance. Attendance rates below 75% trigger high-risk category scores due to lost course material engagement. Try reviewing lecture slides beforehand to maintain focused class comprehension.";
      } else if (query.includes('gpa') || query.includes('cgpa') || query.includes('grade')) {
        response = "To optimize your CGPA, focus on completing all homework assignments on time (which holds 20% of your score weighting) and target scoring at least 85% in internal assessments. Adding structured weekly study hours helps ensure Grade A outcomes.";
      } else if (query.includes('study') || query.includes('hours')) {
        response = "A healthy academic workload requires 12 to 15 hours of independent study per week. I suggest splitting this into focused 2-hour blocks rather than cramming before test dates, prioritizing courses showing critical marks variances.";
      } else if (query.includes('math') || query.includes('maths')) {
        response = "Cohort stats reveal that Advanced Mathematics concepts present high performance volatility. Focus on reviewing previous exam worksheets, attend peer-led tutorials, and consult professors immediately on complex algebra topics.";
      } else if (query.includes('assignment')) {
        response = "Assignments account for 20% of the calculated Performance Score. Setup milestone alarms to submit at least 2 days before targets, as lagging assignments directly drag down overall predicted grades.";
      } else {
        response = "I am ready to help you analyze study schedules, discuss academic grade distributions, or review risk factor metrics. Please let me know how I can guide you today!";
      }

      appendMessage(response, 'bot');
      container.scrollTop = container.scrollHeight;

      showToast("AI Assistant responded.", "info");
    }, 1200);
  };

  // Click & Enter key event listeners
  if (sendBtn) sendBtn.addEventListener('click', sendMessageFunc);
  if (input) {
    input.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') sendMessageFunc();
    });
  }

  // Sidebar history list click toggle
  if (historyList) {
    historyList.addEventListener('click', (e) => {
      const item = e.target.closest('.history-item');
      if (item) {
        historyList.querySelectorAll('.history-item').forEach(i => i.classList.remove('active'));
        item.classList.add('active');

        // Reset chat with custom header message
        container.innerHTML = '';
        const topic = item.querySelector('span').textContent;

        appendMessage(`Welcome back! Let's resume our session concerning: **"${topic}"**. How can I help you adjust your metrics today?`, 'bot');
        container.scrollTop = container.scrollHeight;
      }
    });
  }
}

function appendMessage(text, sender) {
  const container = document.getElementById('chatBodyContainer');
  if (!container) return;

  const msgDiv = document.createElement('div');
  msgDiv.className = `chat-message ${sender}`;

  const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  msgDiv.innerHTML = `
    <div class="msg-bubble">
      ${text}
    </div>
    <span class="msg-time">${timeStr}</span>
  `;

  container.appendChild(msgDiv);
}

function spawnTypingIndicator() {
  const container = document.getElementById('chatBodyContainer');
  if (!container) return null;

  const typingDiv = document.createElement('div');
  typingDiv.className = 'chat-message bot';
  typingDiv.id = 'chatTypingIndicator';

  typingDiv.innerHTML = `
    <div class="typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;

  container.appendChild(typingDiv);
  return typingDiv;
}
