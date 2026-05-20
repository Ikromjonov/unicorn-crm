// ===== UNICORN CRM PLATFORM =====
const API = '';
let currentUser = null;
let token = localStorage.getItem('unicorn_token');
let socket = null;
let charts = {};

// ===== API HELPER =====
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  try {
    const res = await fetch(`${API}${path}`, { ...options, headers });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch (e) {
    if (e.message === 'Invalid token') { logout(); }
    throw e;
  }
}

// ===== TOAST =====
function showToast(message, type = 'info') {
  const container = document.getElementById('toastContainer');
  const icons = { info: 'ri-information-line', success: 'ri-check-line', warning: 'ri-alert-line', error: 'ri-close-circle-line' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="${icons[type]}"></i><span class="toast-message">${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(100px)'; setTimeout(() => toast.remove(), 300); }, 4000);
}

// ===== SOCKET =====
function initSocket() {
  socket = io();
  socket.on('connect', () => console.log('Socket connected'));
  if (currentUser) socket.emit('join', currentUser.id);
  socket.on('notification', (data) => showToast(data.message, 'info'));
  socket.on('attendance_update', () => { if (document.querySelector('.page-content')) loadCurrentPage(); });
  socket.on('rating_update', () => { if (document.querySelector('.page-content')) loadCurrentPage(); });
  socket.on('attendance_bulk_update', () => showToast('Attendance updated', 'success'));
}

// ===== AUTH =====
async function login(username, password) {
  try {
    const data = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username, password }) });
    token = data.token;
    currentUser = data.user;
    localStorage.setItem('unicorn_token', token);
    initSocket();
    renderApp();
    showToast(`Welcome back, ${currentUser.full_name}!`, 'success');
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function register(formData) {
  try {
    await api('/api/auth/register', { method: 'POST', body: JSON.stringify(formData) });
    showToast('Registration successful! Awaiting approval.', 'success');
    renderLogin();
  } catch (e) {
    showToast(e.message, 'error');
  }
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('unicorn_token');
  if (socket) socket.disconnect();
  renderLogin();
}

async function loadUser() {
  try {
    const data = await api('/api/auth/me');
    currentUser = data;
    return true;
  } catch { return false; }
}

// ===== RENDER LOGIN =====
function renderLogin() {
  document.getElementById('app').innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo">
          <div style="font-size:48px;margin-bottom:8px">🦄</div>
          <h1>Unicorn CRM</h1>
          <p>Premium Learning Management Platform</p>
        </div>
        <div id="loginForm">
          <div class="form-group">
            <label>Username or Email</label>
            <input type="text" class="form-control" id="loginUsername" placeholder="Enter username" value="admin">
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" class="form-control" id="loginPassword" placeholder="Enter password" value="admin123">
          </div>
          <button class="btn btn-primary btn-block btn-lg" onclick="handleLogin()" style="margin-top:8px">
            <i class="ri-login-box-line"></i> Sign In
          </button>
          <div style="text-align:center;margin-top:20px">
            <span style="color:var(--text-secondary);font-size:13px">Don't have an account?</span>
            <a href="#" onclick="renderRegister()" style="color:var(--accent);font-size:13px;margin-left:4px;text-decoration:none;font-weight:600">Register</a>
          </div>
          <div style="margin-top:24px;padding:16px;background:rgba(255,255,255,0.03);border-radius:10px;font-size:12px;color:var(--text-secondary)">
            <div style="font-weight:600;margin-bottom:8px;color:var(--text)">Demo Accounts:</div>
            <div style="margin-bottom:4px">👤 Admin: <strong>admin</strong> / admin123</div>
            <div style="margin-bottom:4px">🎓 Mentor: <strong>mentor1</strong> / mentor123</div>
            <div>📚 Student: <strong>aziz.karimov</strong> / student123</div>
          </div>
        </div>
      </div>
    </div>`;
}

function renderRegister() {
  document.getElementById('app').innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <div class="login-logo">
          <div style="font-size:48px;margin-bottom:8px">🦄</div>
          <h1>Register</h1>
          <p>Create your Unicorn CRM account</p>
        </div>
        <div class="form-group"><label>Full Name</label><input type="text" class="form-control" id="regName" placeholder="John Doe"></div>
        <div class="form-group"><label>Username</label><input type="text" class="form-control" id="regUsername" placeholder="johndoe"></div>
        <div class="form-group"><label>Email</label><input type="email" class="form-control" id="regEmail" placeholder="john@mail.com"></div>
        <div class="form-group"><label>Password</label><input type="password" class="form-control" id="regPassword" placeholder="Min 6 characters"></div>
        <div class="form-group"><label>Role</label><select class="form-control" id="regRole"><option value="student">Student</option><option value="mentor">Mentor</option></select></div>
        <button class="btn btn-primary btn-block btn-lg" onclick="handleRegister()"><i class="ri-user-add-line"></i> Register</button>
        <div style="text-align:center;margin-top:16px"><a href="#" onclick="renderLogin()" style="color:var(--accent);font-size:13px;text-decoration:none">← Back to Login</a></div>
      </div>
    </div>`;
}

function handleLogin() {
  const u = document.getElementById('loginUsername').value;
  const p = document.getElementById('loginPassword').value;
  if (!u || !p) return showToast('Fill all fields', 'warning');
  login(u, p);
}

function handleRegister() {
  const data = {
    full_name: document.getElementById('regName').value,
    username: document.getElementById('regUsername').value,
    email: document.getElementById('regEmail').value,
    password: document.getElementById('regPassword').value,
    role: document.getElementById('regRole').value
  };
  if (!data.full_name || !data.username || !data.email || !data.password) return showToast('Fill all fields', 'warning');
  register(data);
}

// ===== NAVIGATION =====
let currentPage = 'dashboard';

