/**
 * server.js
 * A zero-dependency local HTTP server to run the Clerk SMS custom activity UI
 * and mock/proxy its serverless API endpoints.
 *
 * Runs locally on http://localhost:3000.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

// 1. Load .env file manually (zero dependencies)
function loadEnv() {
  try {
    const envPath = path.resolve(__dirname, '.env');
    if (fs.existsSync(envPath)) {
      const envContent = fs.readFileSync(envPath, 'utf8');
      envContent.split(/\r?\n/).forEach(line => {
        if (line.trim().startsWith('#') || !line.trim()) return;
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
          const key = match[1];
          let value = match[2] || '';
          if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
          if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
          process.env[key] = value.trim();
        }
      });
      console.log('Environment variables loaded from .env');
    }
  } catch (err) {
    console.error('Warning: Failed to load .env file:', err.message);
  }
}

loadEnv();

const MIME_TYPES = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'application/javascript',
  '.svg': 'image/svg+xml',
  '.json': 'application/json'
};

const server = http.createServer((req, res) => {
  // CORS Setup
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, apiKey');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  let pathname = parsedUrl.pathname;

  // Serve static assets
  if (req.method === 'GET') {
    let filePath;
    if (pathname === '/' || pathname === '/index.html') {
      filePath = path.join(__dirname, 'public', 'index.html');
    } else {
      filePath = path.join(__dirname, 'public', pathname);
    }

    // Prevent directory traversal
    const publicDir = path.join(__dirname, 'public');
    if (!filePath.startsWith(publicDir)) {
      res.writeHead(403, { 'Content-Type': 'text/plain' });
      res.end('Forbidden');
      return;
    }

    if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
      console.log(`[GET] 200 - ${pathname}`);
    } else {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not Found');
      console.log(`[GET] 404 - ${pathname}`);
    }
    return;
  }

  // Route API requests to api/*.js handlers
  if (req.method === 'POST' && pathname.startsWith('/api/')) {
    const apiName = pathname.replace('/api/', '');
    const apiFilePath = path.join(__dirname, 'api', `${apiName}.js`);

    if (fs.existsSync(apiFilePath)) {
      let bodyData = '';
      req.on('data', chunk => {
        bodyData += chunk;
      });

      req.on('end', async () => {
        console.log(`[POST] Request received for ${pathname}`);
        try {
          const handler = require(apiFilePath);

          // Mock req/res objects compatible with Vercel API handler signature
          const mockReq = {
            method: 'POST',
            url: req.url,
            headers: req.headers,
            body: bodyData ? JSON.parse(bodyData) : {}
          };

          const mockRes = {
            status(code) {
              res.statusCode = code;
              return this;
            },
            json(data) {
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify(data));
              console.log(`[POST] Response sent for ${pathname} - Status: ${res.statusCode}`);
              return this;
            },
            end() {
              res.end();
              console.log(`[POST] Response ended for ${pathname} - Status: ${res.statusCode}`);
              return this;
            }
          };

          await handler(mockReq, mockRes);
        } catch (err) {
          console.error(`[POST] Error handling ${pathname}:`, err.message);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: 'Internal Server Error', message: err.message }));
        }
      });
    } else {
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Endpoint Not Found' }));
      console.log(`[POST] 404 - Endpoint not found: ${pathname}`);
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

server.listen(PORT, () => {
  console.log('==================================================');
  console.log(` Clerk SMS local server running at:`);
  console.log(` http://localhost:${PORT}`);
  console.log('==================================================');
});
