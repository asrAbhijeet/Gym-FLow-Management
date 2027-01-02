/*
 * GymFlow — Gym Management System
 * Front-end-only academic project implementation.
 * Persistence: browser localStorage. No server or payment gateway is used.
 */
'use strict';

const STORAGE_KEY = 'gymflow.gym-management.v1';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function dateOffset(days) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function createSeedData() {
  const plans = [
    { id: 'PLAN-01', name: 'Starter', monthlyCost: 799, description: 'A simple start to your fitness journey.', accent: 'blue' },
    { id: 'PLAN-02', name: 'Pro', monthlyCost: 1299, description: 'For members building a consistent routine.', accent: 'lime' },
    { id: 'PLAN-03', name: 'Elite', monthlyCost: 1999, description: 'A premium all-round training experience.', accent: 'purple' }
  ];
  const members = [
    { id: 'GYM-1001', name: 'Aarav Sharma', age: 24, joinDate: dateOffset(-3), planId: 'PLAN-02', feeStatus: 'Paid' },
    { id: 'GYM-1002', name: 'Priya Patel', age: 22, joinDate: dateOffset(-7), planId: 'PLAN-03', feeStatus: 'Paid' },
    { id: 'GYM-1003', name: 'Rahul Verma', age: 28, joinDate: dateOffset(-12), planId: 'PLAN-01', feeStatus: 'Pending' },
    { id: 'GYM-1004', name: 'Ananya Singh', age: 26, joinDate: dateOffset(-19), planId: 'PLAN-02', feeStatus: 'Paid' },
    { id: 'GYM-1005', name: 'Kabir Khan', age: 31, joinDate: dateOffset(-25), planId: 'PLAN-03', feeStatus: 'Pending' },
    { id: 'GYM-1006', name: 'Meera Joshi', age: 21, joinDate: dateOffset(-31), planId: 'PLAN-01', feeStatus: 'Paid' },
    { id: 'GYM-1007', name: 'Dev Malhotra', age: 29, joinDate: dateOffset(-42), planId: 'PLAN-02', feeStatus: 'Paid' },
    { id: 'GYM-1008', name: 'Isha Gupta', age: 23, joinDate: dateOffset(-55), planId: 'PLAN-01', feeStatus: 'Pending' }
  ];
  return { members, plans, workoutLogs: {}, weightLogs: {}, payments: [], nextMemberNumber: 1009, nextPlanNumber: 4 };
}

function loadDatabase() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.members) || !Array.isArray(parsed.plans)) return createSeedData();
    return {
      members: parsed.members,
      plans: parsed.plans,
      nextMemberNumber: Number.isInteger(parsed.nextMemberNumber) ? parsed.nextMemberNumber : 1001,
      nextPlanNumber: Number.isInteger(parsed.nextPlanNumber) ? parsed.nextPlanNumber : 1,
      workoutLogs: parsed.workoutLogs && typeof parsed.workoutLogs === 'object' ? parsed.workoutLogs : {},
      weightLogs: parsed.weightLogs && typeof parsed.weightLogs === 'object' ? parsed.weightLogs : {},
      payments: Array.isArray(parsed.payments) ? parsed.payments : []
    };
  } catch (error) {
    console.warn('Could not read GymFlow local data. Loading sample data instead.', error);
    return createSeedData();
  }
}

const db = loadDatabase();
const state = {
  page: 'dashboard',
  role: 'admin',
  query: '',
  memberFilter: 'all',
  paymentFilter: 'all',
  currentMemberId: 'GYM-1001'
};

function saveDatabase() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    updateMemberCount();
    return true;
  } catch (error) {
    console.error('GymFlow could not save local data:', error);
    showToast('Browser storage is unavailable or full. Your latest change may not persist.', 'error');
    return false;
  }
}

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map(part => part[0] || '').join('').toUpperCase();
}

function getPlan(planId) {
  return db.plans.find(plan => plan.id === planId) || null;
}

function isAdmin() {
  return state.role === 'admin';
}

function updateMemberCount() {
  const count = $('#navMemberCount');
  if (count) count.textContent = db.members.length;
}

function showToast(message, type = 'success') {
  const region = $('#toastRegion');
  if (!region) return;
  const toast = document.createElement('div');
  toast.className = `toast${type === 'error' ? ' error' : ''}`;
  toast.innerHTML = `<span class="toast-mark">${type === 'error' ? '!' : '✓'}</span><span>${escapeHTML(message)}</span>`;
  region.appendChild(toast);
  window.setTimeout(() => toast.remove(), 3400);
}

function pageTitle(page) {
  return ({ dashboard: 'Overview', members: 'Members', plans: 'Membership plans', payments: 'Fee tracking', settings: 'Settings & data', 'member-dashboard': 'My fitness', workouts: 'Daily workouts', progress: 'My progress', membership: 'My membership' })[page] || 'Overview';
}

function setPage(page) {
  state.page = page;
  state.memberFilter = 'all';
  state.paymentFilter = 'all';
  renderPage();
  $('#mainContent').focus({ preventScroll: true });
}

function renderPage() {
  const content = $('#mainContent');
  if (!content) return;
  $('#breadcrumbPage').textContent = pageTitle(state.page);
  const nav = $('.nav-list');
  if (nav) {
    if (state.role === 'member') {
      nav.innerHTML = `<div class="nav-label">MY FITNESS</div><button class="nav-item" data-page="member-dashboard"><span class="nav-icon">▦</span><span>My dashboard</span></button><button class="nav-item" data-page="workouts"><span class="nav-icon">✦</span><span>Daily workouts</span></button><button class="nav-item" data-page="progress"><span class="nav-icon">↗</span><span>My progress</span></button><button class="nav-item" data-page="membership"><span class="nav-icon">◈</span><span>Membership & payment</span></button>`;
    } else {
      nav.innerHTML = `<div class="nav-label">WORKSPACE</div><button class="nav-item" data-page="dashboard"><span class="nav-icon">▦</span><span>Overview</span></button><button class="nav-item" data-page="members"><span class="nav-icon">♙</span><span>Members</span><span class="nav-count" id="navMemberCount">${db.members.length}</span></button><button class="nav-item" data-page="plans"><span class="nav-icon">▤</span><span>Membership plans</span></button><button class="nav-item" data-page="payments"><span class="nav-icon">◈</span><span>Fee tracking</span></button>`;
    }
  }
  $$('.nav-item[data-page]').forEach(button => button.classList.toggle('active', button.dataset.page === state.page));
  const roleSelect = $('#roleSelect');
  if (roleSelect) roleSelect.value = state.role;
  const avatar = $('#topAvatar');
  if (avatar) {
    avatar.textContent = state.role === 'admin' ? 'A' : state.role === 'frontdesk' ? 'F' : initials(getCurrentMember()?.name || 'M');
    avatar.className = `avatar ${state.role === 'admin' ? 'avatar-admin' : 'avatar-frontdesk'}`;
  }
  updateMemberCount();
  const renderers = {
    dashboard: renderDashboard,
    members: renderMembersPage,
    plans: renderPlansPage,
    payments: renderPaymentsPage,
    settings: renderSettingsPage,
    'member-dashboard': renderMemberDashboard,
    workouts: renderWorkoutsPage,
    progress: renderProgressPage,
    membership: renderMemberMembershipPage
  };
  content.innerHTML = (renderers[state.page] || renderDashboard)();
}

