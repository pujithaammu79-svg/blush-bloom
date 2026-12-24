import { handleAdminLogout, sendJson, type AdminRequest } from '../_adminAuth';
import type { ServerResponse } from 'node:http';

export default function handler(req: AdminRequest, res: ServerResponse): void {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  handleAdminLogout(req, res);
}