function getNavItems() {
  const role = currentUser?.role;
  const items = [
    { id: 'dashboard', icon: 'ri-dashboard-3-line', label: 'Dashboard', section: 'Main' },
  ];
  if (role === 'admin') {
    items.push(
      { id: 'users', icon: 'ri-group-line', label: 'All Users', section: 'Management' },
      { id: 'students', icon: 'ri-graduation-cap-line', label: 'Students', section: 'Management' },
      { id: 'mentors', icon: 'ri-user-star-line', label: 'Mentors', section: 'Management' },
      { id: 'attendance', icon: 'ri-calendar-check-line', label: 'Attendance', section: 'Tracking' },
      { id: 'ratings', icon: 'ri-star-line', label: 'Ratings', section: 'Tracking' },
      { id: 'leaderboard', icon: 'ri-trophy-line', label: 'Leaderboard', section: 'Tracking' },
      { id: 'feedbacks', icon: 'ri-chat-3-line', label: 'Feedbacks', section: 'Communication' },
      { id: 'courses', icon: 'ri-book-open-line', label: 'Courses', section: 'Academic' },
    );
  } else if (role === 'mentor') {
    items.push(
      { id: 'students', icon: 'ri-graduation-cap-line', label: 'My Students', section: 'Teaching' },
      { id: 'attendance', icon: 'ri-calendar-check-line', label: 'Attendance', section: 'Teaching' },
      { id: 'ratings', icon: 'ri-star-line', label: 'Ratings', section: 'Teaching' },
      { id: 'leaderboard', icon: 'ri-trophy-line', label: 'Leaderboard', section: 'Tracking' },
      { id: 'feedbacks', icon: 'ri-chat-3-line', label: 'Feedbacks', section: 'Communication' },
    );
  } else {
    items.push(
      { id: 'profile', icon: 'ri-user-3-line', label: 'My Profile', section: 'Personal' },
      { id: 'attendance', icon: 'ri-calendar-check-line', label: 'Attendance', section: 'Personal' },
      { id: 'ratings', icon: 'ri-star-line', label: 'My Ratings', section: 'Personal' },
      { id: 'leaderboard', icon: 'ri-trophy-line', label: 'Leaderboard', section: 'Community' },
      { id: 'feedbacks', icon: 'ri-chat-3-line', label: 'Feedbacks', section: 'Community' },
      { id: 'achievements', icon: 'ri-award-line', label: 'Achievements', section: 'Community' },
    );
  }
  return items;
}

function navigate(page) {
  currentPage = page;
  renderMainContent();
  // Update active nav
  document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
  const active = document.querySelector(`[data-page="${page}"]`);
  if (active) active.classList.add('active');
}

function loadCurrentPage() { renderMainContent(); }

// ===== RENDER APP =====
function renderApp() {
  const navItems = getNavItems();
  const initials = currentUser?.full_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  
  // Group nav items by section
  const sections = {};
  navItems.forEach(item => {
    if (!sections[item.section]) sections[item.section] = [];
    sections[item.section].push(item);
  });

  let navHTML = '';
  Object.entries(sections).forEach(([section, items]) => {
    navHTML += `<div class="nav-section-title">${section}</div>`;
    items.forEach(item => {
      navHTML += `<div class="nav-item ${item.id === currentPage ? 'active' : ''}" data-page="${item.id}" onclick="navigate('${item.id}')">
        <i class="${item.icon}"></i><span>${item.label}</span>
      </div>`;
    });
  });

  document.getElementById('app').innerHTML = `
    <div class="app-layout">
      <aside class="sidebar" id="sidebar">
        <div class="sidebar-logo">
          <div class="logo-icon">🦄</div>
          <h2>Unicorn CRM</h2>
        </div>
        <nav class="sidebar-nav">${navHTML}</nav>
        <div class="sidebar-footer">
          <div class="user-mini">
            <div class="user-mini-avatar">${initials}</div>
            <div class="user-mini-info">
              <h4>${currentUser?.full_name}</h4>
              <p>${currentUser?.role}</p>
            </div>
          </div>
        </div>
      </aside>
      <main class="main-content">
        <header class="navbar">
          <div class="navbar-left">
            <button class="nav-icon-btn" onclick="toggleSidebar()" style="display:none" id="menuBtn"><i class="ri-menu-line"></i></button>
            <div>
              <h1 id="pageTitle">Dashboard</h1>
              <div class="breadcrumb"><span>Unicorn CRM</span> / <span id="pageBreadcrumb">Dashboard</span></div>
            </div>
          </div>
          <div class="navbar-right">
            <div class="search-box">
              <i class="ri-search-line"></i>
              <input type="text" placeholder="Search..." id="globalSearch" onkeyup="handleGlobalSearch(event)">
            </div>
            <div style="position:relative">
              <button class="nav-icon-btn" onclick="toggleNotifications()" id="notifBtn">
                <i class="ri-notification-3-line"></i>
                <span class="badge" id="notifBadge" style="display:none">0</span>
              </button>
              <div class="notif-dropdown" id="notifDropdown">
                <div class="notif-dropdown-header">
                  <h4>Notifications</h4>
                  <button class="btn btn-sm btn-ghost" onclick="markAllRead()">Mark all read</button>
                </div>
                <div class="notif-list" id="notifList"></div>
              </div>
            </div>
            <button class="nav-icon-btn" onclick="logout()" title="Logout"><i class="ri-logout-box-r-line"></i></button>
          </div>
        </header>
        <div class="page-content" id="pageContent"></div>
      </main>
    </div>`;

  renderMainContent();
  loadNotifications();

  // Responsive
  checkResponsive();
  window.addEventListener('resize', checkResponsive);
}

function checkResponsive() {
  const btn = document.getElementById('menuBtn');
  if (btn) btn.style.display = window.innerWidth <= 768 ? 'flex' : 'none';
}

function toggleSidebar() {
  document.getElementById('sidebar')?.classList.toggle('open');
}

