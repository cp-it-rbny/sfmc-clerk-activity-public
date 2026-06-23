/**
 * test-execute.js
 * Standalone Node.js script to run and test the Vercel serverless function
 * api/execute.js locally using the configured API credentials in .env.
 */

const fs = require('fs');
const path = require('path');
const handler = require('./api/execute');

// 1. Manually parse and load the .env file in the directory
function loadEnv() {
  try {
    const envPath = path.resolve(__dirname, '.env');
    if (fs.existsSync(envPath)) {
      console.log('Loading env variables from:', envPath);
      const envContent = fs.readFileSync(envPath, 'utf8');
      envContent.split(/\r?\n/).forEach(line => {
        // Skip comments and empty lines
        if (line.trim().startsWith('#') || !line.trim()) return;
        
        const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
        if (match) {
          const key = match[1];
          let value = match[2] || '';
          // Strip quotes if they wrap the value
          if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
          if (value.startsWith("'") && value.endsWith("'")) value = value.slice(1, -1);
          process.env[key] = value.trim();
        }
      });
    } else {
      console.warn('No .env file found at:', envPath);
    }
  } catch (err) {
    console.error('Error loading .env file:', err.message);
  }
}

loadEnv();

// Verify credentials loaded
console.log('CLERK_API_KEY loaded:', process.env.CLERK_API_KEY ? 'YES (length: ' + process.env.CLERK_API_KEY.length + ')' : 'NO');
console.log('CLERK_SENDER loaded:', process.env.CLERK_SENDER || 'NO (will fallback)');

// 2. Build mock request and response objects
const mockReq = {
  method: 'POST',
  body: {
    inArguments: [
      {
        phone: '+15555555555', // Test phone number
        body: 'Hello! This is a local test of the Clerk SMS SFMC Custom Activity.',
        sender: process.env.CLERK_SENDER || '+1415456789'
      }
    ]
  }
};

const mockRes = {
  statusCode: 200,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(data) {
    console.log('\n--- Test Response JSON ---');
    console.log('Status Code:', this.statusCode);
    console.log('Payload:', JSON.stringify(data, null, 2));
    console.log('---------------------------\n');
    return this;
  },
  end() {
    console.log('\n--- Test Response Ended ---');
    console.log('Status Code:', this.statusCode);
    console.log('---------------------------\n');
    return this;
  }
};

// 3. Execute the function
console.log('\nStarting local execution test...');
handler(mockReq, mockRes)
  .then(() => {
    console.log('Execution finished.');
  })
  .catch(err => {
    console.error('Unhandled execution error:', err);
  });
