import { handleAdminStatus, sendJson } from '../_adminAuth.js';

/**
 * @param {import('node:http').IncomingMessage & { body?: unknown; ip?: string }} req
 * @param {import('node:http').ServerResponse} res
 */
export default function handler(req, res) {
  try {
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      sendJson(res, 405, { error: 'Method not allowed.' });
      return;
    }
    handleAdminStatus(req, res);
  } catch (err) {
    console.error('admin/status error:', err);
    sendJson(res, 500, { error: 'Internal server error checking admin status.' });
  }
}
