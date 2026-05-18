const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs').promises;
const multer = require('multer');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const LISTINGS_FILE = path.join(DATA_DIR, 'listings.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const DOCUMENTS_FILE = path.join(DATA_DIR, 'documents.json');
const NOTIFICATIONS_FILE = path.join(DATA_DIR, 'notifications.json');

const defaultListings = [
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
    gallery: ['https://images.unsplash.com/photo-1523986371872-9d3ba2e2f8f8?auto=format&fit=crop&w=1200&q=80'],
    reviewsList: [
      { author: 'Lena K.', rating: 5, comment: 'Perfect car for a city business trip. Comfortable and clean.' },
      { author: 'Jonas T.', rating: 5, comment: 'Great value and easy pickup process.' }
    ],
    availableDates: ['2026-05-26', '2026-05-27', '2026-05-29']
  },
  {
    id: 'listing-2',
    title: 'Munich Electric SUV',
    category: 'SUV',
    location: 'Munich',
    price: 98,
    rating: 4.8,
    reviews: 97,
    host: 'Luca',
    verified: true,
    badge: 'Eco-friendly',
    description: 'Spacious electric SUV with all-wheel drive, fast charging support, and premium comfort for family road trips.',
    features: ['AWD', 'Fast charging', 'Child seat available', 'Panorama roof', 'Current mileage: 8,900 km', 'Electric'],
    gallery: ['https://images.unsplash.com/photo-1511919884226-fd3cad34687c?auto=format&fit=crop&w=1200&q=80'],
    reviewsList: [
      { author: 'Sara W.', rating: 5, comment: 'Great ride and surprisingly roomy for the whole family.' },
      { author: 'Tim F.', rating: 4.5, comment: 'Excellent support and the electric range was fantastic.' }
    ],
    availableDates: ['2026-05-22', '2026-05-23', '2026-05-25']
  },
  {
    id: 'listing-3',
    title: 'Hamburg Family Van',
    category: 'Van',
    location: 'Hamburg',
    price: 82,
    rating: 4.7,
    reviews: 54,
    host: 'Nina',
    verified: true,
    badge: 'Family friendly',
    description: 'Comfortable seven-seat van with flexible luggage space, ideal for group travel and longer journeys.',
    features: ['Seven seats', 'Large cargo space', 'Roof rack', 'Bluetooth stereo', 'Current mileage: 15,200 km', 'Diesel'],
    gallery: ['https://images.unsplash.com/photo-1518546305920-71f59f89b682?auto=format&fit=crop&w=1200&q=80'],
    reviewsList: [
      { author: 'Claudia M.', rating: 5, comment: 'Great van for our weekend getaway. Very roomy and reliable.' },
      { author: 'Erik L.', rating: 4.5, comment: 'Perfect for family trips with lots of luggage.' }
    ],
    availableDates: ['2026-05-20', '2026-05-24', '2026-05-28']
  }
];

const defaultJobs = [];
const defaultUsers = [
  { id: 'user-admin', name: 'Admin', email: 'admin@autoclub.com', password: 'admin123', role: 'admin' },
  { id: 'user-ops', name: 'Operations', email: 'ops@autoclub.com', password: 'ops123', role: 'admin' },
  { id: 'user-broker1', name: 'Sarah Johnson', email: 'sarah@autoclub.com', password: 'broker123', role: 'broker' },
  { id: 'user-porter1', name: 'Mike Davis', email: 'mike@autoclub.com', password: 'porter123', role: 'porter' }
];
const defaultBookings = [];
const defaultDocuments = [];
const defaultNotifications = [];

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

