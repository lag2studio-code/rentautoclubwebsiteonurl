// ============================================
// AUTOCLUB - Car Rental App
// Mobile-first responsive JavaScript
// ============================================

let listings = [
  {
    id: 'listing-1',
    title: 'Audi A6 Prestige',
    category: 'Sedan',
    location: 'Berlin',
    price: 79,
    rating: 4.9,
    reviews: 182,
    host: 'Amelia',
    verified: true,
    badge: 'Verified owner',
    description: 'Premium executive sedan with leather interior, modern safety features, and seamless pickup close to the city center.',
    features: ['GPS navigation', 'Leather seats', 'Current mileage: 12,345 km', 'Bluetooth audio', 'Automatic transmission', 'Petrol'],
    gallery: [
      'https://images.unsplash.com/photo-1523986371872-9d3ba2e2f8f8?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1525609004556-c46c7d6cf023?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1503736334956-4c8f8e92946d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80'
    ],
    reviewsList: [
      { author: 'Lena K.', rating: 5, comment: 'Perfect car for a city business trip. Comfortable and clean.' },
      { author: 'Jonas T.', rating: 5, comment: 'Great value and easy pickup process.' }
    ],
    availableDates: ['2026-05-26', '2026-05-27', '2026-05-29']
  }
];

const ADMIN_EMAILS = ['privateuseonly1011@gmail.com'];
const LOCAL_USERS_KEY = 'autoclubLocalUsers';

let currentUser = null;
let selectedListing = null;
let currentBooking = null;
let currentRequest = null;
let currentPorterJob = null;
let searchFilters = {
  location: '',
  category: 'all',
  price: 'any',
  date: '',
  rating: 'any'
};
let calendarMonth = { month: new Date().getMonth(), year: new Date().getFullYear() };
let selectedCalendarDate = '';
let jobs = [];
let adminEditingId = null;
let bookings = [];
let documents = [];
let notifications = [];
let socket = null;

async function initApp() {
  await loadRemoteData();
  await loadSession();
  initializeSync();
  populateCategoryFilters();
  renderTrending();
  renderDashboard();
  setupEventListeners();
  updateMobileNav();
}

function setupEventListeners() {
  // Close modals on escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeCheckoutModal();
    }
  });

  // Handle page nav button clicks for mobile
  document.querySelectorAll('.mobile-nav-btn, .nav-link').forEach(btn => {
    btn.addEventListener('click', () => updateMobileNav());
  });
}

function initializeSync() {
  // Initialize Socket.IO for real-time updates
  socket = io();

  socket.on('listingsUpdated', () => {
    fetchListings();
    renderBrowse();
    renderTrending();
  });

  socket.on('jobsUpdated', () => {
    fetchJobs();
    renderPorter();
  });

  socket.on('bookingsUpdated', () => {
    fetchBookings();
    renderDashboard();
  });

  socket.on('notificationsUpdated', () => {
    fetchNotifications();
    updateNotificationBadge();
  });
  socket.on('documentsUpdated', () => {
    fetchDocuments();
    renderAdminRecordings();
  });
}

// ============================================
// SESSION MANAGEMENT
// ============================================

function loadSession() {
  const saved = localStorage.getItem('autoclubUser');
  if (saved) {
    currentUser = JSON.parse(saved);
    if (ADMIN_EMAILS.includes(currentUser.email)) {
      currentUser.role = 'admin';
    }
    updateUserState();
  }
}

function getLocalUsers() {
  const raw = localStorage.getItem(LOCAL_USERS_KEY);
  try {
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalUsers(users) {
  localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users));
}

function findLocalUser(email) {
  return getLocalUsers().find(u => u.email.toLowerCase() === (email || '').toLowerCase());
}

function createLocalUser({ id, name, email, password, role }) {
  const users = getLocalUsers();
  if (findLocalUser(email)) return null;
  const user = { id: id || 'user-' + Date.now(), name, email, password, role };
  users.push(user);
  saveLocalUsers(users);
  return user;
}

function saveSession() {
  if (currentUser) {
    localStorage.setItem('autoclubUser', JSON.stringify(currentUser));
  } else {
    localStorage.removeItem('autoclubUser');
  }
}

async function fetchListings() {
  try {
    const response = await fetch('/api/listings');
    if (response.ok) {
      listings = await response.json();
      populateCategoryFilters();
    }
  } catch (error) {
    console.error('Failed to fetch listings', error);
  }
}

async function fetchJobs() {
  try {
    const response = await fetch('/api/jobs');
    if (response.ok) {
      jobs = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch jobs', error);
  }
}

async function fetchBookings() {
  try {
    const response = await fetch('/api/bookings');
    if (response.ok) {
      bookings = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch bookings', error);
  }
}

async function fetchDocuments() {
  try {
    const response = await fetch('/api/documents');
    if (response.ok) {
      documents = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch documents', error);
  }
}

async function fetchNotifications() {
  try {
    const response = await fetch('/api/notifications');
    if (response.ok) {
      notifications = await response.json();
    }
  } catch (error) {
    console.error('Failed to fetch notifications', error);
  }
}

async function loadRemoteData() {
  await Promise.all([fetchListings(), fetchJobs(), fetchBookings(), fetchDocuments(), fetchNotifications()]);
}

function updateUserState() {
  const isLoggedIn = !!currentUser;
  const isAdmin = currentUser?.role === 'admin';
  const isPorter = currentUser?.role === 'porter';
  const isBroker = currentUser?.role === 'broker';

  // Update header buttons
  const headerActions = document.querySelector('.header-actions');
  if (isLoggedIn) {
    headerActions.innerHTML = `<button class="btn-secondary" onclick="openAccountMenu()">${currentUser.name}</button><button class="btn-secondary" onclick="logout()">Sign Out</button>`;
  } else {
    headerActions.innerHTML = `<button class="btn-secondary" onclick="openAuthModal('login')">Sign In</button><button class="btn-primary" onclick="openAuthModal('signup')">Get Started</button>`;
  }

  // Update nav visibility
  document.getElementById('porterNav').classList.toggle('hidden', !isPorter);
  document.getElementById('adminNav').classList.toggle('hidden', !isAdmin);
  document.getElementById('brokerNav').classList.toggle('hidden', !isBroker);
  document.getElementById('mobilePorterNav').classList.toggle('hidden', !isPorter);
  document.getElementById('mobileAdminNav').classList.toggle('hidden', !isAdmin);
  document.getElementById('mobileBrokerNav').classList.toggle('hidden', !isBroker);

  // Update dashboard buttons
  document.getElementById('brokerPostJobButton').classList.toggle('hidden', !isBroker);
  document.getElementById('adminListCarsButton').classList.toggle('hidden', !isAdmin);
  document.getElementById('brokerDashboardButton').classList.toggle('hidden', !isBroker);
  // Upload recording button visible to brokers, porters and admins
  const canUploadRecording = isBroker || isPorter || isAdmin;
  const uploadBtn = document.getElementById('uploadRecordingButton');
  if (uploadBtn) uploadBtn.classList.toggle('hidden', !canUploadRecording);

  // Update dashboard
  renderDashboard();
}

function logout() {
  currentUser = null;
  saveSession();
  updateUserState();
  showPage('home');
  showToast('Signed out successfully.');
}

// ============================================
// PAGE NAVIGATION
// ============================================

function showPage(pageId) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
  
  // Show selected page
  const page = document.getElementById(`page-${pageId}`);
  if (page) {
    page.classList.add('active');
  }

  // Update nav highlights
  document.querySelectorAll('.nav-link, .mobile-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === pageId);
  });

  // Homepage-only header actions
  const headerActions = document.querySelector('.header-actions');
  if (headerActions) {
    headerActions.style.display = pageId === 'home' ? 'flex' : 'none';
  }

  // Render page-specific content
  if (pageId === 'browse') {
    renderBrowse();
  } else if (pageId === 'calendar') {
    renderCalendar();
  } else if (pageId === 'home') {
    renderTrending();
  } else if (pageId === 'admin') {
    renderAdmin();
  } else if (pageId === 'porter') {
    renderPorter();
  } else if (pageId === 'broker') {
    renderBroker();
  } else if (pageId === 'account') {
    renderAccount();
  }

  // Scroll to top
  window.scrollTo(0, 0);
}

function updateMobileNav() {
  const activePages = document.querySelectorAll('.page.active');
  const activePage = activePages[0]?.id?.replace('page-', '') || 'home';
  
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.page === activePage);
  });
}

// ============================================
// HOME PAGE - TRENDING SECTION
// ============================================

function renderTrending() {
  const grid = document.getElementById('trendingGrid');
  if (!grid) return;

  const trendingListings = listings.slice(0, 4);
  grid.innerHTML = trendingListings.map(listing => createListingCard(listing, true)).join('');
}

function createListingCard(listing, isTrending = false) {
  const rating = `<span>${listing.rating} · ${listing.reviews} reviews</span>`;
  const priceLabel = isTrending ? 'From' : '';
  
  return `
    <div class="listing-card" onclick="openListing('${listing.id}')">
      <img src="${listing.gallery[0]}" alt="${listing.title}" class="listing-image" />
      <div class="listing-body">
        <div class="listing-title">${listing.title}</div>
        <div class="listing-meta">
          <span>${listing.location}</span>
          <span>${rating}</span>
        </div>
        <div class="listing-footer" style="margin-top: auto;">
          <span class="listing-price">$${listing.price}<span class="listing-price-label"> / day</span></span>
          <button class="btn-primary btn-sm" onclick="event.stopPropagation(); openListing('${listing.id}')">View</button>
        </div>
      </div>
    </div>
  `;
}

// ============================================
// BROWSE PAGE
// ============================================

function populateCategoryFilters() {
  const categories = ['all', ...new Set(listings.map(l => l.category))];
  const selects = [
    document.getElementById('filterCategory'),
    document.getElementById('searchCategory')
  ];
  
  selects.forEach(select => {
    if (select) {
      select.innerHTML = categories.map(cat => {
        const label = cat === 'all' ? (select.id === 'filterCategory' ? 'All categories' : 'All vehicles') : cat;
        return `<option value="${cat}">${label}</option>`;
      }).join('');
    }
  });
}