// ===== NOTIFICATIONS =====
async function loadNotifications() {
  try {
    const data = await api('/api/notifications');
    const badge = document.getElementById('notifBadge');
    if (badge) {
      badge.textContent = data.unread;
      badge.style.display = data.unread > 0 ? 'flex' : 'none';
    }
    const list = document.getElementById('notifList');
    if (list) {
      if (data.notifications.length === 0) {
        list.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-secondary);font-size:13px">No notifications</div>';
      } else {
        list.innerHTML = data.notifications.map(n => `
          <div class="notif-item" style="${!n.is_read ? 'background:rgba(0,212,255,0.03)' : ''}">
            <h5>${n.title}</h5>
            <p>${n.message}</p>
            <div class="time">${timeAgo(n.created_at)}</div>
          </div>`).join('');
      }
    }
  } catch (e) {}
}

function toggleNotifications() {
  document.getElementById('notifDropdown')?.classList.toggle('show');
}

async function markAllRead() {
  try {
    await api('/api/notifications/read-all', { method: 'PATCH' });
    loadNotifications();
    showToast('Marked all as read', 'success');
  } catch (e) {}
}

// Close dropdown on outside click
document.addEventListener('click', (e) => {
  const dd = document.getElementById('notifDropdown');
  const btn = document.getElementById('notifBtn');
  if (dd && !dd.contains(e.target) && !btn?.contains(e.target)) dd.classList.remove('show');
});

// ===== GLOBAL SEARCH =====
function handleGlobalSearch(e) {
  if (e.key === 'Enter') {
    const q = e.target.value.trim();
    if (q) { navigate('users'); setTimeout(() => { const s = document.getElementById('searchInput'); if (s) { s.value = q; s.dispatchEvent(new Event('input')); } }, 200); }
  }
}

// ===== MAIN CONTENT ROUTER =====
function renderMainContent() {
  const titleEl = document.getElementById('pageTitle');
  const breadEl = document.getElementById('pageBreadcrumb');
  const titles = {
    dashboard: 'Dashboard', users: 'User Management', students: 'Students',
    mentors: 'Mentors', attendance: 'Attendance', ratings: 'Ratings',
    leaderboard: 'Leaderboard', feedbacks: 'Feedbacks', profile: 'My Profile',
    achievements: 'Achievements', courses: 'Courses'
  };
  if (titleEl) titleEl.textContent = titles[currentPage] || 'Dashboard';
  if (breadEl) breadEl.textContent = titles[currentPage] || 'Dashboard';

  const pageContent = document.getElementById('pageContent');
  if (!pageContent) return;

  // Destroy charts
  Object.values(charts).forEach(c => c.destroy());
  charts = {};

  switch (currentPage) {
    case 'dashboard': renderDashboard(); break;
    case 'users': renderUsers(); break;
    case 'students': renderStudents(); break;
    case 'mentors': renderMentors(); break;
    case 'attendance': renderAttendance(); break;
    case 'ratings': renderRatings(); break;
    case 'leaderboard': renderLeaderboard(); break;
    case 'feedbacks': renderFeedbacks(); break;
    case 'profile': renderProfile(); break;
    case 'achievements': renderAchievements(); break;
    case 'courses': renderCourses(); break;
    default: renderDashboard();
  }
}