async function ensureDataFiles() {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });

  try {
    await fs.access(LISTINGS_FILE);
  } catch {
    await fs.writeFile(LISTINGS_FILE, JSON.stringify(defaultListings, null, 2), 'utf8');
  }

  try {
    await fs.access(JOBS_FILE);
  } catch {
    await fs.writeFile(JOBS_FILE, JSON.stringify(defaultJobs, null, 2), 'utf8');
  }

  try {
    await fs.access(USERS_FILE);
  } catch {
    await fs.writeFile(USERS_FILE, JSON.stringify(defaultUsers, null, 2), 'utf8');
  }

  try {
    await fs.access(BOOKINGS_FILE);
  } catch {
    await fs.writeFile(BOOKINGS_FILE, JSON.stringify(defaultBookings, null, 2), 'utf8');
  }

  try {
    await fs.access(DOCUMENTS_FILE);
  } catch {
    await fs.writeFile(DOCUMENTS_FILE, JSON.stringify(defaultDocuments, null, 2), 'utf8');
  }

  try {
    await fs.access(NOTIFICATIONS_FILE);
  } catch {
    await fs.writeFile(NOTIFICATIONS_FILE, JSON.stringify(defaultNotifications, null, 2), 'utf8');
  }
}

async function readJson(filePath) {
  const content = await fs.readFile(filePath, 'utf8');
  return JSON.parse(content);
}

async function writeJson(filePath, data) {
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
}

app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/listings', async (req, res) => {
  const listings = await readJson(LISTINGS_FILE);
  res.json(listings);
});

app.post('/api/listings', async (req, res) => {
  const listings = await readJson(LISTINGS_FILE);
  const listing = { id: 'listing-' + Date.now(), ...req.body };
  listings.unshift(listing);
  await writeJson(LISTINGS_FILE, listings);
  io.emit('listingsUpdated');
  res.status(201).json(listing);
});

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  const users = await readJson(USERS_FILE);
  const user = users.find(u => u.email.toLowerCase() === (email || '').toLowerCase());

  if (!user || user.password !== password) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

app.post('/api/signup', async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'Missing required signup fields' });
  }

  const users = await readJson(USERS_FILE);
  const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.status(400).json({ error: 'Email already in use' });
  }

  const user = { id: 'user-' + Date.now(), name, email, password, role };
  users.push(user);
  await writeJson(USERS_FILE, users);

  const { password: _, ...safeUser } = user;
  res.status(201).json(safeUser);
});

app.post('/api/users', async (req, res) => {
  try {
    const { id, name, email, password, role } = req.body;
    if (!id || !name || !email || !role) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const users = await readJson(USERS_FILE);
    const existing = users.find(u => u.id === id || u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const user = { id, name, email, password: password || '', role };
    users.push(user);
    await writeJson(USERS_FILE, users);

    const { password: _, ...safeUser } = user;
    console.log('User created successfully:', id);
    res.status(201).json(safeUser);
  } catch (error) {
    console.error('POST /api/users error:', error);
    res.status(500).json({ error: 'Unable to create user: ' + error.message });
  }
});

app.get('/api/users/:id', async (req, res) => {
  const users = await readJson(USERS_FILE);
  const user = users.find(u => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });

  const { password: _, ...safeUser } = user;
  res.json(safeUser);
});

app.put('/api/users/:id', async (req, res) => {
  try {
    console.log('PUT /api/users/:id body:', { id: req.params.id, ...req.body });
    const users = await readJson(USERS_FILE);
    const index = users.findIndex(u => u.id === req.params.id);
    if (index === -1) {
      console.log('User not found:', req.params.id);
      return res.status(404).json({ error: 'User not found' });
    }

    users[index] = { ...users[index], ...req.body };
    await writeJson(USERS_FILE, users);

    const { password: _, ...safeUser } = users[index];
    console.log('User updated successfully:', req.params.id);
    res.json(safeUser);
  } catch (error) {
    console.error('PUT /api/users/:id error:', error);
    res.status(500).json({ error: 'Unable to update user: ' + error.message });
  }
});