function renderBrowse() {
  const browseStats = document.getElementById('browseStats');
  const browseGrid = document.getElementById('browseGrid');
  const emptyState = document.getElementById('emptyResults');

  const filtered = filterListings();
  
  if (browseStats) {
    browseStats.textContent = `${filtered.length} ${filtered.length === 1 ? 'listing' : 'listings'} available`;
  }

  if (filtered.length === 0) {
    browseGrid.style.display = 'none';
    emptyState.style.display = 'block';
  } else {
    browseGrid.style.display = 'grid';
    emptyState.style.display = 'none';
    browseGrid.innerHTML = filtered.map(listing => createListingCard(listing)).join('');
  }
}

function filterListings() {
  return listings.filter(listing => {
    const searchTerm = searchFilters.location.toLowerCase().trim();
    const searchMatch = !searchTerm || [
      listing.title,
      listing.location,
      listing.category,
      listing.description
    ].some(field => field.toLowerCase().includes(searchTerm));

    const categoryMatch = searchFilters.category === 'all' || listing.category === searchFilters.category;
    
    let priceMatch = true;
    if (searchFilters.price === '0-100') priceMatch = listing.price < 100;
    else if (searchFilters.price === '100-200') priceMatch = listing.price >= 100 && listing.price <= 200;
    else if (searchFilters.price === '200+') priceMatch = listing.price > 200;

    let ratingMatch = true;
    if (searchFilters.rating === '4') ratingMatch = listing.rating >= 4;
    else if (searchFilters.rating === '4.5') ratingMatch = listing.rating >= 4.5;

    let dateMatch = true;
    if (searchFilters.date) {
      dateMatch = listing.availableDates?.includes(searchFilters.date);
    }

    return searchMatch && categoryMatch && priceMatch && ratingMatch && dateMatch;
  });
}

function applySearchFilters() {
  const searchLocationEl = document.getElementById('searchLocation');
  const filterLocationEl = document.getElementById('filterLocation');
  const searchDateEl = document.getElementById('searchDate');
  const filterDateEl = document.getElementById('filterDate');
  const searchCategoryEl = document.getElementById('searchCategory');
  const filterCategoryEl = document.getElementById('filterCategory');

  const locationValue = searchLocationEl ? searchLocationEl.value : filterLocationEl?.value || '';
  const dateValue = searchDateEl ? searchDateEl.value : filterDateEl?.value || '';
  const categoryValue = searchCategoryEl ? searchCategoryEl.value : filterCategoryEl?.value || 'all';
  
  if (filterLocationEl) filterLocationEl.value = locationValue;
  if (searchLocationEl) searchLocationEl.value = locationValue;
  if (filterDateEl) filterDateEl.value = dateValue;
  if (searchDateEl) searchDateEl.value = dateValue;
  if (filterCategoryEl) filterCategoryEl.value = categoryValue;
  if (searchCategoryEl) searchCategoryEl.value = categoryValue;

  searchFilters.location = locationValue;
  searchFilters.category = categoryValue;
  searchFilters.price = document.getElementById('filterPrice')?.value || 'any';
  searchFilters.rating = document.getElementById('filterRating')?.value || 'any';
  searchFilters.date = dateValue;
  
  renderBrowse();
}

function resetSearchFilters() {
  if (document.getElementById('searchLocation')) document.getElementById('searchLocation').value = '';
  if (document.getElementById('searchCategory')) document.getElementById('searchCategory').value = 'all';
  if (document.getElementById('searchDate')) document.getElementById('searchDate').value = '';
  if (document.getElementById('filterLocation')) document.getElementById('filterLocation').value = '';
  if (document.getElementById('filterCategory')) document.getElementById('filterCategory').value = 'all';
  if (document.getElementById('filterPrice')) document.getElementById('filterPrice').value = 'any';
  if (document.getElementById('filterRating')) document.getElementById('filterRating').value = 'any';
  if (document.getElementById('filterDate')) document.getElementById('filterDate').value = '';
  
  searchFilters = { location: '', category: 'all', price: 'any', date: '', rating: 'any' };
  renderBrowse();
}

function toggleBrowseDateSearch() {
  const dateField = document.getElementById('browseDateField');
  if (!dateField) return;

  dateField.classList.toggle('search-field-hidden');
  if (!dateField.classList.contains('search-field-hidden')) {
    const dateInput = document.getElementById('searchDate');
    if (dateInput) dateInput.focus();
  }
}

// ============================================
// ADMIN PAGE
// ============================================

function renderAdmin() {
  const adminForm = document.getElementById('adminListingForm');
  const approvalPanel = document.getElementById('adminApprovalPanel');
  if (!adminForm || !approvalPanel) return;

  if (!currentUser || currentUser.role !== 'admin') {
    adminForm.innerHTML = '<div class="admin-card"><h3>Access denied</h3><p>Only admins can manage the listing catalog.</p></div>';
    approvalPanel.innerHTML = '';
    return;
  }

  adminForm.innerHTML = `
    <div class="admin-card">
      <h3>Manage fleet listings</h3>
      <form id="adminListingFormFields" onsubmit="submitAdminListing(event)">
        <div class="form-group">
          <label>Vehicle title</label>
          <input type="text" id="adminListingTitle" required placeholder="e.g. Audi A6 Prestige" />
        </div>
        <div class="form-group">
          <label>Category</label>
          <input type="text" id="adminListingCategory" required placeholder="Sedan, SUV, Sport" />
        </div>
        <div class="form-group">
          <label>Location</label>
          <input type="text" id="adminListingLocation" required placeholder="City or region" />
        </div>
        <div class="form-group">
          <label>Price per day</label>
          <input type="number" id="adminListingPrice" required min="1" placeholder="e.g. 79" />
        </div>
        <div class="form-group">
          <label>Rating</label>
          <input type="number" id="adminListingRating" required min="1" max="5" step="0.1" placeholder="e.g. 4.9" />
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea id="adminListingDescription" required placeholder="Enter listing description"></textarea>
        </div>
        <div class="form-group">
          <label>Image URL</label>
          <input type="text" id="adminListingImage" required placeholder="https://..." />
        </div>
        <button type="submit" class="btn-primary btn-block">Save listing</button>
      </form>
    </div>
    <div class="admin-card" id="adminListingReviewList"></div>
  `;

  approvalPanel.innerHTML = '<div class="admin-card"><h3>Pending approvals</h3><div id="adminPendingBookings"></div></div>';

  renderAdminListingList();
  renderAdminApprovalList();
  // Render recordings panel
  renderAdminRecordings();
}

async function renderAdminRecordings() {
  const panel = document.getElementById('adminRecordingsPanel');
  if (!panel) return;

  // Ensure documents are fresh
  await fetchDocuments();

  const recordings = documents.filter(d => d.type === 'vehicle_recording' || d.type === 'inspection_video');

  if (recordings.length === 0) {
    panel.innerHTML = '<h3>Submitted recordings</h3><div class="empty-state">No recordings submitted yet.</div>';
    return;
  }

  panel.innerHTML = `<h3>Submitted recordings</h3>` + recordings.map(rec => `
    <div class="job-item">
      <h4>${rec.filename}</h4>
      <p style="color:var(--muted);font-size:0.95rem;">Uploaded by: ${rec.uploadedBy || 'Unknown'} · ${new Date(rec.uploadedAt).toLocaleString()}</p>
      <div style="margin-top:8px;">
        <video controls style="width:100%;max-height:240px;border-radius:12px;background:#000;" src="${rec.url}"></video>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <a class="btn-secondary" href="${rec.url}" target="_blank">Open file</a>
          ${rec.status !== 'approved' ? `<button class="btn-primary" onclick="approveRecording('${rec.id}')">Approve</button><button class="btn-secondary" onclick="denyRecording('${rec.id}')">Deny</button>` : `<span class="status-badge status-approved">Approved</span>`}
        </div>
      </div>
    </div>
  `).join('');
}

function openRecordingUploadModal() {
  const modal = document.getElementById('recordingModal');
  if (!modal) return;

  // Populate booking select
  const select = document.getElementById('recordingBookingId');
  select.innerHTML = '<option value="">None</option>' + bookings.map(b => `<option value="${b.id}">${b.listingTitle || b.id} — ${b.clientName || ''}</option>`).join('');

  modal.style.display = 'flex';
}

function closeRecordingUploadModal() {
  const modal = document.getElementById('recordingModal');
  if (!modal) return;
  modal.style.display = 'none';
  const form = document.getElementById('recordingUploadForm');
  if (form) form.reset();
}

async function submitRecordingUpload(event) {
  event.preventDefault();
  const fileInput = document.getElementById('recordingFile');
  if (!fileInput || !fileInput.files || fileInput.files.length === 0) {
    showToast('Please select a video file to upload.');
    return;
  }

  if (!currentUser) {
    showToast('Please sign in to upload recordings.');
    return;
  }

  const file = fileInput.files[0];
  const bookingId = document.getElementById('recordingBookingId')?.value || '';

  const form = new FormData();
  form.append('file', file);
  form.append('uploadedBy', currentUser.id || currentUser.email || currentUser.name || 'unknown');
  form.append('type', 'vehicle_recording');
  if (bookingId) form.append('bookingId', bookingId);

  try {
    // Use XMLHttpRequest for upload progress
    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const progressBar = document.getElementById('recordingUploadProgress');
      xhr.open('POST', '/api/upload');
      xhr.onload = async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(xhr.responseText);
        } else {
          reject(new Error('Upload failed'));
        }
      };
      xhr.onerror = () => reject(new Error('Upload failed'));
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable && progressBar) {
          const pct = Math.round((e.loaded / e.total) * 100);
          progressBar.style.width = pct + '%';
          progressBar.textContent = pct + '%';
        }
      };
      xhr.onloadend = () => {
        if (progressBar) setTimeout(() => { progressBar.style.width = '0%'; progressBar.textContent = ''; }, 800);
      };
      xhr.send(form);
    });

    showToast('Recording uploaded successfully.');
    closeRecordingUploadModal();
    await fetchDocuments();
    renderAdminRecordings();
  } catch (err) {
    console.error(err);
    showToast('Unable to upload recording.');
  }
}

