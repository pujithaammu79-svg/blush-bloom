import { handleAdminVerify, sendJson } from '../_adminAuth.js';

/**
 * @param {import('node:http').IncomingMessage & { body?: unknown; ip?: string }} req
 * @param {import('node:http').ServerResponse} res
 */
export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'Method not allowed.' });
      return;
    }
    await handleAdminVerify(req, res);
  } catch (err) {
    console.error('admin/verify error:', err);
    sendJson(res, 500, { error: 'Internal server error verifying admin password.' });
  }
}
