/**
 * SFMC Journey Builder — Validate lifecycle handler.
 * Called when a marketer validates the Journey before publishing.
 */
module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  console.log('[/api/validate] Journey validated');
  return res.status(200).json({ status: 'ok' });
};