app.put('/api/listings/:id', async (req, res) => {
  const listings = await readJson(LISTINGS_FILE);
  const index = listings.findIndex(item => item.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Listing not found' });
  listings[index] = { ...listings[index], ...req.body };
  await writeJson(LISTINGS_FILE, listings);
  io.emit('listingsUpdated');
  res.json(listings[index]);
});

app.delete('/api/listings/:id', async (req, res) => {
  let listings = await readJson(LISTINGS_FILE);
  listings = listings.filter(item => item.id !== req.params.id);
  await writeJson(LISTINGS_FILE, listings);
  io.emit('listingsUpdated');
  res.status(204).send();
});

app.get('/api/jobs', async (req, res) => {
  try {
    const jobs = await readJson(JOBS_FILE);
    console.log('GET /api/jobs returning:', jobs.length, 'jobs');
    res.json(jobs);
  } catch (error) {
    console.error('GET /api/jobs error:', error);
    res.status(500).json({ error: 'Unable to load jobs: ' + error.message });
  }
});

app.post('/api/jobs', async (req, res) => {
  try {
    console.log('POST /api/jobs body:', req.body);
    const jobs = await readJson(JOBS_FILE);
    const job = { id: 'job-' + Date.now(), ...req.body, acceptedBy: null };
    jobs.unshift(job);
    await writeJson(JOBS_FILE, jobs);
    io.emit('jobsUpdated');
    console.log('Job posted successfully:', job.id);
    res.status(201).json(job);
  } catch (error) {
    console.error('POST /api/jobs error:', error);
    res.status(500).json({ error: 'Unable to post job: ' + error.message });
  }
});

app.put('/api/jobs/:id/accept', async (req, res) => {
  const jobs = await readJson(JOBS_FILE);
  const job = jobs.find(item => item.id === req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found' });
  job.acceptedBy = req.body.acceptedBy || job.acceptedBy;
  await writeJson(JOBS_FILE, jobs);
  io.emit('jobsUpdated');
  res.json(job);
});

app.delete('/api/jobs/:id', async (req, res) => {
  let jobs = await readJson(JOBS_FILE);
  jobs = jobs.filter(item => item.id !== req.params.id);
  await writeJson(JOBS_FILE, jobs);
  io.emit('jobsUpdated');
  res.status(204).send();
});

// ============================================
// BOOKINGS ENDPOINTS
// ============================================

app.get('/api/bookings', async (req, res) => {
  try {
    const bookings = await readJson(BOOKINGS_FILE);
    res.json(bookings);
  } catch (error) {
    console.error('GET /api/bookings error:', error);
    res.status(500).json({ error: 'Unable to load bookings: ' + error.message });
  }
});

app.post('/api/bookings', async (req, res) => {
  try {
    const bookings = await readJson(BOOKINGS_FILE);
    const booking = {
      id: 'booking-' + Date.now(),
      ...req.body,
      status: 'pending_documents',
      createdAt: new Date().toISOString(),
      documents: [],
      inspectionVideo: null,
      porterId: null,
      reservationDeposit: 0,
      remainingPayment: req.body.totalPrice,
      safetyDeposit: req.body.safetyDeposit || 500,
      vipApproval: false,
      adminApproval: null,
      timeline: [{
        timestamp: new Date().toISOString(),
        action: 'booking_created',
        description: 'Booking initiated by broker'
      }]
    };
    bookings.unshift(booking);
    await writeJson(BOOKINGS_FILE, bookings);
    io.emit('bookingsUpdated');
    res.status(201).json(booking);
  } catch (error) {
    console.error('POST /api/bookings error:', error);
    res.status(500).json({ error: 'Unable to create booking: ' + error.message });
  }
});

app.put('/api/bookings/:id', async (req, res) => {
  try {
    const bookings = await readJson(BOOKINGS_FILE);
    const index = bookings.findIndex(b => b.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Booking not found' });

    const updatedBooking = { ...bookings[index], ...req.body };
    bookings[index] = updatedBooking;
    await writeJson(BOOKINGS_FILE, bookings);
    io.emit('bookingsUpdated');
    res.json(updatedBooking);
  } catch (error) {
    console.error('PUT /api/bookings/:id error:', error);
    res.status(500).json({ error: 'Unable to update booking: ' + error.message });
  }
});

// ============================================
// DOCUMENTS ENDPOINTS
// ============================================

app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const documents = await readJson(DOCUMENTS_FILE);
    const document = {
      id: 'doc-' + Date.now(),
      filename: req.file.originalname,
      path: req.file.path,
      url: `/uploads/${req.file.filename}`,
      uploadedBy: req.body.uploadedBy,
      bookingId: req.body.bookingId,
      type: req.body.type,
      uploadedAt: new Date().toISOString(),
      status: 'pending'
    };

    documents.push(document);
    await writeJson(DOCUMENTS_FILE, documents);

    // Update booking with document
    if (req.body.bookingId) {
      const bookings = await readJson(BOOKINGS_FILE);
      const bookingIndex = bookings.findIndex(b => b.id === req.body.bookingId);
      if (bookingIndex !== -1) {
        bookings[bookingIndex].documents.push(document.id);
        await writeJson(BOOKINGS_FILE, bookings);
        io.emit('bookingsUpdated');
      }
    }

    res.status(201).json(document);
  } catch (error) {
    console.error('POST /api/upload error:', error);
    res.status(500).json({ error: 'Unable to upload file: ' + error.message });
  }
});

