/**
 * SFMC Journey Builder — Publish lifecycle handler.
 * Called when a marketer publishes a Journey containing this activity.
 */
module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  console.log('[/api/publish] Journey published');
  return res.status(200).json({ status: 'ok' });
};
