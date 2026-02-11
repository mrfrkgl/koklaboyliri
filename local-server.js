const express = require('express');
const cors = require('cors');
const path = require('path');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import API handlers
const optimizeHandler = require('./api/optimize-prompt');
const generateHandler = require('./api/generate-image');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' })); // Increase limit for base64 images
app.use(express.static(path.join(__dirname))); // Serve static files from root

// Mock Vercel Request/Response for handlers
const createVercelReqRes = (req, res) => {
    // Vercel handlers expect (req, res) where req.body is already parsed
    // and res has certain methods. Express provides most, but we ensure compatibility.
    return {
        req: req,
        res: res
    };
};

// API Routes
app.post('/api/optimize-prompt', async (req, res) => {
    console.log('⚡ API Call: /api/optimize-prompt');
    await optimizeHandler(req, res);
});

app.post('/api/generate-image', async (req, res) => {
    console.log('⚡ API Call: /api/generate-image');
    await generateHandler(req, res);
});

// Fallback for SPA (if needed, but here we just serve index.html)
app.use((req, res) => {
    // If it's an API request that wasn't handled (404 for API)
    if (req.path.startsWith('/api')) {
        return res.status(404).json({ error: 'API route not found' });
    }

    // For other GET requests, serve the index.html
    if (req.method === 'GET') {
        res.sendFile(path.join(__dirname, 'index.html'));
    } else {
        res.status(404).end();
    }
});

// Start Server
app.listen(PORT, () => {
    console.log(`
🚀 Server running at http://localhost:${PORT}
   
   - Static files served from: ${__dirname}
   - API endpoints active:
     * POST /api/optimize-prompt
     * POST /api/generate-image

💡 Open http://localhost:${PORT} in your browser to test the app.
`);
});