function pageHeading(eyebrow, title, subtitle, action = '') {
  return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${subtitle}</p></div>${action}</div>`;
}

function metricCard(label, value, note, icon, tone) {
  return `<article class="metric-card"><div class="metric-top"><span>${label}</span><span class="metric-icon ${tone}">${icon}</span></div><div class="metric-value">${value}</div><div class="metric-note">${note}</div></article>`;
}

function memberRows(members, compact = false) {
  if (!members.length) return '';
  return members.map((member, index) => {
    const plan = getPlan(member.planId);
    const avatarClass = `a${(index % 4) + 1}`;
    const actions = isAdmin()
      ? `<button class="icon-btn" title="View details" aria-label="View ${escapeHTML(member.name)}" data-action="view-member" data-id="${escapeHTML(member.id)}">⌕</button><button class="icon-btn" title="Edit member" aria-label="Edit ${escapeHTML(member.name)}" data-action="edit-member" data-id="${escapeHTML(member.id)}">✎</button><button class="icon-btn danger" title="Delete member" aria-label="Delete ${escapeHTML(member.name)}" data-action="delete-member" data-id="${escapeHTML(member.id)}">×</button>`
      : `<button class="icon-btn" title="View details" aria-label="View ${escapeHTML(member.name)}" data-action="view-member" data-id="${escapeHTML(member.id)}">⌕</button>`;
    return `<tr>
      <td><div class="member-cell"><span class="member-avatar ${avatarClass}">${escapeHTML(initials(member.name))}</span><div><div class="member-name">${escapeHTML(member.name)}</div><div class="member-id">${escapeHTML(member.id)}</div></div></div></td>
      ${compact ? '' : `<td class="plan-name">${escapeHTML(plan?.name || 'Plan removed')}</td><td>${formatDate(member.joinDate)}</td><td>${escapeHTML(member.age)} yrs</td>`}
      <td><span class="status-pill ${member.feeStatus === 'Paid' ? 'status-paid' : 'status-pending'}">${escapeHTML(member.feeStatus)}</span></td>
      <td><div class="action-buttons">${actions}</div></td>
    </tr>`;
  }).join('');
}

function emptyState(title, body, action = '') {
  return `<div class="empty-state"><div class="empty-icon">⌕</div><h3>${title}</h3><p>${body}</p>${action}</div>`;
}

function renderDashboard() {
  const total = db.members.length;
  const paid = db.members.filter(member => member.feeStatus === 'Paid').length;
  const pending = db.members.filter(member => member.feeStatus === 'Pending').length;
  const paidValue = db.members.filter(member => member.feeStatus === 'Paid').reduce((sum, member) => sum + (Number(getPlan(member.planId)?.monthlyCost) || 0), 0);
  const paidPercent = total ? Math.round((paid / total) * 100) : 0;
  const pendingPercent = total ? 100 - paidPercent : 0;
  const recent = [...db.members].sort((a, b) => String(b.joinDate).localeCompare(String(a.joinDate))).slice(0, 5);
  const planCounts = db.plans.map(plan => ({ ...plan, count: db.members.filter(member => member.planId === plan.id).length }));
  const maxCount = Math.max(1, ...planCounts.map(plan => plan.count));
  const donutStyle = total
    ? `background:conic-gradient(var(--accent) 0deg ${paidPercent * 3.6}deg, #2d3948 ${paidPercent * 3.6}deg 360deg)`
    : 'background:#2d3948';
  const addButton = isAdmin() ? `<button class="btn btn-primary" data-action="add-member"><span class="plus">+</span> Add member</button>` : '';
  return `${pageHeading('YOUR GYM AT A GLANCE', `Good ${getGreeting()}, ${isAdmin() ? 'Admin' : 'Front desk'}`, 'Here is what is happening at your gym today.', addButton)}
    <section class="metrics-grid">
      ${metricCard('Total members', total.toLocaleString('en-IN'), 'All member records', '♙', 'lime')}
      ${metricCard('Fee paid', paid.toLocaleString('en-IN'), `<strong>${paidPercent}%</strong> of all members`, '✓', 'blue')}
      ${metricCard('Pending dues', pending.toLocaleString('en-IN'), 'Members to follow up', '◷', 'orange')}
      ${metricCard('Paid plan value', formatCurrency(paidValue), 'Monthly plan value of Paid members', '₹', 'purple')}
    </section>
    <section class="dashboard-grid">
      <article class="panel">
        <div class="panel-header"><div><h2>Fee status overview</h2><div class="panel-subtitle">A live view of member payment records</div></div><div class="chart-legend"><span class="legend-item"><i class="legend-dot"></i>Paid</span><span class="legend-item"><i class="legend-dot pending"></i>Pending</span></div></div>
        <div class="panel-body"><div class="payment-chart"><div class="donut" style="${donutStyle}"><div class="donut-center"><strong>${paidPercent}%</strong><small>paid</small></div></div><div class="chart-stats">
          <div><div class="chart-stat"><span class="chart-stat-label"><i class="legend-dot"></i>Fee paid</span><strong>${paid}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${paidPercent}%"></div></div></div>
          <div><div class="chart-stat"><span class="chart-stat-label"><i class="legend-dot pending"></i>Pending</span><strong>${pending}</strong></div><div class="bar-track"><div class="bar-fill pending" style="width:${pendingPercent}%"></div></div></div>
          <div class="chart-stat"><span class="chart-stat-label">Total records</span><strong>${total}</strong></div>
        </div></div></div>
      </article>
      <article class="panel">
        <div class="panel-header"><div><h2>Plan distribution</h2><div class="panel-subtitle">Members across available plans</div></div><button class="panel-link" data-page="plans">View plans ↗</button></div>
        <div class="panel-body"><div class="distribution-list">${planCounts.length ? planCounts.map((plan, index) => `<div class="distribution-row"><div class="distribution-name"><i class="plan-dot ${index === 1 ? '' : index === 2 ? 'purple' : 'orange'}"></i>${escapeHTML(plan.name)}</div><strong>${plan.count}</strong><div class="bar-track"><div class="bar-fill" style="width:${(plan.count / maxCount) * 100}%;background:${index === 1 ? 'var(--accent)' : index === 2 ? 'var(--purple)' : 'var(--blue)'}"></div></div></div>`).join('') : emptyState('No plans yet', 'Create a membership plan to get started.')}</div></div>
      </article>
    </section>
    <section class="panel table-panel">
      <div class="panel-header"><div><h2>Recently joined members</h2><div class="panel-subtitle">The latest member registrations in your workspace</div></div><button class="panel-link" data-page="members">View all members ↗</button></div>
      ${recent.length ? `<div class="table-wrap"><table><thead><tr><th>Member</th><th>Membership plan</th><th>Join date</th><th>Age</th><th>Fee status</th><th></th></tr></thead><tbody>${memberRows(recent)}</tbody></table></div><div class="table-footer"><span>Showing ${recent.length} of ${total} members</span><span>Updates automatically</span></div>` : emptyState('No members yet', 'Add your first gym member to start using the dashboard.', isAdmin() ? '<button class="btn btn-primary" data-action="add-member">+ Add first member</button>' : '')}
    </section>`;
}


const DAILY_EXERCISES = [
  { id: 'warmup', name: 'Warm-up & mobility', detail: '5 minutes · light movement', sets: '5 min', category: 'Warm-up' },
  { id: 'pushups', name: 'Push-ups', detail: 'Chest, shoulders and triceps', sets: '3 × 12 reps', category: 'Strength' },
  { id: 'squats', name: 'Bodyweight squats', detail: 'Legs and glutes', sets: '3 × 15 reps', category: 'Strength' },
  { id: 'plank', name: 'Plank hold', detail: 'Core stability', sets: '3 × 30 sec', category: 'Core' },
  { id: 'walk', name: 'Brisk walk / cycling', detail: 'Moderate steady cardio', sets: '10 min', category: 'Cardio' },
  { id: 'cooldown', name: 'Stretch & cool down', detail: 'Relaxed full-body stretches', sets: '5 min', category: 'Recovery' }
];
function getCurrentMember() {
  return db.members.find(m => m.id === state.currentMemberId) || db.members[0] || null;
}
function memberLogKey(memberId = state.currentMemberId, date = dateOffset(0)) { return `${memberId}:${date}`; }
function getTodayLog() { return db.workoutLogs[memberLogKey()] || []; }
function renderMemberDashboard() {
  const member = getCurrentMember();
  if (!member) return `${pageHeading('MEMBER SPACE', 'Welcome to GymFlow', 'Ask the gym administrator to add your member profile.')}<section class="panel">${emptyState('No member profile found', 'The member demo needs at least one member record. Switch to Admin and add a member.')}</section>`;
  const plan = getPlan(member.planId);
  const done = getTodayLog().length;
  const percent = Math.round(done / DAILY_EXERCISES.length * 100);
  const logs = Object.entries(db.workoutLogs).filter(([key, value]) => key.startsWith(member.id + ':') && value.length).length;
  const streak = Math.min(logs, 7);
  return `${pageHeading('YOUR FITNESS SPACE', `Welcome back, ${escapeHTML(member.name.split(' ')[0])} 👋`, 'A small step every day adds up. Here is your fitness plan for today.', `<div class="member-head-actions"><select id="memberPicker" aria-label="Choose demo member">${db.members.map(m=>`<option value="${escapeHTML(m.id)}" ${m.id===member.id?'selected':''}>${escapeHTML(m.name)} · ${escapeHTML(m.id)}</option>`).join('')}</select><button class="btn btn-primary" data-page="workouts">Start today’s workout ↗</button></div>`)}
    <section class="metrics-grid">
      ${metricCard('Today’s completion', `${percent}%`, `${done} of ${DAILY_EXERCISES.length} activities done`, '✓', 'lime')}
      ${metricCard('Workout days logged', `${logs}`, 'Days with completed activity', '✦', 'blue')}
      ${metricCard('Current plan', escapeHTML(plan?.name || 'Not assigned'), plan ? `${formatCurrency(plan.monthlyCost)} / month` : 'Contact your gym', '◈', 'purple')}
      ${metricCard('Membership fee', escapeHTML(member.feeStatus), member.feeStatus === 'Paid' ? 'You are up to date' : 'Payment is pending', '₹', 'orange')}
    </section>
    <section class="dashboard-grid"><article class="panel"><div class="panel-header"><div><h2>Today’s workout</h2><div class="panel-subtitle">Complete each activity to track your day</div></div><button class="panel-link" data-page="workouts">Open workout ↗</button></div><div class="panel-body"><div class="member-progress-track"><div class="member-progress-fill" style="width:${percent}%"></div></div><div class="member-progress-caption"><strong>${percent}% complete</strong><span>${done}/${DAILY_EXERCISES.length} completed</span></div>${DAILY_EXERCISES.slice(0,4).map(ex=>`<div class="exercise-mini"><span class="exercise-check ${getTodayLog().includes(ex.id)?'done':''}">${getTodayLog().includes(ex.id)?'✓':'○'}</span><div><strong>${ex.name}</strong><small>${ex.sets}</small></div><span class="exercise-tag">${ex.category}</span></div>`).join('')}</div></article>
    <article class="panel"><div class="panel-header"><div><h2>Your membership</h2><div class="panel-subtitle">Plan and fee summary</div></div></div><div class="panel-body"><div class="membership-highlight"><span class="plan-symbol">✦</span><div><strong>${escapeHTML(plan?.name || 'No plan')}</strong><small>Monthly membership</small></div><b>${formatCurrency(plan?.monthlyCost || 0)}</b></div><div class="detail-list"><div class="detail-item"><span>MEMBER ID</span><strong>${escapeHTML(member.id)}</strong></div><div class="detail-item"><span>JOINED</span><strong>${formatDate(member.joinDate)}</strong></div><div class="detail-item"><span>FEE STATUS</span><strong><span class="status-pill ${member.feeStatus==='Paid'?'status-paid':'status-pending'}">${escapeHTML(member.feeStatus)}</span></strong></div></div><button class="btn btn-primary btn-block" data-page="membership">View membership & payment</button></div></article></section>`;
}
function renderWorkoutsPage() {
  const member=getCurrentMember(); if(!member) return emptyState('No member profile','Add a member from Admin first.');
  const done=getTodayLog(); const percent=Math.round(done.length/DAILY_EXERCISES.length*100);
  return `${pageHeading('DAILY TRAINING', 'Your workout checklist', 'Tick off each activity as you complete it. Your daily progress is saved in this browser.', `<span class="status-pill status-paid">${done.length}/${DAILY_EXERCISES.length} completed</span>`)}
    <section class="panel workout-panel"><div class="panel-header"><div><h2>Today · ${formatDate(dateOffset(0))}</h2><div class="panel-subtitle">A balanced beginner-friendly sample routine</div></div><span class="exercise-tag">Full body</span></div><div class="panel-body"><div class="member-progress-track"><div class="member-progress-fill" style="width:${percent}%"></div></div><div class="member-progress-caption"><strong>${percent}% complete</strong><span>${DAILY_EXERCISES.length-done.length} remaining</span></div>${DAILY_EXERCISES.map((ex,i)=>`<label class="workout-task"><input type="checkbox" data-workout="${ex.id}" ${done.includes(ex.id)?'checked':''}><span class="workout-number">${String(i+1).padStart(2,'0')}</span><span class="workout-task-copy"><strong>${ex.name}</strong><small>${ex.detail}</small></span><span class="workout-task-meta"><b>${ex.sets}</b><small>${ex.category}</small></span></label>`).join('')}<div class="workout-tip"><strong>Training tip</strong><p>Use controlled form, take rest when needed, and stop if you feel pain or dizziness. Adjust exercises to your ability.</p></div></div></section>`;
}
function renderProgressPage() {
  const member=getCurrentMember(); if(!member) return emptyState('No member profile','Add a member from Admin first.');
  const entries=Object.entries(db.workoutLogs).filter(([key,val])=>key.startsWith(member.id+':')&&val.length).sort((a,b)=>b[0].localeCompare(a[0]));
  const weights=db.weightLogs[member.id]||[];
  return `${pageHeading('YOUR JOURNEY', 'Fitness progress', 'Track consistency and optionally record your body weight. This is a personal tracking tool, not a medical assessment.')}
    <section class="metrics-grid">${metricCard('Workout days', entries.length, 'Days with activity completed', '✦', 'lime')}${metricCard('Activities completed', entries.reduce((s,x)=>s+x[1].length,0), 'Total logged exercises', '✓', 'blue')}${metricCard('Latest weight', weights.length?`${weights[weights.length-1].value} kg`:'—', weights.length?formatDate(weights[weights.length-1].date):'Add a check-in below', '↗', 'purple')}${metricCard('Membership', escapeHTML(member.feeStatus), 'Current fee record', '◈', 'orange')}</section>
    <section class="dashboard-grid"><article class="panel"><div class="panel-header"><div><h2>Workout history</h2><div class="panel-subtitle">Your recent completed workout days</div></div></div><div class="panel-body">${entries.length?entries.slice(0,10).map(([key,val])=>`<div class="exercise-mini"><span class="exercise-check done">✓</span><div><strong>${formatDate(key.split(':')[1])}</strong><small>${val.length} activities completed</small></div><span class="exercise-tag">Logged</span></div>`).join(''):'<p class="muted-copy">No completed workouts yet. Visit Daily workouts to start tracking.</p>'}</div></article>
    <article class="panel"><div class="panel-header"><div><h2>Weight check-in</h2><div class="panel-subtitle">Record a measurement when you choose</div></div></div><div class="panel-body"><form id="weightForm" class="weight-form"><label>Weight (kg)<input name="weight" type="number" min="20" max="350" step="0.1" required placeholder="e.g. 68.5"></label><button class="btn btn-primary" type="submit">Save check-in</button></form>${weights.slice(-5).reverse().map(w=>`<div class="exercise-mini"><div><strong>${w.value} kg</strong><small>${formatDate(w.date)}</small></div></div>`).join('')}</div></article></section>`;
}
function renderMemberMembershipPage() {
  const member=getCurrentMember(); if(!member) return emptyState('No member profile','Add a member from Admin first.');
  const plan=getPlan(member.planId); const paid=(member.feeStatus==='Paid');
  return `${pageHeading('MEMBERSHIP & BILLING', 'Your membership', 'Review your current plan and use the demo checkout for your college presentation.')}
    <section class="dashboard-grid"><article class="panel"><div class="panel-header"><div><h2>Current plan</h2><div class="panel-subtitle">Your gym subscription details</div></div><span class="status-pill ${paid?'status-paid':'status-pending'}">${paid?'Paid':'Pending'}</span></div><div class="panel-body"><div class="membership-highlight"><span class="plan-symbol">✦</span><div><strong>${escapeHTML(plan?.name||'No plan assigned')}</strong><small>Monthly membership</small></div><b>${formatCurrency(plan?.monthlyCost||0)}</b></div><div class="detail-list"><div class="detail-item"><span>MEMBER</span><strong>${escapeHTML(member.name)}</strong></div><div class="detail-item"><span>MEMBER ID</span><strong>${escapeHTML(member.id)}</strong></div><div class="detail-item"><span>JOIN DATE</span><strong>${formatDate(member.joinDate)}</strong></div><div class="detail-item"><span>PAYMENT STATUS</span><strong>${escapeHTML(member.feeStatus)}</strong></div></div><button class="btn btn-primary btn-block" data-action="demo-payment" ${paid?'disabled':''}>${paid?'Membership fee paid':'Pay membership fee · '+formatCurrency(plan?.monthlyCost||0)}</button><p class="muted-copy">Demo checkout only. No real UPI/card transaction is initiated and no money is collected.</p></div></article>
    <article class="panel"><div class="panel-header"><div><h2>Payment history</h2><div class="panel-subtitle">Transactions recorded in this browser</div></div></div><div class="panel-body">${(db.payments||[]).filter(x=>x.memberId===member.id).length?(db.payments||[]).filter(x=>x.memberId===member.id).slice().reverse().map(x=>`<div class="exercise-mini"><span class="exercise-check done">✓</span><div><strong>${formatCurrency(x.amount)} · ${escapeHTML(x.method)}</strong><small>${formatDate(x.date)} · ${escapeHTML(x.reference)}</small></div><span class="status-pill status-paid">Demo</span></div>`).join(''):'<p class="muted-copy">No payment records yet.</p>'}<div class="workout-tip"><strong>Payment safety</strong><p>This academic demo records a simulated payment locally. Connect a verified payment gateway and backend before accepting real payments.</p></div></div></article></section>`;
}
function saveWorkoutToggle(id, checked) {
  const key=memberLogKey(); const current=new Set(db.workoutLogs[key]||[]); checked?current.add(id):current.delete(id); db.workoutLogs[key]=[...current]; saveDatabase(); renderPage();
  showToast(checked?'Workout activity completed!':'Activity marked incomplete.');
}
function recordDemoPayment() {
  const member=getCurrentMember(); if(!member) return;
  if(member.feeStatus==='Paid') return showToast('This membership is already marked Paid.');
  const plan=getPlan(member.planId); const method='Demo UPI';
  if(!window.confirm(`Simulate a payment of ${formatCurrency(plan?.monthlyCost||0)} for ${member.name}? No real money will be collected.`)) return;
  member.feeStatus='Paid'; db.payments=db.payments||[]; db.payments.push({memberId:member.id,amount:plan?.monthlyCost||0,method,date:dateOffset(0),reference:'DEMO-'+Date.now().toString().slice(-6)}); saveDatabase(); renderPage(); showToast('Demo payment recorded locally. No money was charged.');
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 17) return 'afternoon';
  return 'evening';
}