async function approveRecording(docId) {
  try {
    const res = await fetch(`/api/documents/${docId}/approve`, { method: 'PUT' });
    if (!res.ok) throw new Error('Approve failed');
    await fetchDocuments();
    renderAdminRecordings();
    showToast('Recording approved.');
  } catch (err) {
    console.error(err);
    showToast('Unable to approve recording.');
  }
}

async function denyRecording(docId) {
  try {
    const res = await fetch(`/api/documents/${docId}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error('Delete failed');
    await fetchDocuments();
    renderAdminRecordings();
    showToast('Recording denied and removed.');
  } catch (err) {
    console.error(err);
    showToast('Unable to remove recording.');
  }
}

function renderAdminListingList() {
  const reviewList = document.getElementById('adminListingReviewList');
  if (!reviewList) return;
  reviewList.innerHTML = `<h3>Current listings</h3>${listings.map(listing => `
      <div class="job-item">
        <h4>${listing.title} — $${listing.price}/day</h4>
        <p><strong>Category:</strong> ${listing.category} · <strong>Location:</strong> ${listing.location}</p>
        <div class="job-actions">
          <button class="btn-secondary" onclick="editAdminListing('${listing.id}')">Edit</button>
          <button class="btn-secondary" onclick="deleteAdminListing('${listing.id}')">Delete</button>
        </div>
      </div>
    `).join('')}`;
}

function renderAdminApprovalList() {
  const pendingContainer = document.getElementById('adminPendingBookings');
  if (!pendingContainer) return;

  const pendingBookings = bookings.filter(booking => ['documents_submitted', 'pending_documents', 'approved', 'license_review'].includes(booking.status));

  if (pendingBookings.length === 0) {
    pendingContainer.innerHTML = '<div class="empty-state">No pending approval requests at this time.</div>';
    return;
  }

  pendingContainer.innerHTML = pendingBookings.map(booking => {
    const documentLinks = booking.documents.map(id => {
      const doc = documents.find(item => item.id === id);
      return doc ? `<a href="${doc.url}" target="_blank">${doc.type}</a>` : '';
    }).join(' · ');

    return `
      <div class="approval-card">
        <div class="request-header">
          <div>
            <h4>${booking.clientName} • ${booking.listingTitle}</h4>
            <p>${booking.rentalDate} · ${booking.duration} days · $${booking.totalPrice}</p>
          </div>
          <span class="status-badge status-${booking.status}">${booking.status.replace('_', ' ')}</span>
        </div>
        <div class="booking-details">
          <p><strong>Broker:</strong> ${booking.brokerName}</p>
          <p><strong>Client:</strong> ${booking.clientEmail} · ${booking.clientPhone}</p>
          <p><strong>Documents:</strong> ${documentLinks || 'No files uploaded yet'}</p>
          <p><strong>Reservation deposit:</strong> $${booking.reservationDeposit}</p>
        </div>
        <div class="request-actions">
          ${booking.status === 'license_review' ?
            `<button class="btn-primary" onclick="viewLicense('${booking.id}')">Review License</button>` :
            booking.status !== 'declined' ? `<button class="btn-primary" onclick="approveBooking('${booking.id}')">Approve</button>` : ''}
          ${booking.status !== 'declined' && booking.status !== 'license_review' ? `<button class="btn-secondary" onclick="declineBooking('${booking.id}')">Decline</button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function submitAdminListing(event) {
  event.preventDefault();
  const title = document.getElementById('adminListingTitle').value;
  const category = document.getElementById('adminListingCategory').value;
  const location = document.getElementById('adminListingLocation').value;
  const price = Number(document.getElementById('adminListingPrice').value);
  const rating = Number(document.getElementById('adminListingRating').value);
  const description = document.getElementById('adminListingDescription').value;
  const image = document.getElementById('adminListingImage').value;

  if (!title || !category || !location || !price || !rating || !description || !image) {
    showToast('Please complete all listing fields.');
    return;
  }

  const payload = {
    title,
    category,
    location,
    price,
    rating,
    description,
    host: currentUser.name,
    verified: true,
    badge: 'Admin listing',
    features: ['Admin curated listing', 'Flexible pickup', 'Updated availability'],
    gallery: [image],
    reviewsList: [],
    availableDates: []
  };

  try {
    const method = adminEditingId ? 'PUT' : 'POST';
    const url = adminEditingId ? `/api/listings/${adminEditingId}` : '/api/listings';
    const response = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error('Failed to save listing');

    await fetchListings();
    populateCategoryFilters();
    renderAdminListingList();
    renderBrowse();
    renderTrending();
    showToast(adminEditingId ? 'Listing updated and synced.' : 'Listing saved and synced.');
    event.target.reset();
    adminEditingId = null;
  } catch (error) {
    console.error(error);
    showToast('Unable to save listing.');
  }
}

function editAdminListing(listingId) {
  const listing = listings.find(item => item.id === listingId);
  if (!listing) return;

  adminEditingId = listingId;
  document.getElementById('adminListingTitle').value = listing.title;
  document.getElementById('adminListingCategory').value = listing.category;
  document.getElementById('adminListingLocation').value = listing.location;
  document.getElementById('adminListingPrice').value = listing.price;
  document.getElementById('adminListingRating').value = listing.rating;
  document.getElementById('adminListingDescription').value = listing.description;
  document.getElementById('adminListingImage').value = listing.gallery[0] || '';
}

async function deleteAdminListing(listingId) {
  try {
    const response = await fetch(`/api/listings/${listingId}`, { method: 'DELETE' });
    if (!response.ok) throw new Error('Delete failed');

    await fetchListings();
    populateCategoryFilters();
    renderAdminListingList();
    renderBrowse();
    renderTrending();
    showToast('Listing deleted and synced.');
  } catch (error) {
    console.error(error);
    showToast('Unable to delete listing.');
  }
}

// ============================================
// LISTING DETAIL PAGE
// ============================================

function openListing(listingId) {
  selectedListing = listings.find(l => l.id === listingId);
  
  if (!selectedListing) return;
  
  const page = document.getElementById('page-listing');
  if (!page) return;

  // Render listing details
  document.getElementById('listingCategory').textContent = selectedListing.category;
  document.getElementById('listingTitle').textContent = selectedListing.title;
  document.getElementById('listingPrice').textContent = `$${selectedListing.price} / day`;
  document.getElementById('listingRating').textContent = `${selectedListing.rating} stars (${selectedListing.reviews} reviews)`;
  document.getElementById('listingLocation').textContent = selectedListing.location;
  document.getElementById('listingHost').textContent = `${selectedListing.badge} · Hosted by ${selectedListing.host}`;
  document.getElementById('listingDescription').textContent = selectedListing.description;

  // Gallery
  const mainImage = document.getElementById('listingMainImage');
  const thumbs = document.getElementById('listingThumbs');
  
  mainImage.innerHTML = `<img src="${selectedListing.gallery[0]}" alt="${selectedListing.title}" style="width: 100%; height: 100%; object-fit: cover;" />`;
  
  thumbs.innerHTML = selectedListing.gallery.map((img, idx) => `
    <img src="${img}" alt="View ${idx + 1}" 
         onclick="updateGalleryImage(this.src)" 
         class="${idx === 0 ? 'active' : ''}"
         style="cursor: pointer; border-radius: 8px; width: 60px; height: 60px; object-fit: cover; border: 2px solid transparent; transition: border-color 0.2s;"
    />
  `).join('');

  // Features
  const featureGrid = document.getElementById('listingFeatures');
  featureGrid.innerHTML = selectedListing.features.map(feature => `
    <div style="padding: 12px; background: var(--surface-soft); border-radius: 12px; font-size: 14px;">
      ✓ ${feature}
    </div>
  `).join('');

  // Reviews
  const reviewList = document.getElementById('reviewList');
  reviewList.innerHTML = selectedListing.reviewsList.map(review => `
    <div style="background: var(--surface); padding: 16px; border-radius: 12px; margin-bottom: 12px; border: 1px solid var(--border);">
      <div style="font-weight: 700; margin-bottom: 4px;">${review.author}</div>
      <div style="color: #ea580c; font-size: 13px; margin-bottom: 8px;">★★★★★ ${review.rating}</div>
      <div style="font-size: 14px; color: var(--text-secondary);">"${review.comment}"</div>
    </div>
  `).join('');

  // Pricing
  updatePricingBreakdown();

  // Host profile
  document.getElementById('hostAvatar').textContent = selectedListing.host[0];
  document.getElementById('hostName').textContent = selectedListing.host;
  document.getElementById('hostStatus').textContent = selectedListing.verified ? '✓ Verified host · ' + selectedListing.reviews + ' reviews' : selectedListing.reviews + ' reviews';
  document.getElementById('listingReviewCount').textContent = selectedListing.reviews + ' reviews';

  showPage('listing');
}

function updateGalleryImage(src) {
  document.getElementById('listingMainImage').innerHTML = `<img src="${src}" alt="Gallery" style="width: 100%; height: 100%; object-fit: cover;" />`;
  
  // Update thumb border
  document.querySelectorAll('#listingThumbs img').forEach(thumb => {
    thumb.classList.toggle('active', thumb.src === src);
    thumb.style.borderColor = thumb.src === src ? 'var(--accent)' : 'transparent';
  });
}

function updatePricingBreakdown() {
  const checkoutDate = document.getElementById('checkoutDate')?.value;
  const basePrice = selectedListing.price;
  const serviceFee = Math.round(basePrice * 0.1);
  const total = basePrice + serviceFee;

  document.getElementById('checkoutBase').textContent = `$${basePrice}`;
  document.getElementById('checkoutFee').textContent = `$${serviceFee}`;
  document.getElementById('checkoutTotal').textContent = `$${total}`;
}

// ============================================
// CALENDAR
// ============================================

function renderCalendar() {
  const container = document.getElementById('calendarContainer');
  if (!container) return;

  const today = new Date();
  const month = calendarMonth.month;
  const year = calendarMonth.year;

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();
  const startingDayOfWeek = firstDay.getDay();

  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  let html = `<div class="calendar-month-header">
      <div>
        <span class="eyebrow">Rental calendar</span>
        <h3>${monthNames[month]} ${year}</h3>
      </div>
      <div class="calendar-actions">
        <button class="btn-secondary" onclick="previousMonth()">← Previous</button>
        <button class="btn-secondary" onclick="nextMonth()">Next →</button>
      </div>
    </div>`;

  html += '<div class="calendar-grid">';
  dayNames.forEach(day => {
    html += `<div class="calendar-day-header">${day}</div>`;
  });
  html += '</div>';

  html += '<div class="calendar-grid">';

  for (let i = 0; i < startingDayOfWeek; i++) {
    html += '<div class="calendar-day empty"></div>';
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isToday = dateStr === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const isSelected = selectedCalendarDate === dateStr;
    const additionalClasses = `${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}`;

    html += `<div class="calendar-day${additionalClasses}" onclick="selectDate('${dateStr}')">${day}</div>`;
  }

  html += '</div>';
  html += `<div class="calendar-legend">
      <div class="calendar-legend-pill">
        <span class="legend-dot today"></span>
        Today
      </div>
      <div class="calendar-legend-pill">
        <span class="legend-dot selected"></span>
        Selected date
      </div>
    </div>`;

  container.innerHTML = html;
}

function selectDate(dateStr) {
  selectedCalendarDate = dateStr;
  if (document.getElementById('checkoutDate')) {
    document.getElementById('checkoutDate').value = dateStr;
    updatePricingBreakdown();
  }
  renderCalendar();
  showToast('Date selected: ' + dateStr);
}

function previousMonth() {
  calendarMonth.month -= 1;
  if (calendarMonth.month < 0) {
    calendarMonth.month = 11;
    calendarMonth.year -= 1;
  }
  renderCalendar();
}

function nextMonth() {
  calendarMonth.month += 1;
  if (calendarMonth.month > 11) {
    calendarMonth.month = 0;
    calendarMonth.year += 1;
  }
  renderCalendar();
}

// ============================================
// PORTER PAGE
// ============================================

function renderPorter() {
  const porterForm = document.getElementById('porterBrokerForm');
  const jobList = document.getElementById('porterJobList');

  if (!porterForm || !jobList) return;

  if (!currentUser) {
    porterForm.innerHTML = '<h3>Access denied</h3><p>Please sign in to view porter operations.</p>';
    jobList.innerHTML = '';
    return;
  }

  const isBroker = currentUser.role === 'broker';
  const isPorter = currentUser.role === 'porter';

  if (isBroker) {
    porterForm.innerHTML = `
      <h3>Post a porter job</h3>
      <p>Assign pickup and dropoff work for your clients with clear details and fast routing.</p>
      <form onsubmit="submitPorterJob(event)">
        <div class="form-group">
          <label>Pickup address</label>
          <input type="text" id="jobPickup" required placeholder="Enter pickup address" />
        </div>
        <div class="form-group">
          <label>Dropoff address</label>
          <input type="text" id="jobDropoff" required placeholder="Enter dropoff address" />
        </div>
        <div class="form-group">
          <label>Vehicle details</label>
          <input type="text" id="jobVehicle" required placeholder="e.g. Audi A6, license plate" />
        </div>
        <div class="form-group">
          <label>Porter payout ($)</label>
          <input type="number" id="jobPayment" required min="10" placeholder="e.g. 35" />
        </div>
        <div class="form-group">
          <label>Special instructions</label>
          <textarea id="jobDescription" required placeholder="Notes for the porter..."></textarea>
        </div>
        <button type="submit" class="btn-primary btn-block">Post job</button>
      </form>
    `;

    const postedJobs = jobs.filter(job => job.brokerId === currentUser.id);
    jobList.innerHTML = `<h3>Your posted porter jobs</h3>${renderPorterJobCards(postedJobs, isBroker)}`;
  } else if (isPorter) {
    const liveAssignments = jobs.filter(job => job.acceptedBy === currentUser.id);
    const pendingBookings = bookings.filter(booking => booking.porterId === currentUser.id || ['vehicle_reserved', 'inspection_complete', 'signature_complete', 'payment_collected', 'approved'].includes(booking.status));

    porterForm.innerHTML = `
      <div class="porter-card">
        <h3>Returning vehicles</h3>
        <p>Sorted by urgency so you can prioritize pickups and drop-offs seamlessly.</p>
        ${renderPorterBookingSummary(pendingBookings)}
      </div>
    `;

    jobList.innerHTML = `<h3>Your assigned jobs</h3>${renderPorterJobCards(liveAssignments, isPorter)}`;
  } else {
    porterForm.innerHTML = '<h3>Access denied</h3><p>This page is reserved for porters and brokers.</p>';
    jobList.innerHTML = '';
  }
}

function renderPorterBookingSummary(bookingsList) {
  if (bookingsList.length === 0) {
    return '<div class="empty-state">No active porter bookings yet.</div>';
  }

  const sorted = bookingsList.slice().sort((a, b) => {
    const palette = { vehicle_reserved: 1, inspection_complete: 2, signature_complete: 3, payment_collected: 4, approved: 5 };
    return (palette[a.status] || 99) - (palette[b.status] || 99);
  });

  return sorted.map(booking => `
    <div class="porter-card">
      <div class="request-header">
        <div>
          <h4>${booking.listingTitle}</h4>
          <p>${booking.rentalDate} · ${booking.duration} day${booking.duration === 1 ? '' : 's'}</p>
        </div>
        <span class="status-badge status-${booking.status}">${booking.status.replace('_', ' ')}</span>
      </div>
      <div class="booking-details">
        <p><strong>Client:</strong> ${booking.clientName}</p>
        <p><strong>Pickup:</strong> ${booking.pickupLocation || 'TBD'}</p>
        <p><strong>Dropoff:</strong> ${booking.dropoffLocation || 'TBD'}</p>
      </div>
      <div class="request-actions">
        ${booking.status === 'vehicle_reserved' ? `<button class="btn-primary" onclick="startPorterJob('${booking.id}')">Start pickup</button>` : ''}
      </div>
    </div>
  `).join('');
}

function renderPorterJobCards(jobArray, isPorter) {
  if (!jobArray.length) {
    return '<div class="empty-state">No jobs available.</div>';
  }

  return jobArray.map(job => `
    <div class="porter-card">
      <div class="request-header">
        <div>
          <h4>${job.vehicle}</h4>
          <p>${job.pickup} → ${job.dropoff}</p>
        </div>
        <span class="status-badge status-${job.acceptedBy ? 'approved' : 'pending'}">${job.acceptedBy ? 'Assigned' : 'Open'}</span>
      </div>
      <div class="booking-details">
        <p><strong>Broker:</strong> ${job.brokerName}</p>
        <p>${job.description}</p>
      </div>
      <div class="request-actions">
        ${isPorter && !job.acceptedBy ? `<button class="btn-primary" onclick="acceptJob('${job.id}')">Accept Job</button>` : ''}
        ${job.acceptedBy ? `<button class="btn-secondary" onclick="openPorterJob('${job.id}')">Open job</button>` : ''}
        ${isPorter ? `<button class="btn-secondary" onclick="openPorterJob('${job.id}')">Details</button>` : ''}
        ${!isPorter ? `<button class="btn-secondary" onclick="deleteJob('${job.id}')">Delete</button>` : ''}
      </div>
    </div>
  `).join('');
}

async function submitPorterJob(event) {
  event.preventDefault();
  const pickup = document.getElementById('jobPickup').value;
  const dropoff = document.getElementById('jobDropoff').value;
  const vehicle = document.getElementById('jobVehicle').value;
  const payment = parseFloat(document.getElementById('jobPayment').value);
  const description = document.getElementById('jobDescription').value;

  if (!pickup || !dropoff || !vehicle || !payment || !description) {
    showToast('Please complete all job fields.');
    return;
  }

  const jobData = {
    brokerId: currentUser.id,
    brokerName: currentUser.name,
    pickup,
    dropoff,
    vehicle,
    payment,
    description,
    postedAt: new Date().toISOString()
  };

  try {
    const response = await fetch('/api/jobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData?.error || 'Unable to post job.');
    }

    await fetchJobs();
    renderPorter();
    showToast('Porter job posted successfully.');
    event.target.reset();
  } catch (error) {
    console.error('submitPorterJob error:', error);
    showToast('Unable to post porter job.');
  }
}

async function acceptJob(jobId) {
  try {
    const response = await fetch(`/api/jobs/${jobId}/accept`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ acceptedBy: currentUser.id })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData?.error || 'Unable to accept job.');
    }

    await fetchJobs();
    renderPorter();
    showToast('Job accepted. Head to the pickup location to begin.');
  } catch (error) {
    console.error('acceptJob error:', error);
    showToast('Unable to accept job.');
  }
}

function openPorterJob(jobId) {
  const job = jobs.find(item => item.id === jobId);
  if (!job) return;

  currentPorterJob = job;
  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>${job.vehicle}</h2>
      <p><strong>Pickup:</strong> ${job.pickup}</p>
      <p><strong>Dropoff:</strong> ${job.dropoff}</p>
      <p>${job.description}</p>
      <p><strong>Broker:</strong> ${job.brokerName}</p>
      <div class="request-actions">
        ${currentUser.role === 'porter' ? `<button class="btn-primary" onclick="startPorterPickup('${job.id}')">Start Pickup</button>` : ''}
      </div>
    </div>
  `);
}

async function startPorterPickup(jobId) {
  const job = jobs.find(item => item.id === jobId);
  if (!job) return;

  window.open(`https://www.google.com/maps/search/${encodeURIComponent(job.pickup)}`, '_blank');
  showToast('Pickup started. Google Maps opened.');
}

async function deleteJob(jobId) {
  try {
    const response = await fetch(`/api/jobs/${jobId}`, { method: 'DELETE' });
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData?.error || 'Unable to delete job.');
    }
    await fetchJobs();
    renderPorter();
    showToast('Job removed.');
  } catch (error) {
    console.error('deleteJob error:', error);
    showToast('Unable to remove job.');
  }
}