// Approve a document (recording)
app.put('/api/documents/:id/approve', async (req, res) => {
  try {
    const documents = await readJson(DOCUMENTS_FILE);
    const idx = documents.findIndex(d => d.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Document not found' });

    documents[idx].status = 'approved';
    await writeJson(DOCUMENTS_FILE, documents);
    io.emit('documentsUpdated');
    res.json(documents[idx]);
  } catch (err) {
    console.error('PUT /api/documents/:id/approve error:', err);
    res.status(500).json({ error: 'Unable to approve document: ' + err.message });
  }
});

// Delete (deny) a document
app.delete('/api/documents/:id', async (req, res) => {
  try {
    const documents = await readJson(DOCUMENTS_FILE);
    const idx = documents.findIndex(d => d.id === req.params.id);
    if (idx === -1) return res.status(404).json({ error: 'Document not found' });

    const doc = documents[idx];
    // remove file if exists
    try {
      await fs.unlink(doc.path);
    } catch (e) {
      // ignore unlink errors
    }

    // remove doc from bookings documents arrays
    const bookings = await readJson(BOOKINGS_FILE);
    for (let b of bookings) {
      if (Array.isArray(b.documents)) {
        b.documents = b.documents.filter(id => id !== doc.id);
      }
    }
    await writeJson(BOOKINGS_FILE, bookings);

    // remove from documents list
    const newDocs = documents.filter(d => d.id !== req.params.id);
    await writeJson(DOCUMENTS_FILE, newDocs);
    io.emit('documentsUpdated');
    res.status(204).send();
  } catch (err) {
    console.error('DELETE /api/documents/:id error:', err);
    res.status(500).json({ error: 'Unable to delete document: ' + err.message });
  }
});

app.get('/api/documents', async (req, res) => {
  try {
    const documents = await readJson(DOCUMENTS_FILE);
    res.json(documents);
  } catch (error) {
    console.error('GET /api/documents error:', error);
    res.status(500).json({ error: 'Unable to load documents: ' + error.message });
  }
});

// ============================================
// NOTIFICATIONS ENDPOINTS
// ============================================

app.get('/api/notifications', async (req, res) => {
  try {
    const notifications = await readJson(NOTIFICATIONS_FILE);
    res.json(notifications);
  } catch (error) {
    console.error('GET /api/notifications error:', error);
    res.status(500).json({ error: 'Unable to load notifications: ' + error.message });
  }
});

app.post('/api/notifications', async (req, res) => {
  try {
    const notifications = await readJson(NOTIFICATIONS_FILE);
    const notification = {
      id: 'notif-' + Date.now(),
      ...req.body,
      createdAt: new Date().toISOString(),
      read: false
    };
    notifications.unshift(notification);
    await writeJson(NOTIFICATIONS_FILE, notifications);
    io.emit('notificationsUpdated');
    res.status(201).json(notification);
  } catch (error) {
    console.error('POST /api/notifications error:', error);
    res.status(500).json({ error: 'Unable to create notification: ' + error.message });
  }
});

app.put('/api/notifications/:id/read', async (req, res) => {
  try {
    const notifications = await readJson(NOTIFICATIONS_FILE);
    const index = notifications.findIndex(n => n.id === req.params.id);
    if (index === -1) return res.status(404).json({ error: 'Notification not found' });

    notifications[index].read = true;
    await writeJson(NOTIFICATIONS_FILE, notifications);
    io.emit('notificationsUpdated');
    res.json(notifications[index]);
  } catch (error) {
    console.error('PUT /api/notifications/:id/read error:', error);
    res.status(500).json({ error: 'Unable to mark notification as read: ' + error.message });
  }
});

io.on('connection', (socket) => {
  socket.on('disconnect', () => {
    // client disconnected
  });
});

io.on('connection', (socket) => {
  socket.on('disconnect', () => {
    // client disconnected
  });
});

// ============================================
// LICENSE UPLOAD PAGE
// ============================================

app.get('/license-upload/:token', async (req, res) => {
  try {
    const bookings = await readJson(BOOKINGS_FILE);
    const booking = bookings.find(b => b.licenseToken === req.params.token && b.status === 'license_pending');

    if (!booking) {
      return res.status(404).send(`
        <html>
        <head><title>Invalid Link</title></head>
        <body style="font-family: Arial, sans-serif; text-align: center; padding: 50px;">
          <h1>Invalid or Expired Link</h1>
          <p>This license upload link is no longer valid.</p>
        </body>
        </html>
      `);
    }

    res.send(`
      <html>
      <head>
        <title>Upload License - ${booking.listingTitle}</title>
        <style>
          body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
          .form-group { margin-bottom: 20px; }
          label { display: block; margin-bottom: 5px; font-weight: bold; }
          input[type="file"] { width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
          button { background: #007bff; color: white; padding: 12px 24px; border: none; border-radius: 4px; cursor: pointer; width: 100%; font-size: 16px; }
          button:hover { background: #0056b3; }
          .booking-info { background: #f8f9fa; padding: 15px; border-radius: 4px; margin-bottom: 20px; }
          .status { color: #28a745; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>Upload Your Driver's License</h1>
        <div class="booking-info">
          <p><strong>Booking:</strong> ${booking.listingTitle}</p>
          <p><strong>Rental Date:</strong> ${booking.rentalDate}</p>
          <p><strong>Duration:</strong> ${booking.duration} days</p>
        </div>

        <form id="licenseForm" enctype="multipart/form-data">
          <div class="form-group">
            <label>Front of License</label>
            <input type="file" id="licenseFront" accept="image/*" required />
          </div>
          <div class="form-group">
            <label>Back of License</label>
            <input type="file" id="licenseBack" accept="image/*" required />
          </div>
          <button type="submit">Submit License for Review</button>
        </form>

        <div id="statusMessage" style="margin-top: 20px; display: none;">
          <p class="status">Your license has been submitted and is under review. You will be notified once approved.</p>
        </div>

        <script>
          document.getElementById('licenseForm').addEventListener('submit', async (e) => {
            e.preventDefault();

            const frontFile = document.getElementById('licenseFront').files[0];
            const backFile = document.getElementById('licenseBack').files[0];

            if (!frontFile || !backFile) {
              alert('Please select both front and back license images.');
              return;
            }

            const formData = new FormData();
            formData.append('licenseFront', frontFile);
            formData.append('licenseBack', backFile);
            formData.append('token', '${req.params.token}');

            try {
              const response = await fetch('/api/license-upload', {
                method: 'POST',
                body: formData
              });

              if (response.ok) {
                document.getElementById('licenseForm').style.display = 'none';
                document.getElementById('statusMessage').style.display = 'block';
              } else {
                alert('Upload failed. Please try again.');
              }
            } catch (error) {
              alert('Upload failed. Please try again.');
            }
          });
        </script>
      </body>
      </html>
    `);
  } catch (error) {
    console.error('GET /license-upload/:token error:', error);
    res.status(500).send('Server error');
  }
});

// ============================================
// LICENSE UPLOAD ENDPOINT
// ============================================

app.post('/api/license-upload', upload.fields([
  { name: 'licenseFront', maxCount: 1 },
  { name: 'licenseBack', maxCount: 1 }
]), async (req, res) => {
  try {
    const { token } = req.body;
    const bookings = await readJson(BOOKINGS_FILE);
    const bookingIndex = bookings.findIndex(b => b.licenseToken === token && b.status === 'license_pending');

    if (bookingIndex === -1) {
      return res.status(404).json({ error: 'Invalid token or booking not found' });
    }

    const booking = bookings[bookingIndex];
    const documents = await readJson(DOCUMENTS_FILE);

    // Save front license
    if (req.files.licenseFront && req.files.licenseFront[0]) {
      const frontDoc = {
        id: 'doc-' + Date.now() + '-front',
        filename: req.files.licenseFront[0].originalname,
        path: req.files.licenseFront[0].path,
        url: `/uploads/${req.files.licenseFront[0].filename}`,
        uploadedBy: booking.clientEmail,
        bookingId: booking.id,
        type: 'License Front',
        uploadedAt: new Date().toISOString()
      };
      documents.push(frontDoc);
      booking.documents.push(frontDoc.id);
    }

    // Save back license
    if (req.files.licenseBack && req.files.licenseBack[0]) {
      const backDoc = {
        id: 'doc-' + Date.now() + '-back',
        filename: req.files.licenseBack[0].originalname,
        path: req.files.licenseBack[0].path,
        url: `/uploads/${req.files.licenseBack[0].filename}`,
        uploadedBy: booking.clientEmail,
        bookingId: booking.id,
        type: 'License Back',
        uploadedAt: new Date().toISOString()
      };
      documents.push(backDoc);
      booking.documents.push(backDoc.id);
    }

    // Update booking status
    booking.status = 'license_review';
    booking.timeline.push({
      timestamp: new Date().toISOString(),
      action: 'license_submitted',
      description: 'Client uploaded license for review'
    });

    await writeJson(DOCUMENTS_FILE, documents);
    await writeJson(BOOKINGS_FILE, bookings);
    io.emit('bookingsUpdated');

    res.json({ success: true });
  } catch (error) {
    console.error('POST /api/license-upload error:', error);
    res.status(500).json({ error: 'Unable to upload license' });
  }
});

async function startServerWithFallback(startPort = 3000, maxAttempts = 10) {
  let port = Number(startPort) || 3000;
  for (let i = 0; i < maxAttempts; i++) {
    try {
      await new Promise((resolve, reject) => {
        const onError = (err) => {
          server.removeListener('listening', onListen);
          reject(err);
        };
        const onListen = () => {
          server.removeListener('error', onError);
          resolve();
        };
        server.once('error', onError);
        server.once('listening', onListen);
        server.listen(port);
      });
      console.log(`Backend server running at http://localhost:${port}`);
      return;
    } catch (err) {
      if (err && err.code === 'EADDRINUSE') {
        console.warn(`Port ${port} in use, trying ${port + 1}...`);
        port++;
        // ensure server is closed before next attempt
        try { server.close(); } catch (e) { /* ignore */ }
        continue;
      }
      console.error('Failed to start server:', err);
      process.exit(1);
    }
  }
  console.error('Unable to find a free port after', maxAttempts, 'attempts');
  process.exit(1);
}

ensureDataFiles()
  .then(() => startServerWithFallback(PORT, 10))
  .catch((err) => {
    console.error('Failed to initialize data files', err);
    process.exit(1);
  });