function filteredMembers(filter = state.memberFilter) {
  const query = state.query.trim().toLowerCase();
  return [...db.members]
    .filter(member => filter === 'all' || member.feeStatus.toLowerCase() === filter)
    .filter(member => {
      if (!query) return true;
      const plan = getPlan(member.planId);
      return [member.name, member.id, member.age, member.feeStatus, plan?.name].some(value => String(value ?? '').toLowerCase().includes(query));
    })
    .sort((a, b) => String(b.joinDate).localeCompare(String(a.joinDate)));
}

function renderMembersPage() {
  const members = filteredMembers();
  const addButton = isAdmin() ? `<button class="btn btn-primary" data-action="add-member"><span class="plus">+</span> Add member</button>` : '';
  const filterButtons = ['all', 'paid', 'pending'].map(filter => `<button class="filter-btn ${state.memberFilter === filter ? 'active' : ''}" data-filter="${filter}">${filter[0].toUpperCase() + filter.slice(1)}</button>`).join('');
  return `${pageHeading('MEMBER DIRECTORY', 'Members', 'Manage member profiles and keep fee records up to date.', addButton)}
    <div class="section-toolbar"><div class="filter-group">${filterButtons}</div><div class="table-tools"><span class="settings-value">${members.length} result${members.length === 1 ? '' : 's'}</span></div></div>
    <section class="panel table-panel">
      ${members.length ? `<div class="table-wrap"><table><thead><tr><th>Member</th><th>Membership plan</th><th>Join date</th><th>Age</th><th>Fee status</th><th>Actions</th></tr></thead><tbody>${memberRows(members)}</tbody></table></div><div class="table-footer"><span>Showing ${members.length} of ${db.members.length} members</span><span>${isAdmin() ? 'Admin access enabled' : 'Read-only front desk view'}</span></div>` : emptyState(state.query ? 'No matching members' : 'No members in this view', state.query ? 'Try a different name, member ID or plan.' : 'There are no records in this filter yet.', state.query ? '<button class="btn btn-secondary" data-action="clear-search">Clear search</button>' : (isAdmin() ? '<button class="btn btn-primary" data-action="add-member">+ Add member</button>' : ''))}
    </section>
    ${!isAdmin() ? '<div class="page-note"><span>ⓘ</span> Front desk access is read-only in this demo. Member creation, editing and deletion are reserved for Admin.</div>' : ''}`;
}