// ============================================
// CHECKOUT & BOOKING
// ============================================

function openCheckoutModal() {
  if (!currentUser) {
    openAuthModal('login');
    showToast('Please sign in to complete your booking.');
    return;
  }

  const modal = document.getElementById('checkoutModal');
  modal.classList.add('active');
  
  // Pre-fill values
  document.getElementById('checkoutGuestName').value = currentUser.name;
  document.getElementById('checkoutGuestEmail').value = currentUser.email;

  const basePrice = selectedListing.price;
  const serviceFee = Math.round(basePrice * 0.1);
  const total = basePrice + serviceFee;

  document.getElementById('checkoutConfirmTotal').textContent = `$${basePrice}`;
  document.getElementById('checkoutConfirmFee').textContent = `$${serviceFee}`;
  document.getElementById('checkoutConfirmAmount').textContent = `$${total}`;
}

function closeCheckoutModal() {
  document.getElementById('checkoutModal').classList.remove('active');
}

function submitCheckout() {
  const name = document.getElementById('checkoutGuestName').value;
  const email = document.getElementById('checkoutGuestEmail').value;
  const method = document.getElementById('checkoutMethod').value;

  if (!name || !email) {
    showToast('Please fill in all fields.');
    return;
  }

  closeCheckoutModal();
  showToast(`✓ Booking confirmed for ${selectedListing.title}! Confirmation sent to ${email}.`);
  
  setTimeout(() => {
    showPage('dashboard');
  }, 1000);
}

