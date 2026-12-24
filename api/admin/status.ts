import { handleAdminStatus, sendJson, type AdminRequest } from '../_adminAuth';
import type { ServerResponse } from 'node:http';

export default function handler(req: AdminRequest, res: ServerResponse): void {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }
  handleAdminStatus(req, res);
}