function renderPlansPage() {
  const cards = db.plans.map((plan, index) => {
    const count = db.members.filter(member => member.planId === plan.id).length;
    const featured = index === 1;
    const symbol = index === 0 ? '↗' : index === 1 ? '✦' : '◆';
    return `<article class="plan-card ${featured ? 'featured' : ''}"><div class="plan-card-top"><span class="plan-symbol">${symbol}</span>${featured ? '<span class="plan-tag">MOST POPULAR</span>' : ''}</div><h3>${escapeHTML(plan.name)}</h3><p class="plan-description">${escapeHTML(plan.description || 'Gym membership plan.')}</p><div class="plan-price">${formatCurrency(plan.monthlyCost)}<small> / month</small></div><div class="plan-meta"><span>Members enrolled</span><strong>${count}</strong></div><div class="plan-card-actions">${isAdmin() ? `<button class="btn btn-secondary" data-action="edit-plan" data-id="${escapeHTML(plan.id)}">Edit plan</button><button class="btn btn-ghost" data-action="delete-plan" data-id="${escapeHTML(plan.id)}" ${count ? 'disabled title="Members are currently assigned to this plan"' : ''}>Delete</button>` : '<span class="form-hint">View only</span>'}</div></article>`;
  }).join('');
  const action = isAdmin() ? '<button class="btn btn-primary" data-action="add-plan"><span class="plus">+</span> Add plan</button>' : '';
  return `${pageHeading('MEMBERSHIP CATALOG', 'Membership plans', 'Set monthly membership tiers and see how many members are enrolled.', action)}
    ${db.plans.length ? `<section class="plans-grid">${cards}</section>` : emptyState('No membership plans', 'Create a plan before registering members.', isAdmin() ? '<button class="btn btn-primary" data-action="add-plan">+ Create first plan</button>' : '')}
    <div class="page-note"><span>ⓘ</span> Plan prices are sample INR values and can be edited for your gym. Membership duration is represented as a monthly plan in this SRS implementation.</div>`;
}