// ===== DASHBOARD =====
async function renderDashboard() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `<div style="text-align:center;padding:40px"><div class="loading-spinner"></div></div>`;
  
  try {
    const data = await api('/api/analytics/dashboard');
    const s = data.stats;
    
    pc.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card blue">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i class="ri-graduation-cap-line"></i></div>
            <span class="stat-card-trend up">↑ Active</span>
          </div>
          <h3>${s.totalStudents}</h3>
          <p>Total Students</p>
        </div>
        <div class="stat-card purple">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i class="ri-user-star-line"></i></div>
            <span class="stat-card-trend up">↑ ${s.totalMentors}</span>
          </div>
          <h3>${s.totalMentors}</h3>
          <p>Total Mentors</p>
        </div>
        <div class="stat-card green">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i class="ri-calendar-check-line"></i></div>
          </div>
          <h3>${s.todayAttendance}</h3>
          <p>Today's Attendance</p>
        </div>
        <div class="stat-card orange">
          <div class="stat-card-header">
            <div class="stat-card-icon"><i class="ri-star-line"></i></div>
          </div>
          <h3>${s.avgRating}</h3>
          <p>Average Rating</p>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3><i class="ri-bar-chart-2-line" style="margin-right:8px;color:var(--accent)"></i>Weekly Attendance</h3>
          </div>
          <div class="card-body">
            <div class="chart-box"><canvas id="attendanceChart"></canvas></div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3><i class="ri-pie-chart-2-line" style="margin-right:8px;color:var(--purple)"></i>Rating Distribution</h3>
          </div>
          <div class="card-body">
            <div class="chart-box"><canvas id="ratingChart"></canvas></div>
          </div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <div class="card-header">
            <h3><i class="ri-trophy-line" style="margin-right:8px;color:var(--warning)"></i>Top Students</h3>
          </div>
          <div class="card-body">
            ${data.topStudents.map((s, i) => `
              <div class="leaderboard-item">
                <div class="leaderboard-rank">${i + 1}</div>
                <div class="user-cell-avatar">${s.full_name.split(' ').map(n => n[0]).join('')}</div>
                <div class="leaderboard-info">
                  <h4>${s.full_name}</h4>
                  <p>${s.university || 'N/A'}</p>
                </div>
                <div class="leaderboard-score">${s.total_score}</div>
              </div>`).join('')}
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3><i class="ri-time-line" style="margin-right:8px;color:var(--success)"></i>Recent Activity</h3>
          </div>
          <div class="card-body">
            ${data.recentActivities.length > 0 ? data.recentActivities.map(a => `
              <div class="activity-item">
                <div class="activity-dot"></div>
                <div>
                  <div class="activity-text"><strong>${a.full_name || 'System'}</strong> — ${a.action}</div>
                  <div class="activity-time">${timeAgo(a.created_at)}</div>
                </div>
              </div>`).join('') : '<div class="empty-state"><p>No recent activity</p></div>'}
          </div>
        </div>
      </div>

      ${s.pendingUsers > 0 ? `
      <div class="card" style="border-color:rgba(245,158,11,0.3)">
        <div class="card-body" style="display:flex;align-items:center;justify-content:space-between">
          <div>
            <h3 style="color:var(--warning)"><i class="ri-user-follow-line"></i> ${s.pendingUsers} Pending Approval${s.pendingUsers > 1 ? 's' : ''}</h3>
            <p style="color:var(--text-secondary);font-size:13px;margin-top:4px">New users waiting for your approval</p>
          </div>
          ${currentUser.role === 'admin' ? '<button class="btn btn-warning btn-sm" onclick="navigate(\'users\')">Review Now</button>' : ''}
        </div>
      </div>` : ''}
    `;

    // Attendance Chart
    const ctx1 = document.getElementById('attendanceChart');
    if (ctx1) {
      charts.attendance = new Chart(ctx1, {
        type: 'bar',
        data: {
          labels: data.weeklyAttendance.map(d => d.day),
          datasets: [
            { label: 'Present', data: data.weeklyAttendance.map(d => d.present), backgroundColor: 'rgba(16,185,129,0.7)', borderRadius: 6 },
            { label: 'Late', data: data.weeklyAttendance.map(d => d.late), backgroundColor: 'rgba(245,158,11,0.7)', borderRadius: 6 },
            { label: 'Absent', data: data.weeklyAttendance.map(d => d.absent), backgroundColor: 'rgba(239,68,68,0.7)', borderRadius: 6 },
          ]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { labels: { color: '#94a3b8', font: { family: 'Inter' } } } },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.04)' } },
            y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.04)' }, beginAtZero: true }
          }
        }
      });
    }

    // Rating Chart
    const ctx2 = document.getElementById('ratingChart');
    if (ctx2 && data.ratingDistribution.length > 0) {
      charts.rating = new Chart(ctx2, {
        type: 'doughnut',
        data: {
          labels: data.ratingDistribution.map(r => r.category),
          datasets: [{
            data: data.ratingDistribution.map(r => r.avg_score),
            backgroundColor: ['#00d4ff', '#7c3aed', '#10b981', '#f59e0b', '#ef4444'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true, maintainAspectRatio: false,
          plugins: { legend: { position: 'bottom', labels: { color: '#94a3b8', padding: 16, font: { family: 'Inter' } } } },
          cutout: '65%'
        }
      });
    }
  } catch (e) {
    pc.innerHTML = `<div class="empty-state"><i class="ri-error-warning-line"></i><h3>Error loading dashboard</h3><p>${e.message}</p></div>`;
  }
}

// ===== USERS PAGE (ADMIN) =====
async function renderUsers() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `
    <div class="page-header">
      <div><h2>User Management</h2><p>Manage all platform users</p></div>
    </div>
    <div class="filter-bar">
      <input type="text" class="form-control" id="searchInput" placeholder="Search users..." oninput="filterUsers()">
      <select class="form-control" id="roleFilter" onchange="filterUsers()">
        <option value="">All Roles</option>
        <option value="admin">Admin</option>
        <option value="mentor">Mentor</option>
        <option value="student">Student</option>
      </select>
      <select class="form-control" id="statusFilter" onchange="filterUsers()">
        <option value="">All Status</option>
        <option value="active">Active</option>
        <option value="pending">Pending</option>
        <option value="blocked">Blocked</option>
      </select>
    </div>
    <div class="card">
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>User</th><th>Role</th><th>Status</th><th>Joined</th><th>Actions</th>
            </tr>
          </thead>
          <tbody id="usersTableBody"><tr><td colspan="5" style="text-align:center;padding:40px"><div class="loading-spinner"></div></td></tr></tbody>
        </table>
      </div>
    </div>`;
  filterUsers();
}

async function filterUsers() {
  try {
    const search = document.getElementById('searchInput')?.value || '';
    const role = document.getElementById('roleFilter')?.value || '';
    const status = document.getElementById('statusFilter')?.value || '';
    let url = '/api/users?limit=50';
    if (search) url += `&search=${search}`;
    if (role) url += `&role=${role}`;
    if (status) url += `&status=${status}`;
    const data = await api(url);
    const tbody = document.getElementById('usersTableBody');
    if (!tbody) return;
    if (data.users.length === 0) {
      tbody.innerHTML = '<tr><td colspan="5"><div class="empty-state"><i class="ri-user-search-line"></i><h3>No users found</h3></div></td></tr>';
      return;
    }
    tbody.innerHTML = data.users.map(u => `
      <tr>
        <td>
          <div class="user-cell">
            <div class="user-cell-avatar">${u.full_name.split(' ').map(n => n[0]).join('')}</div>
            <div class="user-cell-info"><h4>${u.full_name}</h4><p>${u.email}</p></div>
          </div>
        </td>
        <td><span class="status-badge" style="background:rgba(0,212,255,0.1);color:var(--accent)">${u.role}</span></td>
        <td><span class="status-badge ${u.status}">${u.status}</span></td>
        <td style="color:var(--text-secondary);font-size:13px">${new Date(u.created_at).toLocaleDateString()}</td>
        <td>
          <div style="display:flex;gap:6px">
            ${u.status === 'pending' ? `<button class="btn btn-sm btn-success" onclick="updateUserStatus(${u.id},'active')"><i class="ri-check-line"></i></button>` : ''}
            ${u.status === 'active' ? `<button class="btn btn-sm btn-warning" onclick="updateUserStatus(${u.id},'blocked')"><i class="ri-forbid-line"></i></button>` : ''}
            ${u.status === 'blocked' ? `<button class="btn btn-sm btn-success" onclick="updateUserStatus(${u.id},'active')"><i class="ri-check-line"></i></button>` : ''}
            ${u.role !== 'admin' ? `<button class="btn btn-sm btn-danger" onclick="deleteUser(${u.id})"><i class="ri-delete-bin-line"></i></button>` : ''}
          </div>
        </td>
      </tr>`).join('');
  } catch (e) {
    showToast(e.message, 'error');
  }
}

async function updateUserStatus(id, status) {
  try {
    await api(`/api/users/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
    showToast(`User ${status}`, 'success');
    filterUsers();
  } catch (e) { showToast(e.message, 'error'); }
}

