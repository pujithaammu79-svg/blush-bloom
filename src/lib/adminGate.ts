export interface AdminGateStatus {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unset';
  unlocked: boolean;
}

const BASE_HEADERS = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'fetch',
};

export async function fetchAdminGateStatus(): Promise<AdminGateStatus> {
  const res = await fetch('/api/admin/status', {
    method: 'GET',
    credentials: 'include',
    headers: { 'X-Requested-With': 'fetch' },
  });
  if (!res.ok) {
    throw new Error('Unable to verify admin gate status.');
  }
  return (await res.json()) as AdminGateStatus;
}

export async function setupAdminPassword(password: string): Promise<{ unlocked: boolean; mode: string }> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    credentials: 'include',
    headers: BASE_HEADERS,
    body: JSON.stringify({ password }),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; unlocked?: boolean; mode?: string };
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
  const data = (await res.json().catch(() => ({}))) as { error?: string; unlocked?: boolean };
  if (!res.ok) {
    throw new Error(data.error || 'Incorrect password.');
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
