const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const cors = require('cors');
const session = require('express-session');
const FileStore = require('session-file-store')(session);

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

// Session setup
app.use(session({
    store: new FileStore({ path: './sessions', retries: 0 }),
    secret: process.env.SESSION_SECRET || 'local-development-only-change-this-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// File paths
const DATA_DIR = path.join(__dirname, 'data');
const CUSTOMER_FILE = path.join(DATA_DIR, 'customer.json');
const WORKER_FILE = path.join(DATA_DIR, 'worker.json');
const JOBS_FILE = path.join(DATA_DIR, 'jobs.json');

// Initialize JSON files
async function initializeFiles() {
    try {
        await fs.access(DATA_DIR).catch(() => fs.mkdir(DATA_DIR));
        await fs.access(CUSTOMER_FILE).catch(() => fs.writeFile(CUSTOMER_FILE, JSON.stringify([])));
        await fs.access(WORKER_FILE).catch(() => fs.writeFile(WORKER_FILE, JSON.stringify([])));
        await fs.access(JOBS_FILE).catch(() => fs.writeFile(JOBS_FILE, JSON.stringify([])));
    } catch (error) {
        console.error('Error initializing files:', error);
    }
}
initializeFiles();

// Helper functions
async function readJsonFile(filePath) {
    try {
        const data = await fs.readFile(filePath, 'utf8');
        return JSON.parse(data);
    } catch (error) {
        console.error(`Error reading ${filePath}:`, error);
        throw error;
    }
}

async function writeJsonFile(filePath, data) {
    try {
        await fs.writeFile(filePath, JSON.stringify(data, null, 2));
    } catch (error) {
        console.error(`Error writing ${filePath}:`, error);
        throw error;
    }
}

function generateId(data) {
    return data.length > 0 ? Math.max(...data.map(item => item.id)) + 1 : 1;
}

async function validateUnique(phoneNumber, email, excludeId = null) {
    const customers = await readJsonFile(CUSTOMER_FILE);
    const workers = await readJsonFile(WORKER_FILE);
    const allUsers = [...customers, ...workers];
    return !allUsers.some(user => 
        (user.phoneNumber === phoneNumber || user.email === email) && user.id !== excludeId
    );
}

// Middleware to check session
function checkSession(req, res, next) {
    if (!req.session.user) {
        return res.status(401).json({ error: 'Not authenticated' });
    }
    next();
}

// API Endpoints

// Check session
app.get('/api/session', (req, res) => {
    if (req.session.user) {
        res.status(200).json({ id: req.session.user.id, role: req.session.user.role });
    } else {
        res.status(401).json({ error: 'Not authenticated' });
    }
});

// Get Workers by Work Type
app.get('/api/workers/:workType', checkSession, async (req, res) => {
    try {
        const { workType } = req.params;
        const workplace = req.query.workplace ? decodeURIComponent(req.query.workplace).toLowerCase() : null;
        if (req.session.user.role !== 'customer') {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        const workers = await readJsonFile(WORKER_FILE);
        let filteredWorkers = workers
            .filter(w => w.workField && w.workField.toLowerCase() === workType.toLowerCase());
        if (workplace) {
            filteredWorkers = filteredWorkers.filter(w => w.address && w.address.toLowerCase() === workplace);
        }
        filteredWorkers = filteredWorkers.map(w => ({
            id: w.id,
            fullName: w.fullName,
            workField: w.workField,
            address: w.address
        }));
        res.status(200).json(filteredWorkers);
    } catch (error) {
        console.error('Get workers error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Accepted Connections
app.get('/api/connections/:userId/:role', checkSession, async (req, res) => {
    try {
        const { userId, role } = req.params;
        if (!req.session.user || req.session.user.id !== parseInt(userId) || req.session.user.role !== role) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const jobs = await readJsonFile(JOBS_FILE);
        const customers = await readJsonFile(CUSTOMER_FILE);
        const workers = await readJsonFile(WORKER_FILE);

        let connections = [];
        if (role === 'customer') {
            const customerJobs = jobs.filter(j => j.customerId === parseInt(userId) && j.status === 'accepted');
            connections = customerJobs.map(job => {
                const worker = workers.find(w => w.id === job.workerId);
                return {
                    id: job.id,
                    workType: job.workType,
                    name: worker?.fullName || 'Unknown',
                    phoneNumber: worker?.phoneNumber || 'N/A',
                    email: worker?.email || 'N/A',
                    workField: worker?.workField || 'N/A'
                };
            });
        } else {
            const workerJobs = jobs.filter(j => j.workerId === parseInt(userId) && j.status === 'accepted');
            connections = workerJobs.map(job => {
                const customer = customers.find(c => c.id === job.customerId);
                return {
                    id: job.id,
                    workType: job.workType,
                    name: customer?.fullName || 'Unknown',
                    phoneNumber: customer?.phoneNumber || 'N/A',
                    email: customer?.email || 'N/A'
                };
            });
        }

        res.status(200).json(connections);
    } catch (error) {
        console.error('Get connections error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Signup
app.post('/api/signup', async (req, res) => {
    try {
        const { fullName, phoneNumber, aadharNumber, email, role, passcode, workField, address } = req.body;

        // Validation
        if (!fullName || !phoneNumber || !aadharNumber || !email || !role || !passcode) {
            return res.status(400).json({ error: 'All required fields must be provided' });
        }

        if (!/^\d{4}$/.test(passcode)) {
            return res.status(400).json({ error: 'Passcode must be exactly 4 digits' });
        }

        if (!/^\d{10}$/.test(phoneNumber)) {
            return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });
        }

        if (!/^\d{12}$/.test(aadharNumber)) {
            return res.status(400).json({ error: 'Aadhar number must be exactly 12 digits' });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ error: 'Invalid email address' });
        }

        if (role === 'worker' && (!workField || !address)) {
            return res.status(400).json({ error: 'Work field and workplace are required for workers' });
        }

        if (!(await validateUnique(phoneNumber, email))) {
            return res.status(400).json({ error: 'Phone number or email already exists' });
        }

        const userData = {
            id: 0,
            fullName,
            phoneNumber,
            aadharNumber,
            email,
            passcode,
            address: address || '',
            ...(role === 'worker' && { workField })
        };

        const filePath = role === 'customer' ? CUSTOMER_FILE : WORKER_FILE;
        const users = await readJsonFile(filePath);
        userData.id = generateId(users);
        users.push(userData);
        await writeJsonFile(filePath, users);

        res.status(201).json({ message: 'Signup successful' });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Login
app.post('/api/login', async (req, res) => {
    try {
        const { phoneNumber, passcode, role } = req.body;

        if (!phoneNumber || !passcode || !role) {
            return res.status(400).json({ error: 'Phone number, passcode, and role are required' });
        }

        const filePath = role === 'customer' ? CUSTOMER_FILE : WORKER_FILE;
        const users = await readJsonFile(filePath);

        const user = users.find(u => 
            u.phoneNumber.trim() === phoneNumber.trim() && 
            u.passcode.trim() === passcode.trim()
        );

        if (!user) {
            return res.status(401).json({ error: 'Invalid phone number or passcode' });
        }

        req.session.user = { id: user.id, role };

        res.status(200).json({ message: 'Login successful', role, id: user.id });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Logout
app.post('/api/logout', (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error('Logout error:', err);
            return res.status(500).json({ error: 'Server error' });
        }
        res.status(200).json({ message: 'Logged out successfully' });
    });
});

// Get Profile
app.get('/api/profile/:id/:role', checkSession, async (req, res) => {
    try {
        const { id, role } = req.params;

        if (!req.session.user || req.session.user.id !== parseInt(id) || req.session.user.role !== role) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const filePath = role === 'customer' ? CUSTOMER_FILE : WORKER_FILE;
        const users = await readJsonFile(filePath);
        const user = users.find(u => u.id === parseInt(id));

        if (!user) {
            return res.status(404).json({ error: 'User not found' });
        }

        const profileData = {
            fullName: user.fullName || '',
            phoneNumber: user.phoneNumber || '',
            aadharNumber: user.aadharNumber || '',
            email: user.email || '',
            address: user.address || '',
            passcode: user.passcode || '',
            ...(role === 'worker' && { workField: user.workField || '' })
        };

        res.status(200).json(profileData);
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Update Profile
app.put('/api/profile', checkSession, async (req, res) => {
    try {
        const { id, role, fullName, email, aadharNumber, phoneNumber, address, workField, passcode } = req.body;

        if (!req.session.user || req.session.user.id !== id || req.session.user.role !== role) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        if (!id || !role || !fullName || !email || !aadharNumber || !phoneNumber || !passcode) {
            return res.status(400).json({ error: 'All required fields must be provided' });
        }

        if (!/^\d{10}$/.test(phoneNumber)) {
            return res.status(400).json({ error: 'Phone number must be exactly 10 digits' });
        }

        if (!/^\d{12}$/.test(aadharNumber)) {
            return res.status(400).json({ error: 'Aadhar number must be exactly 12 digits' });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).json({ error: 'Invalid email address' });
        }

        if (role === 'worker' && !workField) {
            return res.status(400).json({ error: 'Work field is required for workers' });
        }

        if (!/^\d{4}$/.test(passcode)) {
            return res.status(400).json({ error: 'Passcode must be exactly 4 digits' });
        }

        if (!(await validateUnique(phoneNumber, email, id))) {
            return res.status(400).json({ error: 'Phone number or email already exists' });
        }

        const filePath = role === 'customer' ? CUSTOMER_FILE : WORKER_FILE;
        const users = await readJsonFile(filePath);
        const userIndex = users.findIndex(u => u.id === id);

        if (userIndex === -1) {
            return res.status(404).json({ error: 'User not found' });
        }

        users[userIndex] = {
            ...users[userIndex],
            fullName,
            email,
            aadharNumber,
            phoneNumber,
            address: address || users[userIndex].address,
            passcode,
            ...(role === 'worker' && { workField })
        };

        await writeJsonFile(filePath, users);
        res.status(200).json({ message: 'Profile updated successfully' });
    } catch (error) {
        console.error('Profile update error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Delete Profile
app.delete('/api/profile/:id/:role', checkSession, async (req, res) => {
    try {
        const { id, role } = req.params;

        if (!req.session.user || req.session.user.id !== parseInt(id) || req.session.user.role !== role) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const filePath = role === 'customer' ? CUSTOMER_FILE : WORKER_FILE;
        const users = await readJsonFile(filePath);
        const userIndex = users.findIndex(u => u.id === parseInt(id));

        if (userIndex === -1) {
            return res.status(404).json({ error: 'User not found' });
        }

        users.splice(userIndex, 1);
        await writeJsonFile(filePath, users);
        req.session.destroy();
        res.status(200).json({ message: 'Account deleted successfully' });
    } catch (error) {
        console.error('Delete profile error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Create Connection Request
app.post('/api/jobs', checkSession, async (req, res) => {
    try {
        const { customerId, workerId, workType, workplace } = req.body;

        if (!req.session.user || req.session.user.id !== customerId || req.session.user.role !== 'customer') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        if (!customerId || !workerId || !workType || !workplace) {
            return res.status(400).json({ error: 'Customer ID, worker ID, work type, and workplace are required' });
        }

        const jobs = await readJsonFile(JOBS_FILE);
        const customers = await readJsonFile(CUSTOMER_FILE);
        const workers = await readJsonFile(WORKER_FILE);

        const customer = customers.find(c => c.id === customerId);
        const worker = workers.find(w => w.id === workerId);

        if (!customer || !worker) {
            return res.status(404).json({ error: 'Customer or worker not found' });
        }

        const existingJob = jobs.find(j => j.customerId === customerId && j.workerId === workerId && j.status === 'pending');

        if (existingJob) {
            return res.status(400).json({ error: 'Connection request already exists' });
        }

        const job = {
            id: generateId(jobs),
            customerId,
            workerId,
            workType,
            workplace,
            status: 'pending',
            customerName: customer.fullName,
            workerName: worker.fullName,
            createdAt: new Date().toISOString()
        };

        jobs.push(job);
        await writeJsonFile(JOBS_FILE, jobs);
        res.status(201).json({ message: 'Connection request created' });
    } catch (error) {
        console.error('Job creation error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Connection Requests for Worker
app.get('/api/jobs/worker/:workerId', checkSession, async (req, res) => {
    try {
        const { workerId } = req.params;

        if (!req.session.user || req.session.user.id !== parseInt(workerId) || req.session.user.role !== 'worker') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const jobs = await readJsonFile(JOBS_FILE);
        const workerJobs = jobs.filter(j => j.workerId === parseInt(workerId) && j.status === 'pending');

        res.status(200).json(workerJobs);
    } catch (error) {
        console.error('Get jobs error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Accept/Decline Connection Request
app.put('/api/jobs/:jobId', checkSession, async (req, res) => {
    try {
        const { jobId } = req.params;
        const { status } = req.body;

        if (!['accepted', 'declined'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const jobs = await readJsonFile(JOBS_FILE);
        const jobIndex = jobs.findIndex(j => j.id === parseInt(jobId));

        if (jobIndex === -1) {
            return res.status(404).json({ error: 'Job not found' });
        }

        if (req.session.user.id !== jobs[jobIndex].workerId || req.session.user.role !== 'worker') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        jobs[jobIndex].status = status;
        await writeJsonFile(JOBS_FILE, jobs);
        res.status(200).json({ message: `Connection request ${status}` });
    } catch (error) {
        console.error('Update job error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Get Pending Jobs for Customer
app.get('/api/jobs/customer/:customerId', checkSession, async (req, res) => {
    try {
        const { customerId } = req.params;

        if (!req.session.user || req.session.user.id !== parseInt(customerId) || req.session.user.role !== 'customer') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const jobs = await readJsonFile(JOBS_FILE);
        const customerJobs = jobs.filter(j => j.customerId === parseInt(customerId) && j.status === 'pending');

        res.status(200).json(customerJobs);
    } catch (error) {
        console.error('Get customer jobs error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Revoke Connection Request
app.delete('/api/jobs/:jobId', checkSession, async (req, res) => {
    try {
        const { jobId } = req.params;

        if (req.session.user.role !== 'customer') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const jobs = await readJsonFile(JOBS_FILE);
        const jobIndex = jobs.findIndex(j => j.id === parseInt(jobId));

        if (jobIndex === -1) {
            return res.status(404).json({ error: 'Job not found' });
        }

        if (jobs[jobIndex].customerId !== req.session.user.id) {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        if (jobs[jobIndex].status !== 'pending') {
            return res.status(400).json({ error: 'Only pending requests can be revoked' });
        }

        jobs.splice(jobIndex, 1);
        await writeJsonFile(JOBS_FILE, jobs);
        res.status(200).json({ message: 'Connection request revoked' });
    } catch (error) {
        console.error('Revoke job error:', error);
        res.status(500).json({ error: 'Server error' });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});