async function deleteUser(id) {
  if (!confirm('Delete this user?')) return;
  try {
    await api(`/api/users/${id}`, { method: 'DELETE' });
    showToast('User deleted', 'success');
    filterUsers();
  } catch (e) { showToast(e.message, 'error'); }
}

// ===== STUDENTS =====
async function renderStudents() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `<div class="page-header"><div><h2>Students</h2><p>View and manage students</p></div></div>
    <div class="card"><div class="table-container"><table><thead><tr><th>Student</th><th>University</th><th>Level</th><th>Score</th><th>Skills</th></tr></thead>
    <tbody id="studentsBody"><tr><td colspan="5" style="text-align:center;padding:40px"><div class="loading-spinner"></div></td></tr></tbody></table></div></div>`;
  try {
    const data = await api('/api/users?role=student&limit=50');
    const tbody = document.getElementById('studentsBody');
    if (!tbody) return;
    
    // Get student details
    const students = [];
    for (const u of data.users) {
      try {
        // Fetch extra info from the user's profile — simplified
        students.push(u);
      } catch (e) { students.push(u); }
    }

    // Use leaderboard for extra data
    const lb = await api('/api/ratings/leaderboard');
    const lbMap = {};
    lb.leaderboard.forEach(s => lbMap[s.id] = s);

    tbody.innerHTML = data.users.map(u => {
      const extra = lbMap[u.id] || {};
      return `<tr>
        <td><div class="user-cell"><div class="user-cell-avatar">${u.full_name.split(' ').map(n => n[0]).join('')}</div><div class="user-cell-info"><h4>${u.full_name}</h4><p>${u.email}</p></div></div></td>
        <td>${extra.university || '—'}</td>
        <td><span class="status-badge active">${extra.level || 'beginner'}</span></td>
        <td><strong style="color:var(--accent)">${extra.total_score || 0}</strong></td>
        <td style="color:var(--text-secondary);font-size:12px">—</td>
      </tr>`;
    }).join('');
  } catch (e) { showToast(e.message, 'error'); }
}

// ===== MENTORS =====
async function renderMentors() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `<div class="page-header"><div><h2>Mentors</h2><p>View mentor profiles</p></div></div>
    <div class="card"><div class="table-container"><table><thead><tr><th>Mentor</th><th>Status</th><th>Joined</th></tr></thead>
    <tbody id="mentorsBody"><tr><td colspan="3" style="text-align:center;padding:40px"><div class="loading-spinner"></div></td></tr></tbody></table></div></div>`;
  try {
    const data = await api('/api/users?role=mentor&limit=50');
    const tbody = document.getElementById('mentorsBody');
    if (!tbody) return;
    tbody.innerHTML = data.users.map(u => `
      <tr>
        <td><div class="user-cell"><div class="user-cell-avatar" style="background:linear-gradient(135deg,#7c3aed,#06b6d4)">${u.full_name.split(' ').map(n => n[0]).join('')}</div><div class="user-cell-info"><h4>${u.full_name}</h4><p>${u.email}</p></div></div></td>
        <td><span class="status-badge ${u.status}">${u.status}</span></td>
        <td style="color:var(--text-secondary);font-size:13px">${new Date(u.created_at).toLocaleDateString()}</td>
      </tr>`).join('');
  } catch (e) { showToast(e.message, 'error'); }
}

// ===== ATTENDANCE =====
async function renderAttendance() {
  const pc = document.getElementById('pageContent');
  const isAdmin = currentUser.role === 'admin' || currentUser.role === 'mentor';
  
  pc.innerHTML = `
    <div class="page-header">
      <div><h2>Attendance</h2><p>${isAdmin ? 'Track and manage attendance' : 'Your attendance record'}</p></div>
      ${isAdmin ? '<div class="page-actions"><button class="btn btn-primary" onclick="showBulkAttendanceModal()"><i class="ri-add-line"></i> Mark Attendance</button></div>' : ''}
    </div>
    <div class="stats-grid" id="attendanceStats"></div>
    <div class="card">
      <div class="card-header"><h3>Attendance Records</h3></div>
      <div class="table-container">
        <table>
          <thead><tr>${isAdmin ? '<th>Student</th>' : ''}<th>Date</th><th>Status</th><th>Check In</th><th>Method</th></tr></thead>
          <tbody id="attendanceBody"><tr><td colspan="${isAdmin ? 5 : 4}" style="text-align:center;padding:40px"><div class="loading-spinner"></div></td></tr></tbody>
        </table>
      </div>
    </div>`;

  try {
    const [records, stats] = await Promise.all([api('/api/attendance?limit=50'), api('/api/attendance/stats')]);
    
    document.getElementById('attendanceStats').innerHTML = `
      <div class="stat-card green"><div class="stat-card-header"><div class="stat-card-icon"><i class="ri-check-double-line"></i></div></div><h3>${stats.present || 0}</h3><p>Present</p></div>
      <div class="stat-card orange"><div class="stat-card-header"><div class="stat-card-icon"><i class="ri-time-line"></i></div></div><h3>${stats.late || 0}</h3><p>Late</p></div>
      <div class="stat-card blue"><div class="stat-card-header"><div class="stat-card-icon"><i class="ri-percent-line"></i></div></div><h3>${stats.rate}%</h3><p>Attendance Rate</p></div>
      <div class="stat-card purple"><div class="stat-card-header"><div class="stat-card-icon"><i class="ri-calendar-line"></i></div></div><h3>${stats.total || 0}</h3><p>Total Days</p></div>`;

    const tbody = document.getElementById('attendanceBody');
    if (records.records.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${isAdmin ? 5 : 4}"><div class="empty-state"><p>No attendance records</p></div></td></tr>`;
    } else {
      tbody.innerHTML = records.records.map(r => `
        <tr>
          ${isAdmin ? `<td><div class="user-cell"><div class="user-cell-avatar">${(r.full_name || '?').split(' ').map(n => n[0]).join('')}</div><div class="user-cell-info"><h4>${r.full_name}</h4></div></div></td>` : ''}
          <td>${r.date}</td>
          <td><span class="status-badge ${r.status}">${r.status}</span></td>
          <td style="color:var(--text-secondary)">${r.check_in_time || '—'}</td>
          <td><span class="status-badge" style="background:rgba(255,255,255,0.05)">${r.method}</span></td>
        </tr>`).join('');
    }
  } catch (e) { showToast(e.message, 'error'); }
}