function renderPaymentsPage() {
  const filtered = [...db.members]
    .filter(member => state.paymentFilter === 'all' || member.feeStatus.toLowerCase() === state.paymentFilter)
    .filter(member => {
      const query = state.query.trim().toLowerCase();
      return !query || [member.name, member.id, member.feeStatus, getPlan(member.planId)?.name].some(value => String(value ?? '').toLowerCase().includes(query));
    })
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const paid = db.members.filter(member => member.feeStatus === 'Paid').length;
  const pending = db.members.filter(member => member.feeStatus === 'Pending').length;
  const paidValue = db.members.filter(member => member.feeStatus === 'Paid').reduce((sum, member) => sum + (Number(getPlan(member.planId)?.monthlyCost) || 0), 0);
  const filters = ['all', 'paid', 'pending'].map(filter => `<button class="filter-btn ${state.paymentFilter === filter ? 'active' : ''}" data-payment-filter="${filter}">${filter[0].toUpperCase() + filter.slice(1)}</button>`).join('');
  const rows = filtered.map((member, index) => {
    const plan = getPlan(member.planId);
    const updateButton = isAdmin()
      ? (member.feeStatus === 'Paid'
        ? `<button class="btn btn-ghost" style="min-height:28px;padding:0 9px;font-size:8px" data-action="set-fee" data-id="${escapeHTML(member.id)}" data-status="Pending">Mark pending</button>`
        : `<button class="btn btn-secondary" style="min-height:28px;padding:0 9px;font-size:8px" data-action="set-fee" data-id="${escapeHTML(member.id)}" data-status="Paid">Mark paid</button>`)
      : '<span class="form-hint">Audit only</span>';
    return `<tr><td><div class="member-cell"><span class="member-avatar a${(index % 4) + 1}">${escapeHTML(initials(member.name))}</span><div><div class="member-name">${escapeHTML(member.name)}</div><div class="member-id">${escapeHTML(member.id)}</div></div></div></td><td>${escapeHTML(plan?.name || 'Plan removed')}</td><td>${formatCurrency(plan?.monthlyCost || 0)}</td><td><span class="status-pill ${member.feeStatus === 'Paid' ? 'status-paid' : 'status-pending'}">${escapeHTML(member.feeStatus)}</span></td><td>${updateButton}</td></tr>`;
  }).join('');
  return `${pageHeading('PAYMENT STATUS REGISTER', 'Fee tracking', 'Review member fee status. This page does not process online payments.')}
    <section class="payment-summary">
      ${metricCard('Paid members', paid, `${db.members.length ? Math.round(paid / db.members.length * 100) : 0}% of records`, '✓', 'lime')}
      ${metricCard('Pending members', pending, 'Require fee follow-up', '◷', 'orange')}
      ${metricCard('Paid plan value', formatCurrency(paidValue), 'Monthly plan value, not gateway receipts', '₹', 'blue')}
    </section>
    <div class="section-toolbar"><div class="filter-group">${filters}</div><span class="settings-value">${filtered.length} record${filtered.length === 1 ? '' : 's'}</span></div>
    <section class="panel table-panel">${filtered.length ? `<div class="table-wrap"><table><thead><tr><th>Member</th><th>Plan</th><th>Plan amount</th><th>Fee status</th><th>${isAdmin() ? 'Update status' : 'Permission'}</th></tr></thead><tbody>${rows}</tbody></table></div><div class="table-footer"><span>Fee status is stored locally per member</span><span>${isAdmin() ? 'Admin can update statuses' : 'Front desk can review statuses'}</span></div>` : emptyState('No fee records found', 'Try another filter or add members to the directory.')}</section>
    <div class="page-note"><span>ⓘ</span> Fee status is a manual record only. No money is collected and no payment gateway is connected, as specified by the project scope.</div>`;
}

