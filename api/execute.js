/**
 * SFMC Journey Builder — Execute handler.
 *
 * Called for each contact that reaches the Clerk SMS activity
 * in an active Journey. Extracts the resolved inArguments
 * (phone, body, sender) and POSTs to the Clerk.chat API.
 *
 * Clerk API: POST https://web-api.clerk.chat/public/messages
 * Docs:      https://docs.clerk.chat/api-reference/messages/send-a-message
 */
module.exports = async function handler(req, res) {
  /* ── Handle CORS preflight ─────────────────────────────── */
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    /* ── 1. Extract inArguments from the SFMC payload ────── */
    const { inArguments } = req.body || {};

    if (!inArguments || !inArguments.length) {
      console.error('[execute] No inArguments received:', JSON.stringify(req.body));
      return res.status(200).json({ status: 'error', message: 'No inArguments' });
    }

    // SFMC sends inArguments as an array of objects.
    // Merge all objects into one for easy access.
    const args = Object.assign({}, ...inArguments);

    const phone  = args.phone;
    const body   = args.body;
    const sender = args.sender || process.env.CLERK_SENDER;
    const apiKey = process.env.CLERK_API_KEY;

    if (!apiKey) {
      console.error('[execute] CLERK_API_KEY environment variable is not set');
      return res.status(200).json({ status: 'error', message: 'Missing API key' });
    }

    if (!phone || !body) {
      console.error('[execute] Missing required fields:', { phone, body, sender });
      return res.status(200).json({ status: 'error', message: 'Missing phone or body' });
    }

    console.log(`[execute] Sending SMS to ${phone} from ${sender}`);

    /* ── 2. Call the Clerk.chat Send Message API ─────────── */
    const clerkResponse = await fetch('https://web-api.clerk.chat/public/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apiKey': apiKey,
      },
      body: JSON.stringify({
        sender:    sender,
        recipients: [phone],
        body:      body,
        mediaUrls: [],
      }),
    });

    const clerkData = await clerkResponse.json();

    if (!clerkResponse.ok) {
      console.error('[execute] Clerk API error:', clerkResponse.status, JSON.stringify(clerkData));
      // Return 200 to SFMC so the contact continues through the journey.
      // The error is logged server-side for investigation.
      return res.status(200).json({
        status: 'error',
        clerkStatus: clerkResponse.status,
        detail: clerkData,
      });
    }

    console.log('[execute] SMS sent successfully. Message ID:', clerkData?.data?.id);
    return res.status(200).json({ status: 'ok', messageId: clerkData?.data?.id });

  } catch (error) {
    console.error('[execute] Unexpected error:', error.message);
    // Return 200 so SFMC doesn't retry or error the contact.
    return res.status(200).json({ status: 'error', message: error.message });
  }
};