function showBulkAttendanceModal() {
  showModal('Mark Attendance', `
    <div class="form-group">
      <label>Student (User ID)</label>
      <input type="number" class="form-control" id="attUserId" placeholder="Enter student user ID">
    </div>
    <div class="form-group">
      <label>Status</label>
      <select class="form-control" id="attStatus">
        <option value="present">Present</option>
        <option value="late">Late</option>
        <option value="absent">Absent</option>
        <option value="excused">Excused</option>
      </select>
    </div>
    <div class="form-group">
      <label>Notes</label>
      <textarea class="form-control" id="attNotes" placeholder="Optional notes"></textarea>
    </div>
  `, async () => {
    const user_id = document.getElementById('attUserId').value;
    const status = document.getElementById('attStatus').value;
    const notes = document.getElementById('attNotes').value;
    if (!user_id) return showToast('Enter student ID', 'warning');
    await api('/api/attendance', { method: 'POST', body: JSON.stringify({ user_id: Number(user_id), status, notes }) });
    showToast('Attendance marked!', 'success');
    closeModal();
    renderAttendance();
  });
}

// ===== RATINGS =====
async function renderRatings() {
  const pc = document.getElementById('pageContent');
  const isAdmin = currentUser.role !== 'student';

  pc.innerHTML = `
    <div class="page-header">
      <div><h2>Ratings</h2><p>${isAdmin ? 'Manage student ratings' : 'Your performance ratings'}</p></div>
      ${isAdmin ? '<div class="page-actions"><button class="btn btn-primary" onclick="showAddRatingModal()"><i class="ri-add-line"></i> Add Rating</button></div>' : ''}
    </div>
    <div class="card">
      <div class="table-container">
        <table>
          <thead><tr><th>${isAdmin ? 'Student' : 'Category'}</th>${isAdmin ? '<th>Category</th>' : ''}<th>Score</th><th>Comment</th><th>Date</th></tr></thead>
          <tbody id="ratingsBody"><tr><td colspan="${isAdmin ? 5 : 4}" style="text-align:center;padding:40px"><div class="loading-spinner"></div></td></tr></tbody>
        </table>
      </div>
    </div>`;

  try {
    const data = await api('/api/ratings');
    const tbody = document.getElementById('ratingsBody');
    if (data.ratings.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${isAdmin ? 5 : 4}"><div class="empty-state"><p>No ratings yet</p></div></td></tr>`;
    } else {
      tbody.innerHTML = data.ratings.map(r => {
        const scoreColor = r.score >= 80 ? 'var(--success)' : r.score >= 60 ? 'var(--warning)' : 'var(--danger)';
        return `<tr>
          <td>${isAdmin ? (r.student_name || r.mentor_name || '—') : r.category}</td>
          ${isAdmin ? `<td><span class="status-badge" style="background:rgba(0,212,255,0.08);color:var(--accent)">${r.category}</span></td>` : ''}
          <td><strong style="color:${scoreColor}">${r.score}/100</strong>
            <div class="progress-bar" style="width:80px;margin-top:4px"><div class="progress-fill" style="width:${r.score}%;background:${scoreColor}"></div></div>
          </td>
          <td style="color:var(--text-secondary);font-size:13px">${r.comment || '—'}</td>
          <td style="color:var(--text-secondary);font-size:13px">${new Date(r.created_at).toLocaleDateString()}</td>
        </tr>`;
      }).join('');
    }
  } catch (e) { showToast(e.message, 'error'); }
}

function showAddRatingModal() {
  showModal('Add Rating', `
    <div class="form-group"><label>Student ID</label><input type="number" class="form-control" id="ratingStudentId" placeholder="Enter student user ID"></div>
    <div class="form-group"><label>Category</label><select class="form-control" id="ratingCategory"><option value="coding">Coding</option><option value="teamwork">Teamwork</option><option value="creativity">Creativity</option><option value="communication">Communication</option><option value="leadership">Leadership</option></select></div>
    <div class="form-group"><label>Score (0-100)</label><input type="number" class="form-control" id="ratingScore" min="0" max="100" placeholder="85"></div>
    <div class="form-group"><label>Comment</label><textarea class="form-control" id="ratingComment" placeholder="Feedback"></textarea></div>
  `, async () => {
    const data = { student_id: Number(document.getElementById('ratingStudentId').value), category: document.getElementById('ratingCategory').value, score: Number(document.getElementById('ratingScore').value), comment: document.getElementById('ratingComment').value };
    if (!data.student_id || !data.score) return showToast('Fill required fields', 'warning');
    await api('/api/ratings', { method: 'POST', body: JSON.stringify(data) });
    showToast('Rating added!', 'success');
    closeModal();
    renderRatings();
  });
}

