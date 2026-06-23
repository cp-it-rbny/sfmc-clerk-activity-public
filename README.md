# Salesforce Marketing Cloud Journey Builder Custom Activity for Clerk.chat

This repository contains a **Salesforce Marketing Cloud (SFMC) Journey Builder Custom Activity** that integrates with the **Clerk.chat** API to send automated SMS messages to contacts as they progress through journeys.

The integration is built to run as a serverless application on **Vercel** but includes a zero-dependency local mock server for development and testing.

---

## Features

- **Personalization**: Support for SFMC Journey data binding expressions (e.g. `{{Event.<DefinitionKey>.<Field>}}`) in message body, recipient phone, and sender fields.
- **Serverless Backend**: Optimized for Vercel Serverless Functions (`/api/execute.js` handles SFMC execution).
- **Custom UI**: An intuitive configuration modal that embeds inside the Journey Builder canvas.
- **Zero-Dependency Mock Server**: A lightweight Node.js HTTP server (`server.js`) for running and testing the activity locally.
- **CORS Support**: Configured to work seamlessly with SFMC’s iframe communication.

---

## Project Structure

```text
├── api/
│   ├── execute.js     # Processes SFMC journey events and calls Clerk.chat API
│   ├── publish.js     # SFMC lifecycle hook: Journey published
│   ├── save.js        # SFMC lifecycle hook: Journey saved
│   ├── stop.js        # SFMC lifecycle hook: Journey stopped
│   └── validate.js    # SFMC lifecycle hook: Journey validated
├── public/
│   ├── css/
│   │   └── style.css  # Configuration UI styling
│   ├── images/
│   │   └── icon.svg   # Custom Activity icon shown in SFMC canvas
│   ├── config.json    # SFMC Custom Activity metadata and endpoint config
│   ├── customActivity.js # Postmonger events bridging SFMC and the UI
│   ├── index.html     # Custom Activity configuration UI
│   └── postmonger.js  # Salesforce Postmonger SDK
├── .env.example       # Example environment variables
├── .gitignore         # Git ignore patterns
├── package.json       # Node package configuration
├── server.js          # Local development mock server
├── test-execute.js    # Standalone script to test api/execute.js locally
└── vercel.json        # Vercel deployment configuration (CORS headers)
```

---

## Setup & Deployment Guide

### Prerequisites

1. **Clerk.chat API Credentials**: An active Clerk.chat API key and a registered sender phone number.
2. **Salesforce Marketing Cloud Account**: Admin or Developer privileges to create Installed Packages and register Custom Activities.
3. **Vercel Account**: For deploying the serverless application.

---

### Step 1: Deploy Backend & UI to Vercel

1. Clone or copy this repository.
2. Deploy the directory to Vercel. You can use the Vercel CLI:
   ```bash
   npm install -g vercel
   vercel
   ```
3. Set the following **Environment Variables** in your Vercel project dashboard:
   - `CLERK_API_KEY`: Your Clerk.chat API key.
   - `CLERK_SENDER`: Your default Clerk.chat phone number in E.164 format (e.g., `+1415456789`).
4. Note your Vercel deployment URL (e.g., `https://<your-app-domain>.vercel.app`).

---

### Step 2: Register the Custom Activity in SFMC

To make this activity available in Journey Builder, you must register it as an Installed Package:

1. In SFMC, navigate to **Setup** > **Platform Tools** > **Apps** > **Installed Packages**.
2. Click **New** in the top right. Name it (e.g., `Clerk SMS Activity`) and click **Save**.
3. Under **Components**, click **Add Component**.
4. Select **Journey Builder Activity** as the Component Type.
5. Configure the activity details:
   - **Name**: `Clerk SMS` (this name displays under the activity icon on the canvas).
   - **Description**: `Send SMS messages via Clerk.chat`
   - **Category**: `Message`
   - **Endpoint URL**: `https://<your-vercel-domain>.vercel.app/` (replace with your Vercel deployment URL).
6. Click **Save**.
7. SFMC will generate a **Unique Key** (e.g. `12345678-abcd-1234-abcd-1234567890ab`) for this activity component. Copy this key.

---

### Step 3: Update and Redeploy `config.json`

Now update your custom activity metadata to match the SFMC component details:

1. Open `public/config.json` in your local project workspace.
2. Replace all occurrences of `https://<your-app-domain>.vercel.app` with your actual Vercel deployment URL.
3. Replace all occurrences of `YOUR_CUSTOM_ACTIVITY_UNIQUE_KEY` with the **Unique Key** you copied from the SFMC Installed Package component in Step 2.
4. Redeploy the project to Vercel:
   ```bash
   vercel --prod
   ```

---

## Local Development & Testing

You can run and test this integration locally without deploying to Vercel.

### 1. Set Up Environment Variables
Copy `.env.example` to `.env` and fill in your Clerk.chat credentials:
```bash
cp .env.example .env
```

### 2. Start the Local Server
Run the local HTTP server:
```bash
npm run dev
```
or
```bash
node server.js
```
The server will start at `http://localhost:3000`. This mock server serves the static configuration page (`http://localhost:3000/index.html`) and forwards requests received on `/api/*` to the serverless handlers under `api/`.

### 3. Run Standalone Execution Test
To test the backend Clerk API integration locally with your configured credentials, run the testing script:
```bash
node test-execute.js
```
This script triggers `api/execute.js` with a mock SFMC Journey payload. Check the console logs and your Clerk.chat dashboard to verify that the message was sent successfully.

---

## How it Works in Journey Builder

Once registered and deployed:

1. **Add to Journey**: Open a Journey in Journey Builder. You will see **Clerk SMS** under the **Messages** activities on the left pane. Drag it onto the canvas.
2. **Configure**: Click the activity to open the configuration modal.
   - **Sender Number**: Optional. Enter an E.164 format Clerk sender number. If left blank, the API uses your default configured sender (`CLERK_SENDER`).
   - **Recipient Phone Field**: Provide the data binding syntax referencing the contact record. For example: `{{Event.DE-Definition-Key.PhoneNumber}}`.
   - **Message Body**: Enter the text message. You can personalize the text using data binding expressions like `Hi {{Event.DE-Definition-Key.FirstName}}, your appointment is at {{Event.DE-Definition-Key.Time}}`.
3. **Save & Publish**: Click **Done** on the custom activity pane, then save and publish your Journey.
4. **Execution**: When a contact reaches the activity in the journey, SFMC calls `api/execute.js` with the contact's evaluation payload. The endpoint extracts the details and fires them to the Clerk.chat API.

---

## License

MIT License. See [LICENSE](LICENSE) for more details.