function renderSettingsPage() {
  const dataSize = new Blob([JSON.stringify(db)]).size;
  const kb = Math.max(1, Math.round(dataSize / 1024 * 10) / 10);
  return `${pageHeading('WORKSPACE CONFIGURATION', 'Settings & data', 'Understand where your records live and manage your local workspace.')}
    <div class="settings-grid">
      <section class="panel settings-section"><h2>Data & storage</h2><div class="panel-subtitle">Browser-based persistence</div>
        <div class="settings-row"><div><strong>Storage mode</strong><p>Records are saved in localStorage for this browser and website origin.</p></div><div class="settings-value">Local only</div></div>
        <div class="settings-row"><div><strong>Current records</strong><p>Members and membership plans saved in this workspace.</p></div><div class="settings-value">${db.members.length} members · ${db.plans.length} plans</div></div>
        <div class="settings-row"><div><strong>Estimated data size</strong><p>Approximate serialized size of the app's current records.</p></div><div class="settings-value">${kb} KB</div></div>
        <div class="storage-meter"><span style="width:${Math.min(100, Math.max(4, dataSize / (5 * 1024 * 1024) * 100))}%"></span></div><div class="storage-caption"><span>Estimated data footprint</span><span>${kb} KB</span></div>
      </section>
      <section class="panel settings-section"><h2>Workspace controls</h2><div class="panel-subtitle">Actions for the current browser</div>
        <div class="settings-row"><div><strong>Download a backup</strong><p>Save a JSON copy of your member and plan records.</p></div><button class="btn btn-secondary" data-action="backup">Download</button></div>
        <div class="settings-row"><div><strong>Restore sample workspace</strong><p>Replace current records with the original demo dataset.</p></div><button class="btn btn-ghost" data-action="restore-sample" ${isAdmin() ? '' : 'disabled'}>Restore</button></div>
        <div class="settings-row"><div><strong>Clear local database</strong><p>Remove all member and plan records from this browser.</p></div><button class="btn btn-danger" data-action="clear-database" ${isAdmin() ? '' : 'disabled'}>Clear data</button></div>
      </section>
    </div>
    <section class="panel settings-section" style="margin-top:15px"><h2>Project information</h2><div class="settings-row"><div><strong>GymFlow Management System</strong><p>Academic project implementation based on the supplied Gym Management System SRS.</p></div><div class="settings-value">Version 1.0</div></div><div class="settings-row"><div><strong>Architecture</strong><p>Presentation layer · business logic layer · local persistence layer.</p></div><div class="settings-value">Vanilla JavaScript</div></div><div class="settings-row"><div><strong>Demo role selector</strong><p>Switching roles changes visible UI permissions only. It is not a secure login or server-side authorization system.</p></div><div class="settings-value">${isAdmin() ? 'Admin view' : 'Front desk view'}</div></div></section>
    <div class="warning-box" style="margin-top:15px"><strong>Important:</strong> localStorage data is tied to this browser and origin. It is not automatically shared across devices, backed up to the cloud, or protected by user accounts. Clearing browser site data may remove this workspace.</div>`;
}

function openModal(title, subtitle, body, small = false) {
  $('#modalRoot').innerHTML = `<div class="modal-backdrop" data-action="backdrop-close"><section class="modal ${small ? 'modal-small' : ''}" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}"><div class="modal-header"><div><h2>${escapeHTML(title)}</h2><p>${escapeHTML(subtitle)}</p></div><button class="modal-close" data-action="close-modal" aria-label="Close dialog">×</button></div><div class="modal-body">${body}</div></section></div>`;
  const firstInput = $('input, select, button', $('#modalRoot'));
  if (firstInput) firstInput.focus();
}

function closeModal() {
  $('#modalRoot').innerHTML = '';
}

function openMemberForm(memberId = null) {
  if (!isAdmin()) return showToast('Only Admin can edit member records.', 'error');
  if (!db.plans.length) return showToast('Create a membership plan before adding a member.', 'error');
  const member = memberId ? db.members.find(item => item.id === memberId) : null;
  if (memberId && !member) return showToast('Member record not found.', 'error');
  const plans = db.plans.map(plan => `<option value="${escapeHTML(plan.id)}" ${member?.planId === plan.id ? 'selected' : ''}>${escapeHTML(plan.name)} — ${formatCurrency(plan.monthlyCost)}/mo</option>`).join('');
  const body = `<form id="memberForm" novalidate><input type="hidden" name="memberId" value="${escapeHTML(member?.id || '')}" />
    <div class="form-grid">
      <div class="form-field full"><label for="memberName">FULL NAME *</label><input id="memberName" name="name" type="text" maxlength="60" placeholder="Enter member's full name" value="${escapeHTML(member?.name || '')}" required /></div>
      <div class="form-field"><label for="memberAge">AGE *</label><input id="memberAge" name="age" type="number" min="14" max="100" placeholder="e.g. 24" value="${escapeHTML(member?.age ?? '')}" required /></div>
      <div class="form-field"><label for="joinDate">JOIN DATE *</label><input id="joinDate" name="joinDate" type="date" value="${escapeHTML(member?.joinDate || dateOffset(0))}" required /></div>
      <div class="form-field full"><label for="memberPlan">MEMBERSHIP PLAN *</label><select id="memberPlan" name="planId" required>${plans}</select></div>
      <div class="form-field full"><label for="feeStatus">FEE STATUS *</label><select id="feeStatus" name="feeStatus"><option value="Paid" ${member?.feeStatus === 'Paid' ? 'selected' : ''}>Paid</option><option value="Pending" ${member?.feeStatus === 'Pending' ? 'selected' : ''}>Pending</option></select><span class="form-hint">This is a manual status entry, not an online payment.</span></div>
      <div class="form-error" id="memberFormError" role="alert"></div>
    </div>
    <div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${member ? 'Save changes' : 'Add member'}</button></div>
  </form>`;
  openModal(member ? 'Edit member' : 'Add new member', member ? `Update details for ${member.name}.` : 'Enter the member details to create a new profile.', body);
}