// ============================================
// DASHBOARD
// ============================================

function renderDashboard() {
  if (!currentUser) return;

  document.getElementById('dashboardHeadline').textContent = `Welcome, ${currentUser.name}!`;
  document.getElementById('dashboardSubtitle').textContent = 'Manage bookings, approvals, and fleet operations in one place.';

  const bookingsDiv = document.getElementById('dashboardBookings');
  const listingsDiv = document.getElementById('dashboardListings');

  const userBookings = bookings.filter(b => {
    if (currentUser.role === 'broker') return b.brokerId === currentUser.id;
    if (currentUser.role === 'porter') return b.porterId === currentUser.id;
    return b.clientEmail === currentUser.email;
  });

  if (userBookings.length === 0) {
    bookingsDiv.innerHTML = '<div class="empty-state">No bookings are active for your account yet.</div>';
  } else {
    bookingsDiv.innerHTML = userBookings.map(booking => `
      <div class="booking-card">
        <div class="booking-header">
          <h4>${booking.listingTitle}</h4>
          <span class="status-badge status-${booking.status}">${booking.status.replace('_', ' ')}</span>
        </div>
        <div class="booking-details">
          <p>${booking.clientName} • ${booking.rentalDate}</p>
          <p><strong>Total:</strong> $${booking.totalPrice}</p>
        </div>
        <div class="booking-actions">
          ${currentUser.role === 'broker' ? `<button class="btn-secondary" onclick="viewDocuments('${booking.id}')">Documents</button>` : ''}
          ${currentUser.role === 'porter' ? `<button class="btn-secondary" onclick="openPorterJob('${booking.id}')">Open</button>` : ''}
        </div>
      </div>
    `).join('');
  }

  if (currentUser.role === 'admin') {
    const pendingApprovals = bookings.filter(b => b.status === 'documents_submitted' || b.status === 'pending_documents');
    listingsDiv.innerHTML = `<div style="padding: 12px; font-size: 14px; color: var(--muted);">Pending approvals: ${pendingApprovals.length}</div>`;
  } else if (currentUser.role === 'broker') {
    listingsDiv.innerHTML = `<div style="padding: 12px; font-size: 14px; color: var(--muted);">Active broker requests: ${userBookings.length}</div>`;
  } else if (currentUser.role === 'porter') {
    listingsDiv.innerHTML = `<div style="padding: 12px; font-size: 14px; color: var(--muted);">Assigned porter jobs: ${userBookings.length}</div>`;
  } else {
    listingsDiv.innerHTML = `<div style="padding: 12px; font-size: 14px; color: var(--muted);">Use your dashboard to follow booking status and upcoming rentals.</div>`;
  }
}

// ============================================
// AUTHENTICATION
// ============================================

function openAuthModal(view) {
  const modal = document.getElementById('authModal');
  modal.classList.add('active');
  setAuthView(view);
}

function closeAuthModal() {
  document.getElementById('authModal').classList.remove('active');
}

function setAuthView(view) {
  const loginTab = document.getElementById('authTabLogin');
  const signupTab = document.getElementById('authTabSignup');
  const loginView = document.getElementById('authLoginView');
  const signupView = document.getElementById('authSignupView');

  if (view === 'login') {
    loginTab.classList.add('active');
    signupTab.classList.remove('active');
    loginView.classList.remove('hidden');
    signupView.classList.add('hidden');
  } else {
    loginTab.classList.remove('active');
    signupTab.classList.add('active');
    loginView.classList.add('hidden');
    signupView.classList.remove('hidden');
  }
}

async function submitLogin() {
  const email = document.getElementById('loginEmail').value;
  const password = document.getElementById('loginPassword').value;

  if (!email || !password) {
    showToast('Please fill in all fields.');
    return;
  }

  try {
    const response = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      if (response.status === 404) {
        const localUser = findLocalUser(email);
        if (localUser && localUser.password === password) {
          currentUser = { ...localUser, role: ADMIN_EMAILS.includes(email) ? 'admin' : localUser.role || 'user' };
          saveSession();
          updateUserState();
          closeAuthModal();
          showToast(`Welcome back, ${currentUser.name}!`);
          return;
        }
      }
      showToast(errorData?.error || 'Sign in failed.');
      return;
    }

    const user = await response.json();
    currentUser = { ...user, role: ADMIN_EMAILS.includes(email) ? 'admin' : user.role || 'user' };
    saveSession();
    updateUserState();
    closeAuthModal();
    showToast(`Welcome back, ${currentUser.name}!`);
  } catch (error) {
    console.error('submitLogin error:', error);
    const localUser = findLocalUser(email);
    if (localUser && localUser.password === password) {
      currentUser = { ...localUser, role: ADMIN_EMAILS.includes(email) ? 'admin' : localUser.role || 'user' };
      saveSession();
      updateUserState();
      closeAuthModal();
      showToast(`Welcome back, ${currentUser.name}!`);
      return;
    }
    showToast('Unable to sign in.');
  }
}

async function submitSignup() {
  const name = document.getElementById('signupName').value;
  const email = document.getElementById('signupEmail').value;
  const password = document.getElementById('signupPassword').value;
  const role = document.getElementById('signupRole').value;

  if (!name || !email || !password || !role) {
    showToast('Please fill in all fields.');
    return;
  }

  const effectiveRole = ADMIN_EMAILS.includes(email) ? 'admin' : role;

  try {
    const response = await fetch('/api/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role: effectiveRole })
    });

    let user;
    if (!response.ok) {
      const errorData = await response.json().catch(() => null);
      if (response.status === 404 || !response.status) {
        const localUser = createLocalUser({ name, email, password, role: effectiveRole });
        if (!localUser) {
          showToast('Email already in use.');
          return;
        }
        user = localUser;
      } else {
        if (errorData?.error === 'Email already in use') {
          showToast(errorData.error);
          return;
        }
        showToast(errorData?.error || 'Unable to create account.');
        return;
      }
    } else {
      user = await response.json();
      createLocalUser({ id: user.id, name, email, password, role: effectiveRole });
    }

    currentUser = { ...user, role: effectiveRole };
    saveSession();
    updateUserState();
    closeAuthModal();
    showToast(`Welcome, ${name}! Account created successfully.`);
  } catch (error) {
    console.error('submitSignup error:', error);
    const localUser = createLocalUser({ name, email, password, role: effectiveRole });
    if (!localUser) {
      showToast('Email already in use.');
      return;
    }
    currentUser = { ...localUser, role: effectiveRole };
    saveSession();
    updateUserState();
    closeAuthModal();
    showToast(`Welcome, ${name}! Account created successfully.`);
  }
}

