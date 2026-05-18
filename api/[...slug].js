const express = require('express');
const serverless = require('serverless-http');

const app = express();
app.use(express.json());

// In-memory data stores (reset on deployment/cold start)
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
  }
];

let jobs = [];

let users = [
  { id: 'user-admin', name: 'Admin', email: 'admin@autoclub.com', password: 'admin123', role: 'admin' },
  { id: 'user-ops', name: 'Operations', email: 'ops@autoclub.com', password: 'ops123', role: 'admin' }
];


function sanitizeUser(user) {
  if (!user) return null;
  const { password, ...safeUser } = user;
  return safeUser;
}

const router = express.Router();

// Listings
router.get('/listings', (req, res) => {
  try {
    console.log('GET /listings', { count: listings.length });
    res.json(listings);
  } catch (error) {
    console.error('GET /listings error:', error);
    res.status(500).json({ error: 'Unable to load listings' });
  }
});

router.post('/listings', (req, res) => {
  try {
    const listing = { id: 'listing-' + Date.now(), ...req.body };
    listings.unshift(listing);
    console.log('POST /listings', { id: listing.id });
    res.status(201).json(listing);
  } catch (error) {
    console.error('POST /listings error:', error);
    res.status(500).json({ error: 'Unable to add listing' });
  }
});

router.put('/listings/:id', (req, res) => {
  try {
    const index = listings.findIndex(item => item.id === req.params.id);
    if (index === -1) {
      console.log('PUT /listings/:id not found', { id: req.params.id });
      return res.status(404).json({ error: 'Listing not found' });
    }
    listings[index] = { ...listings[index], ...req.body };
    console.log('PUT /listings/:id', { id: req.params.id });
    res.json(listings[index]);
  } catch (error) {
    console.error('PUT /listings/:id error:', error);
    res.status(500).json({ error: 'Unable to update listing' });
  }
});

router.delete('/listings/:id', (req, res) => {
  try {
    const before = listings.length;
    listings = listings.filter(item => item.id !== req.params.id);
    console.log('DELETE /listings/:id', { id: req.params.id, removed: before !== listings.length });
    res.status(204).send();
  } catch (error) {
    console.error('DELETE /listings/:id error:', error);
    res.status(500).json({ error: 'Unable to delete listing' });
  }
});

// Jobs
router.get('/jobs', (req, res) => {
  try {
    console.log('GET /jobs', { count: jobs.length });
    res.json(jobs);
  } catch (error) {
    console.error('GET /jobs error:', error);
    res.status(500).json({ error: 'Unable to load jobs' });
  }
});

router.post('/jobs', (req, res) => {
  try {
    const job = { id: 'job-' + Date.now(), acceptedBy: null, ...req.body };
    jobs.unshift(job);
    console.log('POST /jobs', { id: job.id });
    res.status(201).json(job);
  } catch (error) {
    console.error('POST /jobs error:', error);
    res.status(500).json({ error: 'Unable to create job' });
  }
});

router.put('/jobs/:id/accept', (req, res) => {
  try {
    const job = jobs.find(item => item.id === req.params.id);
    if (!job) {
      console.log('PUT /jobs/:id/accept not found', { id: req.params.id });
      return res.status(404).json({ error: 'Job not found' });
    }
    job.acceptedBy = req.body.acceptedBy || job.acceptedBy;
    console.log('PUT /jobs/:id/accept', { id: req.params.id, acceptedBy: job.acceptedBy });
    res.json(job);
  } catch (error) {
    console.error('PUT /jobs/:id/accept error:', error);
    res.status(500).json({ error: 'Unable to accept job' });
  }
});

router.delete('/jobs/:id', (req, res) => {
  try {
    const before = jobs.length;
    jobs = jobs.filter(item => item.id !== req.params.id);
    console.log('DELETE /jobs/:id', { id: req.params.id, removed: before !== jobs.length });
    res.status(204).send();
  } catch (error) {
    console.error('DELETE /jobs/:id error:', error);
    res.status(500).json({ error: 'Unable to delete job' });
  }
});

// Auth - Signup
router.post('/signup', (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password || !role) {
      console.log('POST /signup validation failed', { name: !!name, email: !!email, password: !!password, role: !!role });
      return res.status(400).json({ error: 'Missing required signup fields' });
    }

    if (users.find(u => u.email.toLowerCase() === email.toLowerCase())) {
      console.log('POST /signup email exists', { email });
      return res.status(400).json({ error: 'Email already in use' });
    }

    const user = { id: 'user-' + Date.now(), name, email, password, role };
    users.push(user);
    console.log('POST /signup', { id: user.id, email: user.email });
    res.status(201).json(sanitizeUser(user));
  } catch (error) {
    console.error('POST /signup error:', error);
    res.status(500).json({ error: 'Unable to create account' });
  }
});

// Auth - Login
router.post('/login', (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      console.log('POST /login validation failed');
      return res.status(400).json({ error: 'Missing credentials' });
    }

    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user || user.password !== password) {
      console.log('POST /login failed', { email, found: !!user });
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    console.log('POST /login success', { id: user.id, email: user.email });
    res.json(sanitizeUser(user));
  } catch (error) {
    console.error('POST /login error:', error);
    res.status(500).json({ error: 'Unable to sign in' });
  }
});

// Users
router.get('/users/:id', (req, res) => {
  try {
    const user = users.find(u => u.id === req.params.id);
    if (!user) {
      console.log('GET /users/:id not found', { id: req.params.id });
      return res.status(404).json({ error: 'User not found' });
    }
    console.log('GET /users/:id', { id: req.params.id });
    res.json(sanitizeUser(user));
  } catch (error) {
    console.error('GET /users/:id error:', error);
    res.status(500).json({ error: 'Unable to load user' });
  }
});

router.put('/users/:id', (req, res) => {
  try {
    const index = users.findIndex(u => u.id === req.params.id);
    if (index === -1) {
      console.log('PUT /users/:id not found', { id: req.params.id });
      return res.status(404).json({ error: 'User not found' });
    }

    users[index] = { ...users[index], ...req.body };
    console.log('PUT /users/:id', { id: req.params.id });
    res.json(sanitizeUser(users[index]));
  } catch (error) {
    console.error('PUT /users/:id error:', error);
    res.status(500).json({ error: 'Unable to update user' });
  }
});

router.post('/users', (req, res) => {
  try {
    const { id, name, email, password, role } = req.body;
    if (!id || !name || !email || !role) {
      console.log('POST /users validation failed');
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (users.find(u => u.id === id || u.email.toLowerCase() === email.toLowerCase())) {
      console.log('POST /users user exists', { id, email });
      return res.status(400).json({ error: 'User already exists' });
    }

    const user = { id, name, email, password: password || '', role };
    users.push(user);
    console.log('POST /users', { id: user.id, email: user.email });
    res.status(201).json(sanitizeUser(user));
  } catch (error) {
    console.error('POST /users error:', error);
    res.status(500).json({ error: 'Unable to create user' });
  }
});

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
router.use((req, res) => {
  console.log('404 Not Found', { method: req.method, path: req.path });
  res.status(404).json({ error: 'API route not found' });
});

app.use('/api', router);

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  res.status(500).json({ error: 'Internal server error', message: err?.message });
});

console.log('API handler loaded successfully');

module.exports = serverless(app);