// ===== LEADERBOARD =====
async function renderLeaderboard() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `<div class="page-header"><div><h2>🏆 Leaderboard</h2><p>Top performing students</p></div></div>
    <div class="card"><div class="card-body" id="leaderboardContent"><div style="text-align:center;padding:40px"><div class="loading-spinner"></div></div></div></div>`;
  try {
    const data = await api('/api/ratings/leaderboard');
    const content = document.getElementById('leaderboardContent');
    if (data.leaderboard.length === 0) {
      content.innerHTML = '<div class="empty-state"><i class="ri-trophy-line"></i><h3>No students ranked yet</h3></div>';
    } else {
      content.innerHTML = data.leaderboard.map((s, i) => `
        <div class="leaderboard-item">
          <div class="leaderboard-rank">${i + 1}</div>
          <div class="user-cell-avatar">${s.full_name.split(' ').map(n => n[0]).join('')}</div>
          <div class="leaderboard-info">
            <h4>${s.full_name}</h4>
            <p>${s.university || 'N/A'} · ${s.achievement_count || 0} achievements · Avg: ${s.avg_rating || 0}</p>
          </div>
          <div class="leaderboard-score">${s.total_score}</div>
        </div>`).join('');
    }
  } catch (e) { showToast(e.message, 'error'); }
}

// ===== FEEDBACKS =====
async function renderFeedbacks() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `
    <div class="page-header">
      <div><h2>Feedbacks</h2><p>Communication hub</p></div>
      <div class="page-actions"><button class="btn btn-primary" onclick="showSendFeedbackModal()"><i class="ri-send-plane-line"></i> Send Feedback</button></div>
    </div>
    <div class="card">
      <div class="card-body" id="feedbacksList"><div style="text-align:center;padding:40px"><div class="loading-spinner"></div></div></div>
    </div>`;
  try {
    const data = await api('/api/feedbacks');
    const content = document.getElementById('feedbacksList');
    if (data.feedbacks.length === 0) {
      content.innerHTML = '<div class="empty-state"><i class="ri-chat-3-line"></i><h3>No feedbacks yet</h3><p>Send your first feedback!</p></div>';
    } else {
      content.innerHTML = data.feedbacks.map(f => `
        <div style="display:flex;gap:12px;padding:16px 0;border-bottom:1px solid var(--border)">
          <div class="user-cell-avatar" style="${f.from_user_id === currentUser.id ? 'background:linear-gradient(135deg,var(--accent),var(--cyan))' : ''}">${(f.from_name || '?').split(' ').map(n => n[0]).join('')}</div>
          <div style="flex:1">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px">
              <strong style="font-size:14px">${f.from_name}</strong>
              <i class="ri-arrow-right-line" style="font-size:12px;color:var(--text-secondary)"></i>
              <span style="font-size:13px;color:var(--text-secondary)">${f.to_name}</span>
              <span class="status-badge" style="background:rgba(0,212,255,0.08);color:var(--accent);font-size:11px">${f.type}</span>
            </div>
            <p style="font-size:13px;color:var(--text-secondary);line-height:1.6">${f.message}</p>
            <div style="font-size:11px;color:var(--text-secondary);margin-top:6px">${timeAgo(f.created_at)}</div>
          </div>
        </div>`).join('');
    }
  } catch (e) { showToast(e.message, 'error'); }
}

function showSendFeedbackModal() {
  showModal('Send Feedback', `
    <div class="form-group"><label>To (User ID)</label><input type="number" class="form-control" id="fbToId" placeholder="Recipient user ID"></div>
    <div class="form-group"><label>Type</label><select class="form-control" id="fbType"><option value="general">General</option><option value="praise">Praise</option><option value="improvement">Improvement</option><option value="task_review">Task Review</option></select></div>
    <div class="form-group"><label>Message</label><textarea class="form-control" id="fbMessage" placeholder="Write your feedback..." rows="4"></textarea></div>
  `, async () => {
    const data = { to_user_id: Number(document.getElementById('fbToId').value), type: document.getElementById('fbType').value, message: document.getElementById('fbMessage').value };
    if (!data.to_user_id || !data.message) return showToast('Fill required fields', 'warning');
    await api('/api/feedbacks', { method: 'POST', body: JSON.stringify(data) });
    showToast('Feedback sent!', 'success');
    closeModal();
    renderFeedbacks();
  });
}