async function createRemoteUser(user) {
  try {
    await fetch('/api/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
  } catch (error) {
    console.error('Failed to create remote user', error);
  }
}

function openAccountMenu() {
  if (currentUser) {
    showPage('account');
  }
}

async function saveAccountSettings() {
  const name = document.getElementById('accountName')?.value;
  const email = document.getElementById('accountEmail')?.value;
  const role = document.getElementById('accountRole')?.value;

  console.log('Saving account settings:', { name, email, role, userId: currentUser?.id });

  if (!currentUser) {
    showToast('Please sign in to save account settings.');
    openAuthModal('login');
    return;
  }

  if (!name || !email || !role) {
    showToast('Please fill in all fields.');
    console.warn('Missing fields:', { name: !!name, email: !!email, role: !!role });
    return;
  }

  const payload = { name, email, role };
  if (currentUser.password) payload.password = currentUser.password;

  try {
    let response = await fetch(`/api/users/${currentUser.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    console.log('PUT /api/users/:id response status:', response.status);

    if (response.status === 404) {
      console.log('User not found, creating new user via POST');
      response = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: currentUser.id, ...payload })
      });
    }

    if (!response.ok) {
      const data = await response.json();
      showToast(data?.error || 'Unable to save account settings.');
      console.error('Save failed:', data);
      return;
    }

    const data = await response.json();
    console.log('Account settings saved, response:', data);

    currentUser = { ...currentUser, ...data };
    saveSession();
    updateUserState();
    showToast('Account settings saved successfully!');
  } catch (error) {
    console.error('Save account failed:', error);
    showToast('Unable to save account settings: ' + error.message);
  }
}

function renderAccount() {
  const accountName = document.getElementById('accountName');
  const accountEmail = document.getElementById('accountEmail');
  const accountRole = document.getElementById('accountRole');

  if (!accountName || !accountEmail || !accountRole) return;

  if (currentUser) {
    accountName.value = currentUser.name || '';
    accountEmail.value = currentUser.email || '';
    accountRole.value = currentUser.role || 'user';
  } else {
    accountName.value = '';
    accountEmail.value = '';
    accountRole.value = 'user';
  }
}

// ============================================
// UTILITIES
// ============================================

function showToast(message) {
  const toast = document.getElementById('toastMessage');
  toast.textContent = message;
  toast.classList.add('active');

  setTimeout(() => {
    toast.classList.remove('active');
  }, 3000);
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    showToast('Link copied to clipboard!');
  }).catch(() => {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    document.execCommand('copy');
    document.body.removeChild(textArea);
    showToast('Link copied to clipboard!');
  });
}

function handleListVehicle() {
  if (!currentUser) {
    openAuthModal('signup');
    showToast('Create an account to list your vehicle.');
    return;
  }
  showToast('Vehicle listing feature coming soon!');
}

function openWorkflowModal(html) {
  const modal = document.getElementById('workflowModal');
  const content = document.getElementById('workflowModalContent');
  if (!modal || !content) return;
  content.innerHTML = html;
  modal.classList.add('active');
}

function closeWorkflowModal() {
  const modal = document.getElementById('workflowModal');
  if (!modal) return;
  modal.classList.remove('active');
}

function markBookingActive(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;
  fetch(`/api/bookings/${bookingId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'active', timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'active', description: 'Booking moved to active status' }] })
  }).then(async response => {
    if (!response.ok) throw new Error('Unable to activate booking');
    await fetchBookings();
    renderBroker();
    showToast('Booking is now active.');
  }).catch(error => {
    console.error(error);
    showToast('Unable to mark booking active.');
  });
}

// ============================================
// BROKER PAGE

function renderBroker() {
  if (!currentUser || currentUser.role !== 'broker') return;

  populateBrokerCategoryFilters();
  renderBrokerRequests();
  renderActiveBookings();
  searchAvailableCars();
}

function populateBrokerCategoryFilters() {
  const categories = ['all', ...new Set(listings.map(l => l.category))];
  const select = document.getElementById('brokerSearchCategory');
  if (select) {
    select.innerHTML = categories.map(cat => {
      const label = cat === 'all' ? 'All categories' : cat;
      return `<option value="${cat}">${label}</option>`;
    }).join('');
  }
}

function renderBrokerRequests() {
  const container = document.getElementById('clientRequests');
  if (!container) return;

  const brokerRequests = bookings.filter(booking => booking.brokerId === currentUser.id && ['pending_documents', 'license_pending', 'license_review'].includes(booking.status));

  const requestHtml = brokerRequests.length > 0 ? brokerRequests.map(req => `
    <div class="client-request-card">
      <div class="request-header">
        <h4>${req.clientName}</h4>
        <span class="status-badge status-${req.status}">${req.status.replace('_', ' ')}</span>
      </div>
      <div class="request-details">
        <p><strong>Email:</strong> ${req.clientEmail}</p>
        <p><strong>Phone:</strong> ${req.clientPhone}</p>
        <p><strong>Vehicle:</strong> ${req.listingTitle || 'Pending selection'}</p>
        <p><strong>Notes:</strong> ${req.notes || 'Not provided'}</p>
      </div>
      <div class="request-actions">
        ${getBrokerRequestActions(req)}
      </div>
    </div>
  `).join('') : '<div class="empty-state">No pending client requests found.</div>';

  container.innerHTML = requestHtml;
}

function getBrokerRequestActions(req) {
  let actions = '';

  if (req.status === 'pending_documents') {
    actions += `<button class="btn-primary" onclick="openBrokerBookingModal('${req.listingId || ''}', '${req.id}')">Continue booking</button>`;
    actions += `<button class="btn-secondary" onclick="viewDocuments('${req.id}')">Review</button>`;
  } else if (req.status === 'license_pending') {
    const licenseUrl = `${window.location.origin}/license-upload/${req.licenseToken}`;
    actions += `<button class="btn-primary" onclick="copyToClipboard('${licenseUrl}')">Copy License Link</button>`;
    actions += `<button class="btn-secondary" onclick="viewDocuments('${req.id}')">View Details</button>`;
  } else if (req.status === 'license_review') {
    actions += `<button class="btn-primary" onclick="viewLicense('${req.id}')">Review License</button>`;
    actions += `<button class="btn-secondary" onclick="viewDocuments('${req.id}')">View Details</button>`;
  }

  return actions;
}

function renderActiveBookings() {
  const container = document.getElementById('activeBookings');
  if (!container) return;

  const brokerBookings = bookings.filter(b => b.brokerId === currentUser.id);

  if (brokerBookings.length === 0) {
    container.innerHTML = '<div class="empty-state">No active bookings</div>';
    return;
  }

  container.innerHTML = brokerBookings.map(booking => `
    <div class="booking-card">
      <div class="booking-header">
        <h4>${booking.clientName} - ${booking.listingTitle}</h4>
        <span class="status-badge status-${booking.status}">${booking.status.replace('_', ' ')}</span>
      </div>
      <div class="booking-details">
        <p><strong>Date:</strong> ${booking.rentalDate}</p>
        <p><strong>Duration:</strong> ${booking.duration} days</p>
        <p><strong>Total:</strong> $${booking.totalPrice}</p>
      </div>
      <div class="booking-actions">
        ${getBookingActions(booking)}
      </div>
    </div>
  `).join('');
}

function getBookingActions(booking) {
  const actions = [];

  if (booking.status === 'pending_documents') {
    actions.push(`<button class="btn-primary" onclick="initiateBooking('${booking.id}')">Initiate Booking</button>`);
  } else if (booking.status === 'license_pending') {
    const licenseUrl = `${window.location.origin}/license-upload/${booking.licenseToken}`;
    actions.push(`<button class="btn-primary" onclick="copyToClipboard('${licenseUrl}')">Copy license link</button>`);
    actions.push(`<button class="btn-secondary" onclick="viewDocuments('${booking.id}')">View details</button>`);
  } else if (booking.status === 'license_review') {
    actions.push(`<button class="btn-primary" onclick="viewLicense('${booking.id}')">Review license</button>`);
    actions.push(`<button class="btn-secondary" onclick="viewDocuments('${booking.id}')">View details</button>`);
  } else if (booking.status === 'documents_submitted') {
    actions.push(`<button class="btn-secondary" onclick="viewDocuments('${booking.id}')">Review documents</button>`);
  } else if (booking.status === 'approved') {
    actions.push(`<button class="btn-primary" onclick="collectDeposit('${booking.id}')">Collect deposit</button>`);
  } else if (booking.status === 'deposit_collected') {
    actions.push(`<button class="btn-primary" onclick="reserveVehicle('${booking.id}')">Reserve vehicle</button>`);
    actions.push(`<button class="btn-secondary" onclick="assignPorter('${booking.id}')">Assign porter</button>`);
  } else if (booking.status === 'vehicle_reserved') {
    actions.push(`<button class="btn-primary" onclick="startInspection('${booking.id}')">Upload inspection video</button>`);
  } else if (booking.status === 'inspection_complete') {
    actions.push(`<button class="btn-primary" onclick="openSignatureModal('${booking.id}')">Capture signature</button>`);
  } else if (booking.status === 'payment_collected') {
    actions.push(`<button class="btn-primary" onclick="markBookingActive('${booking.id}')">Mark active</button>`);
  }

  return actions.join('');
}

function searchAvailableCars() {
  const date = document.getElementById('brokerSearchDate')?.value;
  const location = document.getElementById('brokerSearchLocation')?.value || '';
  const category = document.getElementById('brokerSearchCategory')?.value || 'all';

  let availableCars = listings.filter(listing => {
    const matchesDate = !date || listing.availableDates?.includes(date);
    const matchesLocation = !location || listing.location.toLowerCase().includes(location.toLowerCase());
    const matchesCategory = category === 'all' || listing.category === category;
    return matchesDate && matchesLocation && matchesCategory;
  });

  const container = document.getElementById('availableCars');
  if (!container) return;

  if (availableCars.length === 0) {
    container.innerHTML = '<div class="empty-state">No cars available for selected criteria</div>';
    return;
  }

  container.innerHTML = availableCars.map(car => `
    <div class="car-option-card">
      <img src="${car.gallery[0]}" alt="${car.title}" class="car-image" />
      <div class="car-details">
        <h4>${car.title}</h4>
        <p>${car.location} • ${car.category}</p>
        <p class="car-price">$${car.price}/day</p>
        <div class="car-rating">${car.rating} ★ (${car.reviews} reviews)</div>
      </div>
      <div class="car-actions">
        <button class="btn-primary" onclick="sendCarOption('${car.id}')">Send Option</button>
        <button class="btn-secondary" onclick="viewCarDetails('${car.id}')">View Details</button>
      </div>
    </div>
  `).join('');
}

