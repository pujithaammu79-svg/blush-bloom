export interface AdminGateStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unset';
  unlocked: boolean;
}

const BASE_HEADERS = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'fetch',
};

function isJsonResponse(res: Response): boolean {
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json');
}

export async function fetchAdminGateStatus(): Promise<AdminGateStatus> {
  const res = await fetch('/api/admin/status', {
    method: 'GET',
    credentials: 'include',
    headers: { 'X-Requested-With': 'fetch' },
  });
  if (!res.ok || !isJsonResponse(res)) {
    throw new Error(
      'Unable to reach the admin authentication API. If you deployed on Vercel, make sure the latest commit is deployed.'
    );
  }
  return (await res.json()) as AdminGateStatus;
}

export async function setupAdminPassword(
  password: string
): Promise<{ unlocked: boolean; mode: string }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    credentials: 'include',
    headers: BASE_HEADERS,
    body: JSON.stringify({ password }),
  });
  if (!isJsonResponse(res)) {
    throw new Error(
      'Admin authentication API returned an unexpected response. Please redeploy on Vercel.'
    );
  }
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    unlocked?: boolean;
    mode?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || 'Could not set admin password.');
  }
  return { unlocked: Boolean(data.unlocked), mode: data.mode || 'claimed' };
}

export async function verifyAdminPassword(password: string): Promise<{ unlocked: boolean }> {
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    credentials: 'include',
    headers: BASE_HEADERS,
    body: JSON.stringify({ password }),
  });
  if (!isJsonResponse(res)) {
    throw new Error(
      'Admin authentication API returned an unexpected response. Please redeploy on Vercel.'
    );
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string; unlocked?: boolean };
  if (!res.ok) {
    throw new Error(data.error || `Verification failed (${res.status}).`);
  }
  return { unlocked: Boolean(data.unlocked) };
}

export async function logoutAdminGate(): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'include',
    headers: BASE_HEADERS,
  }).catch(() => {});
}