function openPlanForm(planId = null) {
  if (!isAdmin()) return showToast('Only Admin can manage membership plans.', 'error');
  const plan = planId ? db.plans.find(item => item.id === planId) : null;
  if (planId && !plan) return showToast('Membership plan not found.', 'error');
  const body = `<form id="planForm" novalidate><input type="hidden" name="planId" value="${escapeHTML(plan?.id || '')}" /><div class="form-grid">
    <div class="form-field full"><label for="planName">PLAN NAME *</label><input id="planName" name="name" type="text" maxlength="35" placeholder="e.g. Student plan" value="${escapeHTML(plan?.name || '')}" required /></div>
    <div class="form-field full"><label for="planCost">MONTHLY COST (INR) *</label><input id="planCost" name="monthlyCost" type="number" min="1" max="1000000" step="1" placeholder="e.g. 999" value="${escapeHTML(plan?.monthlyCost ?? '')}" required /></div>
    <div class="form-field full"><label for="planDescription">DESCRIPTION</label><input id="planDescription" name="description" type="text" maxlength="90" placeholder="Short description for this plan" value="${escapeHTML(plan?.description || '')}" /></div>
    <div class="form-error" id="planFormError" role="alert"></div>
  </div><div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button><button type="submit" class="btn btn-primary">${plan ? 'Save plan' : 'Create plan'}</button></div></form>`;
  openModal(plan ? 'Edit membership plan' : 'Create membership plan', 'Define a monthly membership tier for your gym.', body);
}

function openMemberDetails(memberId) {
  const member = db.members.find(item => item.id === memberId);
  if (!member) return showToast('Member record not found.', 'error');
  const plan = getPlan(member.planId);
  const body = `<div class="detail-list">
    <div class="detail-item"><span>MEMBER ID</span><strong>${escapeHTML(member.id)}</strong></div>
    <div class="detail-item"><span>FULL NAME</span><strong>${escapeHTML(member.name)}</strong></div>
    <div class="detail-item"><span>AGE</span><strong>${escapeHTML(member.age)} years</strong></div>
    <div class="detail-item"><span>JOIN DATE</span><strong>${formatDate(member.joinDate)}</strong></div>
    <div class="detail-item"><span>MEMBERSHIP PLAN</span><strong>${escapeHTML(plan?.name || 'Plan removed')}</strong></div>
    <div class="detail-item"><span>MONTHLY COST</span><strong>${formatCurrency(plan?.monthlyCost || 0)}</strong></div>
    <div class="detail-item"><span>FEE STATUS</span><strong><span class="status-pill ${member.feeStatus === 'Paid' ? 'status-paid' : 'status-pending'}">${escapeHTML(member.feeStatus)}</span></strong></div>
  </div><div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="close-modal">Close</button>${isAdmin() ? `<button type="button" class="btn btn-primary" data-action="edit-member-from-detail" data-id="${escapeHTML(member.id)}">Edit member</button>` : ''}</div>`;
  openModal('Member profile', `Profile details for ${member.name}.`, body, true);
}

function saveMemberForm(form) {
  if (!isAdmin()) return;
  const formData = new FormData(form);
  const id = String(formData.get('memberId') || '');
  const name = String(formData.get('name') || '').trim().replace(/\s+/g, ' ');
  const age = Number(formData.get('age'));
  const joinDate = String(formData.get('joinDate') || '');
  const planId = String(formData.get('planId') || '');
  const feeStatus = String(formData.get('feeStatus') || '');
  const errorBox = $('#memberFormError');
  let error = '';
  if (name.length < 2 || name.length > 60) error = 'Enter a name between 2 and 60 characters.';
  else if (!Number.isInteger(age) || age < 14 || age > 100) error = 'Age must be a whole number between 14 and 100.';
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(joinDate) || Number.isNaN(new Date(`${joinDate}T00:00:00`).getTime())) error = 'Please select a valid join date.';
  else if (!getPlan(planId)) error = 'Please choose an available membership plan.';
  else if (!['Paid', 'Pending'].includes(feeStatus)) error = 'Please choose a valid fee status.';
  if (error) {
    errorBox.textContent = error;
    errorBox.classList.add('show');
    return;
  }
  if (id) {
    const existing = db.members.find(member => member.id === id);
    if (!existing) return showToast('Member record no longer exists.', 'error');
    Object.assign(existing, { name, age, joinDate, planId, feeStatus });
    saveDatabase();
    closeModal();
    renderPage();
    showToast('Member details updated successfully.');
  } else {
    const newMember = { id: `GYM-${db.nextMemberNumber++}`, name, age, joinDate, planId, feeStatus };
    db.members.push(newMember);
    saveDatabase();
    closeModal();
    renderPage();
    showToast('New member added successfully.');
  }
}

function savePlanForm(form) {
  if (!isAdmin()) return;
  const data = new FormData(form);
  const id = String(data.get('planId') || '');
  const name = String(data.get('name') || '').trim().replace(/\s+/g, ' ');
  const monthlyCost = Number(data.get('monthlyCost'));
  const description = String(data.get('description') || '').trim();
  const errorBox = $('#planFormError');
  let error = '';
  if (name.length < 2 || name.length > 35) error = 'Plan name must be between 2 and 35 characters.';
  else if (!Number.isFinite(monthlyCost) || monthlyCost <= 0 || monthlyCost > 1000000) error = 'Enter a monthly cost greater than ₹0 and no more than ₹10,00,000.';
  else if (db.plans.some(plan => plan.name.toLowerCase() === name.toLowerCase() && plan.id !== id)) error = 'A plan with this name already exists.';
  if (error) {
    errorBox.textContent = error;
    errorBox.classList.add('show');
    return;
  }
  if (id) {
    const existing = db.plans.find(plan => plan.id === id);
    if (!existing) return showToast('Membership plan no longer exists.', 'error');
    Object.assign(existing, { name, monthlyCost, description });
  } else {
    db.plans.push({ id: `PLAN-${String(db.nextPlanNumber++).padStart(2, '0')}`, name, monthlyCost, description, accent: 'blue' });
  }
  saveDatabase();
  closeModal();
  renderPage();
  showToast(id ? 'Membership plan updated.' : 'Membership plan created.');
}