function openNewClientRequestModal() {
  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>New client request</h2>
      <p>Capture client details and start the broker booking workflow.</p>
      <form onsubmit="submitBrokerRequest(event)">
        <div class="form-group">
          <label>Client name</label>
          <input type="text" id="brokerClientName" required placeholder="Client full name" />
        </div>
        <div class="form-group">
          <label>Client email</label>
          <input type="email" id="brokerClientEmail" required placeholder="client@example.com" />
        </div>
        <div class="form-group">
          <label>Client phone</label>
          <input type="text" id="brokerClientPhone" required placeholder="+49 123 456 789" />
        </div>
        <div class="form-group">
          <label>Trip notes</label>
          <textarea id="brokerClientNotes" placeholder="Client requirements and travel details"></textarea>
        </div>
        <button type="submit" class="btn-primary btn-block">Create request</button>
      </form>
    </div>
  `);
}

function submitBrokerRequest(event) {
  event.preventDefault();
  const clientName = document.getElementById('brokerClientName')?.value;
  const clientEmail = document.getElementById('brokerClientEmail')?.value;
  const clientPhone = document.getElementById('brokerClientPhone')?.value;
  const notes = document.getElementById('brokerClientNotes')?.value || '';

  if (!clientName || !clientEmail || !clientPhone) {
    showToast('Please complete all required client fields.');
    return;
  }

  const request = {
    id: 'booking-' + Date.now(),
    brokerId: currentUser.id,
    brokerName: currentUser.name,
    clientName,
    clientEmail,
    clientPhone,
    listingId: '',
    listingTitle: 'Vehicle selection pending',
    rentalDate: '',
    duration: 0,
    basePrice: 0,
    brokerMarkup: 0,
    totalPrice: 0,
    pickupLocation: '',
    dropoffLocation: '',
    status: 'pending_documents',
    createdAt: new Date().toISOString(),
    documents: [],
    inspectionVideo: null,
    porterId: null,
    reservationDeposit: 0,
    remainingPayment: 0,
    safetyDeposit: 500,
    vipApproval: false,
    adminApproval: null,
    notes,
    timeline: [{ timestamp: new Date().toISOString(), action: 'request_created', description: 'Broker created client request' }]
  };

  bookings.unshift(request);
  saveSession();
  renderBroker();
  closeWorkflowModal();
  showToast('Client request created. Search a car and send an option.');
}

function startBookingFromRequest(requestId) {
  const request = bookings.find(booking => booking.id === requestId);
  if (!request) return;
  openBrokerBookingModal(request.listingId || listings[0]?.id || '', request);
}

function initiateBooking(bookingId) {
  openDocumentUploadModal(bookingId);
}

function openBrokerBookingModal(listingId, request) {
  const listing = listings.find(item => item.id === listingId) || listings[0] || { title: 'Select a vehicle', price: 0, location: '', category: '' };
  currentBooking = request || null;

  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>Initiate Booking</h2>
      <p>Build the broker booking and request client verification documents.</p>
      <form onsubmit="submitBrokerBooking(event)">
        <div class="form-group">
          <label>Client name</label>
          <input type="text" id="bookingClientName" value="${request?.clientName || ''}" required />
        </div>
        <div class="form-group">
          <label>Client email</label>
          <input type="email" id="bookingClientEmail" value="${request?.clientEmail || ''}" required />
        </div>
        <div class="form-group">
          <label>Client phone</label>
          <input type="text" id="bookingClientPhone" value="${request?.clientPhone || ''}" required />
        </div>
        <div class="form-group">
          <label>Vehicle option</label>
          <select id="bookingListingSelect" onchange="updateBookingPrice()">
            ${listings.map(item => `<option value="${item.id}" ${item.id === listing.id ? 'selected' : ''}>${item.title} • ${item.location} • $${item.price}/day</option>`).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>Rental date</label>
          <input type="date" id="bookingRentalDate" value="${request?.rentalDate || ''}" required />
        </div>
        <div class="form-group">
          <label>Duration</label>
          <input type="number" id="bookingDuration" min="1" value="${request?.duration || 3}" required />
        </div>
        <div class="form-group">
          <label>Broker markup ($)</label>
          <input type="number" id="bookingMarkup" min="0" value="${request?.brokerMarkup || 20}" required />
        </div>
        <div class="booking-pricebreak" id="brokerPriceSummary"></div>
        <button type="submit" class="btn-primary btn-block">Create booking request</button>
      </form>
    </div>
  `);

  setTimeout(updateBookingPrice, 0);
}

function updateBookingPrice() {
  const listingSelect = document.getElementById('bookingListingSelect');
  const duration = Number(document.getElementById('bookingDuration')?.value || 1);
  const markup = Number(document.getElementById('bookingMarkup')?.value || 0);
  const listingId = listingSelect?.value;
  const listing = listings.find(item => item.id === listingId) || { price: 0 };
  const base = listing.price * duration;
  const total = base + markup;
  const summary = `
    <div><span>Base price</span><span>$${base}</span></div>
    <div><span>Broker markup</span><span>$${markup}</span></div>
    <div class="booking-total"><span>Total estimate</span><span>$${total}</span></div>
  `;
  const summaryEl = document.getElementById('brokerPriceSummary');
  if (summaryEl) summaryEl.innerHTML = summary;
}

async function submitBrokerBooking(event) {
  event.preventDefault();

  const clientName = document.getElementById('bookingClientName')?.value;
  const clientEmail = document.getElementById('bookingClientEmail')?.value;
  const clientPhone = document.getElementById('bookingClientPhone')?.value;
  const rentalDate = document.getElementById('bookingRentalDate')?.value;
  const duration = Number(document.getElementById('bookingDuration')?.value || 0);
  const brokerMarkup = Number(document.getElementById('bookingMarkup')?.value || 0);
  const listingId = document.getElementById('bookingListingSelect')?.value;
  const listing = listings.find(item => item.id === listingId);

  if (!clientName || !clientEmail || !clientPhone || !rentalDate || !duration || !listing) {
    showToast('Please complete the booking form.');
    return;
  }

  const basePrice = listing.price * duration;
  const totalPrice = basePrice + brokerMarkup;
  const licenseToken = 'license-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  const payload = {
    brokerId: currentUser.id,
    brokerName: currentUser.name,
    clientName,
    clientEmail,
    clientPhone,
    listingId: listing.id,
    listingTitle: listing.title,
    rentalDate,
    duration,
    basePrice: listing.price,
    brokerMarkup,
    totalPrice,
    pickupLocation: listing.location,
    dropoffLocation: listing.location,
    status: 'license_pending',
    licenseToken,
    notes: currentBooking?.notes || '',
    createdAt: new Date().toISOString(),
    documents: [],
    inspectionVideo: null,
    porterId: null,
    reservationDeposit: 0,
    remainingPayment: totalPrice,
    safetyDeposit: 500,
    vipApproval: false,
    adminApproval: null,
    timeline: [{ timestamp: new Date().toISOString(), action: 'booking_created', description: 'Broker created license request' }]
  };

  try {
    const response = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData?.error || 'Unable to create booking');
    }

    const booking = await response.json();
    const licenseUrl = `${window.location.origin}/license-upload/${licenseToken}`;

    // Show the license URL to the broker
    openWorkflowModal(`
      <div class="workflow-modal-content">
        <h2>License Upload Link Generated</h2>
        <p>Send this link to the client to upload their driver's license:</p>
        <div style="background: #f8f9fa; padding: 15px; border-radius: 4px; margin: 15px 0; word-break: break-all;">
          <strong>${licenseUrl}</strong>
        </div>
        <p>The client will upload front and back pictures of their license, then you can review and approve the booking.</p>
        <button class="btn-primary btn-block" onclick="copyToClipboard('${licenseUrl}')">Copy Link</button>
        <button class="btn-secondary btn-block" onclick="closeWorkflowModal(); renderBroker();">Done</button>
      </div>
    `);

    await fetchBookings();
    renderBroker();
    showToast('License request created. Send the link to the client.');
  } catch (error) {
    console.error('submitBrokerBooking error:', error);
    showToast('Unable to create booking request.');
  }
}

function viewLicense(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const licenseDocs = booking.documents.map(id => {
    const doc = documents.find(item => item.id === id);
    return doc && (doc.type === 'License Front' || doc.type === 'License Back') ? doc : null;
  }).filter(doc => doc);

  const licenseHtml = licenseDocs.map(doc => `
    <div style="margin-bottom: 20px;">
      <h4>${doc.type}</h4>
      <img src="${doc.url}" style="max-width: 100%; max-height: 300px; border: 1px solid #ddd;" />
      <p><small>Uploaded: ${new Date(doc.uploadedAt).toLocaleString()}</small></p>
    </div>
  `).join('');

  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>Review License - ${booking.clientName}</h2>
      <p><strong>Booking:</strong> ${booking.listingTitle} • ${booking.rentalDate}</p>
      ${licenseHtml || '<p>No license images found.</p>'}
      <div style="display: flex; gap: 10px; margin-top: 20px;">
        <button class="btn-primary" onclick="approveLicense('${bookingId}')">Approve License</button>
        <button class="btn-secondary" onclick="rejectLicense('${bookingId}')">Reject License</button>
      </div>
    </div>
  `);
}

function approveLicense(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  // Update status to approved (or documents_submitted to continue the flow)
  updateBookingStatus(bookingId, 'approved', 'License approved by broker');
  closeWorkflowModal();
  showToast('License approved. Booking is now active.');
}

function rejectLicense(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  // Update status back to license_pending so client can upload again
  updateBookingStatus(bookingId, 'license_pending', 'License rejected - client needs to upload again');
  closeWorkflowModal();
  showToast('License rejected. Client will need to upload again.');
}

async function updateBookingStatus(bookingId, status, description) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        timeline: [...booking.timeline, {
          timestamp: new Date().toISOString(),
          action: status,
          description
        }]
      })
    });

    if (!response.ok) throw new Error('Unable to update booking');
    await fetchBookings();
    renderBroker();
    renderAdmin();
  } catch (error) {
    console.error('updateBookingStatus error:', error);
    showToast('Unable to update booking status.');
  }
}

function contactClient(email) {
  window.location.href = `mailto:${email}`;
}

function viewDocuments(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const documentItems = booking.documents.map(id => {
    const doc = documents.find(item => item.id === id);
    return doc ? `<li><a href="${doc.url}" target="_blank">${doc.type}: ${doc.filename}</a></li>` : '';
  }).join('');

  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>Client documents</h2>
      <p><strong>Booking:</strong> ${booking.listingTitle} • ${booking.rentalDate}</p>
      <ul>${documentItems || '<li>No documents uploaded yet.</li>'}</ul>
      <button class="btn-primary btn-block" onclick="openDocumentUploadModal('${booking.id}')">Upload additional files</button>
    </div>
  `);
}