// ===== PROFILE =====
async function renderProfile() {
  const pc = document.getElementById('pageContent');
  try {
    const user = await api('/api/auth/me');
    const p = user.profile || {};
    let skills = [];
    try { skills = JSON.parse(p.skills || '[]'); } catch { skills = []; }

    const [stats, achievements] = await Promise.all([api('/api/attendance/stats'), api('/api/ratings?student_id=' + user.id)]);

    pc.innerHTML = `
      <div class="page-header"><div><h2>My Profile</h2><p>Your personal information</p></div>
        <button class="btn btn-primary" onclick="showEditProfileModal()"><i class="ri-edit-line"></i> Edit Profile</button>
      </div>
      <div class="grid-2">
        <div class="card">
          <div class="card-body" style="text-align:center;padding:40px">
            <div class="user-cell-avatar" style="width:80px;height:80px;font-size:28px;margin:0 auto 16px;border-radius:20px">${user.full_name.split(' ').map(n => n[0]).join('')}</div>
            <h2 style="font-size:22px">${user.full_name}</h2>
            <p style="color:var(--text-secondary);margin-top:4px">${user.email}</p>
            <span class="status-badge active" style="margin-top:12px;display:inline-block">${user.role}</span>
            ${p.university ? `<p style="margin-top:12px;color:var(--text-secondary)"><i class="ri-building-line"></i> ${p.university}</p>` : ''}
            ${p.github ? `<p style="margin-top:8px"><a href="${p.github}" target="_blank" style="color:var(--accent);text-decoration:none"><i class="ri-github-line"></i> GitHub</a></p>` : ''}
          </div>
        </div>
        <div class="card">
          <div class="card-header"><h3>Stats</h3></div>
          <div class="card-body">
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
              <div style="text-align:center;padding:16px;background:rgba(16,185,129,0.06);border-radius:12px"><h3 style="color:var(--success)">${stats.present || 0}</h3><p style="font-size:12px;color:var(--text-secondary)">Present</p></div>
              <div style="text-align:center;padding:16px;background:rgba(245,158,11,0.06);border-radius:12px"><h3 style="color:var(--warning)">${stats.late || 0}</h3><p style="font-size:12px;color:var(--text-secondary)">Late</p></div>
              <div style="text-align:center;padding:16px;background:rgba(0,212,255,0.06);border-radius:12px"><h3 style="color:var(--accent)">${stats.rate}%</h3><p style="font-size:12px;color:var(--text-secondary)">Rate</p></div>
              <div style="text-align:center;padding:16px;background:rgba(139,92,246,0.06);border-radius:12px"><h3 style="color:var(--purple)">${p.total_score || 0}</h3><p style="font-size:12px;color:var(--text-secondary)">Score</p></div>
            </div>
            ${skills.length > 0 ? `<div style="margin-top:20px"><h4 style="font-size:13px;margin-bottom:10px">Skills</h4><div style="display:flex;flex-wrap:wrap;gap:8px">${skills.map(s => `<span class="status-badge" style="background:rgba(0,212,255,0.08);color:var(--accent)">${s}</span>`).join('')}</div></div>` : ''}
          </div>
        </div>
      </div>`;
  } catch (e) { pc.innerHTML = `<div class="empty-state"><p>${e.message}</p></div>`; }
}

function showEditProfileModal() {
  showModal('Edit Profile', `
    <div class="form-group"><label>Full Name</label><input type="text" class="form-control" id="editName" value="${currentUser.full_name}"></div>
    <div class="form-group"><label>Phone</label><input type="text" class="form-control" id="editPhone" value="${currentUser.phone || ''}" placeholder="+998..."></div>
    ${currentUser.role === 'student' ? `
      <div class="form-group"><label>University</label><input type="text" class="form-control" id="editUniv" placeholder="TATU"></div>
      <div class="form-group"><label>GitHub URL</label><input type="text" class="form-control" id="editGithub" placeholder="https://github.com/..."></div>
      <div class="form-group"><label>Bio</label><textarea class="form-control" id="editBio" placeholder="About you..."></textarea></div>
    ` : ''}
  `, async () => {
    const data = { full_name: document.getElementById('editName').value, phone: document.getElementById('editPhone').value };
    if (currentUser.role === 'student') {
      data.university = document.getElementById('editUniv')?.value;
      data.github = document.getElementById('editGithub')?.value;
      data.bio = document.getElementById('editBio')?.value;
    }
    await api('/api/users/profile', { method: 'PUT', body: JSON.stringify(data) });
    showToast('Profile updated!', 'success');
    closeModal();
    const me = await api('/api/auth/me');
    currentUser = me;
    renderProfile();
  });
}

// ===== ACHIEVEMENTS =====
async function renderAchievements() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `<div class="page-header"><div><h2>🏆 Achievements</h2><p>Your earned badges</p></div></div>
    <div id="achievementsList"><div style="text-align:center;padding:40px"><div class="loading-spinner"></div></div></div>`;
  // We'll show via the user profile
  try {
    const data = await api('/api/auth/me');
    // simple display
    pc.innerHTML = `
      <div class="page-header"><div><h2>🏆 Achievements</h2><p>Your milestones and badges</p></div></div>
      <div class="stats-grid">
        <div class="stat-card blue"><h3>${data.profile?.total_score || 0}</h3><p>Total Score</p></div>
        <div class="stat-card purple"><h3>${data.profile?.level || 'beginner'}</h3><p>Current Level</p></div>
      </div>
      <div class="card"><div class="card-body"><div class="empty-state"><i class="ri-award-line"></i><h3>Keep going!</h3><p>Complete tasks and improve to earn achievements</p></div></div></div>`;
  } catch (e) { showToast(e.message, 'error'); }
}

// ===== COURSES =====
async function renderCourses() {
  const pc = document.getElementById('pageContent');
  pc.innerHTML = `<div class="page-header"><div><h2>Courses</h2><p>Available courses</p></div></div>
    <div class="card"><div class="card-body"><div class="empty-state"><i class="ri-book-open-line"></i><h3>Courses</h3><p>Course management coming soon</p></div></div></div>`;
}

// ===== MODAL SYSTEM =====
function showModal(title, bodyHTML, onConfirm) {
  // Remove existing
  document.getElementById('globalModal')?.remove();

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay show';
  overlay.id = 'globalModal';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${title}</h3><button class="modal-close" onclick="closeModal()">×</button></div>
      <div class="modal-body">${bodyHTML}</div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" id="modalConfirmBtn">Confirm</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);

  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });

  if (onConfirm) {
    document.getElementById('modalConfirmBtn').onclick = async () => {
      try { await onConfirm(); } catch (e) { showToast(e.message, 'error'); }
    };
  }
}

function closeModal() {
  document.getElementById('globalModal')?.remove();
}

// ===== UTILITIES =====
function timeAgo(dateStr) {
  if (!dateStr) return '';
  const now = new Date();
  const date = new Date(dateStr);
  const diff = Math.floor((now - date) / 1000);
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return date.toLocaleDateString();
}

// ===== INIT =====
async function init() {
  if (token) {
    const ok = await loadUser();
    if (ok) { initSocket(); renderApp(); }
    else renderLogin();
  } else {
    renderLogin();
  }
}

init();
