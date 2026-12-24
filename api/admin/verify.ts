import { handleAdminVerify, sendJson, type AdminRequest } from '../_adminAuth';
import type { ServerResponse } from 'node:http';

export default async function handler(req: AdminRequest, res: ServerResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  await handleAdminVerify(req, res);
}