function openDocumentUploadModal(bookingId) {
  currentBooking = bookings.find(b => b.id === bookingId);
  if (!currentBooking) return;

  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>Upload verification documents</h2>
      <p>Submit license, insurance, and ID files for admin review.</p>
      <form onsubmit="submitBookingDocuments(event, '${bookingId}')">
        <div class="form-group">
          <label>Driver license</label>
          <input type="file" id="docLicense" accept="image/*,application/pdf" required />
        </div>
        <div class="form-group">
          <label>Insurance document</label>
          <input type="file" id="docInsurance" accept="image/*,application/pdf" required />
        </div>
        <div class="form-group">
          <label>ID document</label>
          <input type="file" id="docId" accept="image/*,application/pdf" required />
        </div>
        <div class="form-group">
          <label>Notes</label>
          <textarea id="docNotes" placeholder="Verification comments"></textarea>
        </div>
        <button type="submit" class="btn-primary btn-block">Upload documents</button>
      </form>
    </div>
  `);
}

async function submitBookingDocuments(event, bookingId) {
  event.preventDefault();
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const licenseFile = document.getElementById('docLicense')?.files[0];
  const insuranceFile = document.getElementById('docInsurance')?.files[0];
  const idFile = document.getElementById('docId')?.files[0];
  const notes = document.getElementById('docNotes')?.value || '';

  if (!licenseFile || !insuranceFile || !idFile) {
    showToast('Please choose all required documents.');
    return;
  }

  try {
    await uploadDocument(bookingId, licenseFile, 'Driver license');
    await uploadDocument(bookingId, insuranceFile, 'Insurance');
    await uploadDocument(bookingId, idFile, 'ID document');

    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'documents_submitted', notes, timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'documents_submitted', description: 'Broker uploaded verification documents' }] })
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData?.error || 'Unable to update booking');
    }

    await fetchBookings();
    await fetchDocuments();
    closeWorkflowModal();
    renderBroker();
    showToast('Documents uploaded and waiting for admin approval.');
  } catch (error) {
    console.error('submitBookingDocuments error:', error);
    showToast('Unable to upload documents.');
  }
}

async function uploadDocument(bookingId, file, type) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('bookingId', bookingId);
  formData.append('type', type);
  formData.append('uploadedBy', currentUser.id);

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData?.error || 'Document upload failed');
  }

  return response.json();
}

async function approveBooking(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'approved', adminApproval: true, timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'approved', description: 'Admin approved the booking' }] })
    });

    if (!response.ok) throw new Error('Unable to approve booking');
    await fetchBookings();
    renderAdmin();
    renderBroker();
    showToast('Booking approved. Collect deposit to continue.');
  } catch (error) {
    console.error('approveBooking error:', error);
    showToast('Unable to approve booking.');
  }
}

async function declineBooking(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'declined', adminApproval: false, timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'declined', description: 'Admin declined the booking' }] })
    });

    if (!response.ok) throw new Error('Unable to decline booking');
    await fetchBookings();
    renderAdmin();
    renderBroker();
    showToast('Booking declined.');
  } catch (error) {
    console.error('declineBooking error:', error);
    showToast('Unable to decline booking.');
  }
}

async function collectDeposit(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  try {
    const deposit = Math.round(booking.totalPrice * 0.25);
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'deposit_collected', reservationDeposit: deposit, remainingPayment: booking.totalPrice - deposit, timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'deposit_collected', description: 'Broker collected reservation deposit' }] })
    });
    if (!response.ok) throw new Error('Unable to collect deposit');
    await fetchBookings();
    renderBroker();
    showToast('Deposit collected. Reserve the vehicle next.');
  } catch (error) {
    console.error('collectDeposit error:', error);
    showToast('Unable to collect deposit.');
  }
}

async function reserveVehicle(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'vehicle_reserved', timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'vehicle_reserved', description: 'Vehicle reserved on the calendar' }] })
    });
    if (!response.ok) throw new Error('Unable to reserve vehicle');
    await fetchBookings();
    renderBroker();
    showToast('Vehicle reserved on the live calendar.');
  } catch (error) {
    console.error('reserveVehicle error:', error);
    showToast('Unable to reserve vehicle.');
  }
}

async function assignPorter(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  const availablePorter = bookings.find(b => b.porterId)?.porterId || 'user-porter1';

  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ porterId: availablePorter, status: 'vehicle_reserved', timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'porter_assigned', description: 'Porter assigned to booking' }] })
    });
    if (!response.ok) throw new Error('Unable to assign porter');
    await fetchBookings();
    renderBroker();
    showToast('Porter assigned successfully.');
  } catch (error) {
    console.error('assignPorter error:', error);
    showToast('Unable to assign porter.');
  }
}

function startInspection(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  openWorkflowModal(`
    <div class="workflow-modal-content">
      <h2>Upload pre-rental inspection video</h2>
      <p>Please upload the vehicle condition video before handoff.</p>
      <form onsubmit="submitInspectionVideo(event, '${bookingId}')">
        <div class="form-group">
          <label>Inspection video</label>
          <input type="file" id="inspectionVideoFile" required accept="video/*" />
        </div>
        <button type="submit" class="btn-primary btn-block">Upload inspection video</button>
      </form>
    </div>
  `);
}

async function submitInspectionVideo(event, bookingId) {
  event.preventDefault();
  const booking = bookings.find(b => b.id === bookingId);
  const file = document.getElementById('inspectionVideoFile')?.files[0];

  if (!booking || !file) {
    showToast('Please choose an inspection video.');
    return;
  }

  try {
    const document = await uploadDocument(bookingId, file, 'Inspection video');
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspectionVideo: document.id, status: 'inspection_complete', timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'inspection_complete', description: 'Pre-rental inspection recorded' }] })
    });
    if (!response.ok) throw new Error('Unable to update booking');
    await fetchBookings();
    await fetchDocuments();
    closeWorkflowModal();
    openSignatureModal(bookingId);
    showToast('Inspection recorded. Capture the client signature next.');
  } catch (error) {
    console.error('submitInspectionVideo error:', error);
    showToast('Unable to upload inspection video.');
  }
}

function openSignatureModal(bookingId) {
  currentBooking = bookings.find(b => b.id === bookingId);
  if (!currentBooking) return;
  const modal = document.getElementById('signatureModal');
  if (!modal) return;
  clearSignature();
  modal.classList.add('active');
  initializeSignatureCanvas();
}

function closeSignatureModal() {
  const modal = document.getElementById('signatureModal');
  if (!modal) return;
  modal.classList.remove('active');
}

function initializeSignatureCanvas() {
  const canvas = document.getElementById('signatureCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * window.devicePixelRatio;
  canvas.height = rect.height * window.devicePixelRatio;
  ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, rect.width, rect.height);

  let drawing = false;
  let lastPoint = null;

  const getPos = event => {
    const bounds = canvas.getBoundingClientRect();
    const clientX = event.touches ? event.touches[0].clientX : event.clientX;
    const clientY = event.touches ? event.touches[0].clientY : event.clientY;
    return { x: clientX - bounds.left, y: clientY - bounds.top };
  };

  const start = event => {
    drawing = true;
    lastPoint = getPos(event);
    ctx.beginPath();
    ctx.moveTo(lastPoint.x, lastPoint.y);
  };

  const draw = event => {
    if (!drawing) return;
    event.preventDefault();
    const pos = getPos(event);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  };

  const stop = () => {
    drawing = false;
  };

  canvas.onmousedown = start;
  canvas.onmousemove = draw;
  canvas.onmouseup = stop;
  canvas.onmouseleave = stop;
  canvas.ontouchstart = start;
  canvas.ontouchmove = draw;
  canvas.ontouchend = stop;
}

function clearSignature() {
  const canvas = document.getElementById('signatureCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const bounds = canvas.getBoundingClientRect();
  ctx.clearRect(0, 0, bounds.width, bounds.height);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, bounds.width, bounds.height);
}

async function saveSignature() {
  const canvas = document.getElementById('signatureCanvas');
  if (!canvas || !currentBooking) return;

  const signatureData = canvas.toDataURL('image/png');
  try {
    const response = await fetch(`/api/bookings/${currentBooking.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'payment_collected', signature: signatureData, timeline: [...currentBooking.timeline, { timestamp: new Date().toISOString(), action: 'signature_collected', description: 'Client signed rental contract' }] })
    });
    if (!response.ok) throw new Error('Unable to save signature');
    await fetchBookings();
    closeSignatureModal();
    renderBroker();
    showToast('Signature saved. Complete payment to finalize the handoff.');
  } catch (error) {
    console.error('saveSignature error:', error);
    showToast('Unable to save signature.');
  }
}

async function collectPayment(bookingId) {
  const booking = bookings.find(b => b.id === bookingId);
  if (!booking) return;

  try {
    const response = await fetch(`/api/bookings/${bookingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'active', timeline: [...booking.timeline, { timestamp: new Date().toISOString(), action: 'payment_collected', description: 'Final payment and safety deposit collected' }] })
    });
    if (!response.ok) throw new Error('Unable to collect payment');
    await fetchBookings();
    renderBroker();
    showToast('Payment collected and booking is now active.');
  } catch (error) {
    console.error('collectPayment error:', error);
    showToast('Unable to collect payment.');
  }
}

function sendCarOption(listingId) {
  openBrokerBookingModal(listingId);
}

function viewCarDetails(listingId) {
  openListing(listingId);
}

// ============================================
// NOTIFICATIONS
// ============================================

function updateNotificationBadge() {
  if (!notifications || notifications.length === 0) return;
  const unread = notifications.filter(n => !n.read).length;
  if (unread > 0) {
    showToast(`You have ${unread} new system notifications.`);
  }
}

// ============================================
// INITIALIZE ON LOAD
// ============================================

document.addEventListener('DOMContentLoaded', initApp);
