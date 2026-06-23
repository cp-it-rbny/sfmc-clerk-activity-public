/**
 * SFMC Journey Builder — Save lifecycle handler.
 * Called when a marketer clicks "Save" on the Journey canvas.
 */
module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  console.log('[/api/save] Journey saved');
  return res.status(200).json({ status: 'ok' });
};
