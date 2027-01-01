import { auth } from '../config/firebaseConfig';

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requireToken = false
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const currentUser = auth.currentUser;
  if (currentUser) {
    try {
      const token = await currentUser.getIdToken();
      headers.set('Authorization', `Bearer ${token}`);
    } catch {
      if (requireToken) {
        throw new Error('আপনার লগইন সেশন যাচাই করা যায়নি। পুনরায় লগইন করুন।');
      }
    }
  } else if (requireToken) {
    throw new Error('এই কাজটি করার জন্য অনুগ্রহ করে প্রথমে লগইন করুন।');
  }

  const res = await fetch(path, {
    ...options,
    headers,
  });

  let data: unknown = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const errMsg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `সার্ভার ত্রুটি (${res.status})`;
    throw new Error(errMsg);
  }

  return data as T;
}