function deleteMember(memberId) {
  if (!isAdmin()) return showToast('Only Admin can delete member records.', 'error');
  const member = db.members.find(item => item.id === memberId);
  if (!member) return showToast('Member record not found.', 'error');
  if (!window.confirm(`Delete ${member.name} (${member.id})? This action cannot be undone.`)) return;
  db.members = db.members.filter(item => item.id !== memberId);
  saveDatabase();
  renderPage();
  showToast('Member record deleted.');
}

function deletePlan(planId) {
  if (!isAdmin()) return showToast('Only Admin can delete membership plans.', 'error');
  const plan = getPlan(planId);
  if (!plan) return;
  const usedBy = db.members.filter(member => member.planId === planId).length;
  if (usedBy) return showToast('This plan has members assigned. Reassign them before deleting it.', 'error');
  if (!window.confirm(`Delete the ${plan.name} plan?`)) return;
  db.plans = db.plans.filter(item => item.id !== planId);
  saveDatabase();
  renderPage();
  showToast('Membership plan deleted.');
}

function setFeeStatus(memberId, status) {
  if (!isAdmin()) return showToast('Only Admin can update fee status.', 'error');
  if (!['Paid', 'Pending'].includes(status)) return;
  const member = db.members.find(item => item.id === memberId);
  if (!member) return;
  member.feeStatus = status;
  saveDatabase();
  renderPage();
  showToast(`${member.name}'s fee status changed to ${status}.`);
}

function downloadBackup() {
  const backup = { application: 'GymFlow', version: '1.0', exportedAt: new Date().toISOString(), ...db };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `gymflow-backup-${dateOffset(0)}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('Workspace backup downloaded.');
}

function clearDatabase() {
  if (!isAdmin()) return showToast('Only Admin can clear the local database.', 'error');
  const accepted = window.confirm('Permanently remove ALL member and membership plan records from this browser? Download a backup first if you need one.');
  if (!accepted) return;
  db.members = [];
  db.plans = [];
  db.nextMemberNumber = 1001;
  db.nextPlanNumber = 1;
  saveDatabase();
  renderPage();
  showToast('Local database cleared.');
}

function restoreSampleData() {
  if (!isAdmin()) return showToast('Only Admin can restore the sample workspace.', 'error');
  if (!window.confirm('Replace all current records with the original sample members and plans?')) return;
  const sample = createSeedData();
  db.members = sample.members;
  db.plans = sample.plans;
  db.nextMemberNumber = sample.nextMemberNumber;
  db.nextPlanNumber = sample.nextPlanNumber;
  state.query = '';
  $('#globalSearch').value = '';
  saveDatabase();
  renderPage();
  showToast('Sample workspace restored.');
}

// Navigation and all buttons use delegated events so page content can be re-rendered safely.
document.addEventListener('click', event => {
  const pageButton = event.target.closest('[data-page]');
  if (pageButton) {
    event.preventDefault();
    setPage(pageButton.dataset.page);
    return;
  }
  const filterButton = event.target.closest('[data-filter]');
  if (filterButton) {
    state.memberFilter = filterButton.dataset.filter;
    renderPage();
    return;
  }
  const paymentFilterButton = event.target.closest('[data-payment-filter]');
  if (paymentFilterButton) {
    state.paymentFilter = paymentFilterButton.dataset.paymentFilter;
    renderPage();
    return;
  }
  const actionButton = event.target.closest('[data-action]');
  if (!actionButton) return;
  const { action, id, status } = actionButton.dataset;
  switch (action) {
    case 'add-member': openMemberForm(); break;
    case 'edit-member': openMemberForm(id); break;
    case 'view-member': openMemberDetails(id); break;
    case 'edit-member-from-detail': closeModal(); openMemberForm(id); break;
    case 'delete-member': deleteMember(id); break;
    case 'add-plan': openPlanForm(); break;
    case 'edit-plan': openPlanForm(id); break;
    case 'delete-plan': deletePlan(id); break;
    case 'set-fee': setFeeStatus(id, status); break;
    case 'demo-payment': recordDemoPayment(); break;
    case 'close-modal': closeModal(); break;
    case 'clear-search': state.query = ''; $('#globalSearch').value = ''; renderPage(); break;
    case 'backup': downloadBackup(); break;
    case 'clear-database': clearDatabase(); break;
    case 'restore-sample': restoreSampleData(); break;
    case 'backdrop-close': if (event.target === actionButton) closeModal(); break;
    default: break;
  }
});

document.addEventListener('change', event => {
  if (event.target.id === 'memberPicker') { state.currentMemberId = event.target.value; state.page = 'member-dashboard'; renderPage(); return; }
  if (event.target.matches('[data-workout]')) saveWorkoutToggle(event.target.dataset.workout, event.target.checked);
});

document.addEventListener('submit', event => {
  if (event.target.id === 'weightForm') {
    event.preventDefault(); const member=getCurrentMember(); const value=Number(new FormData(event.target).get('weight'));
    if (!member || !Number.isFinite(value) || value<20 || value>350) return showToast('Enter a valid weight between 20 and 350 kg.', 'error');
    db.weightLogs[member.id]=db.weightLogs[member.id]||[]; db.weightLogs[member.id].push({value,date:dateOffset(0)}); saveDatabase(); renderPage(); showToast('Weight check-in saved.');
  }
  if (event.target.id === 'memberForm') {
    event.preventDefault();
    saveMemberForm(event.target);
  }
  if (event.target.id === 'planForm') {
    event.preventDefault();
    savePlanForm(event.target);
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('#modalRoot').innerHTML) closeModal();
});

$('#roleSelect').addEventListener('change', event => {
  state.role = ['frontdesk','member'].includes(event.target.value) ? event.target.value : 'admin';
  state.page = state.role === 'member' ? 'member-dashboard' : 'dashboard';
  renderPage();
  showToast(state.role === 'member' ? 'Member demo view enabled.' : state.role === 'admin' ? 'Admin demo view enabled.' : 'Front desk demo view enabled.');
});

$('#globalSearch').addEventListener('input', event => {
  state.query = event.target.value.slice(0, 100);
  if (state.query.trim()) state.page = 'members';
  renderPage();
});

$('#globalSearch').addEventListener('keydown', event => {
  if (event.key === 'Enter') {
    state.page = 'members';
    renderPage();
    $('#mainContent').focus({ preventScroll: true });
  }
});

// Initialize the workspace. The first visit receives editable sample data.
if (!localStorage.getItem(STORAGE_KEY)) saveDatabase();
renderPage();
