// The browser's only way to reach the server. Cookies carry the session; the custom header is
// what the server checks to refuse requests made by other websites.

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: {
        'X-Requested-With': 'dockline',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'network', 'No connection. Check your signal and try again.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? 'error', data.message ?? 'Something went wrong. Please try again.');
  return data as T;
}

export const api = {
  get: <T = any>(url: string) => request<T>('GET', url),
  post: <T = any>(url: string, body: unknown = {}) => request<T>('POST', url, body),
  put: <T = any>(url: string, body: unknown = {}) => request<T>('PUT', url, body),
  patch: <T = any>(url: string, body: unknown = {}) => request<T>('PATCH', url, body),
  del: <T = any>(url: string) => request<T>('DELETE', url),

  // Sends a file as raw bytes; the server checks what it really is. Resolves to its id (and a public URL for photos).
  async upload(kind: 'avatar' | 'image' | 'resume', file: Blob, name = 'file'): Promise<{ id: string; url: string | null }> {
    let res: Response;
    try {
      res = await fetch(`/api/uploads/${kind}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'X-Requested-With': 'dockline',
          'Content-Type': file.type || 'application/octet-stream',
          'X-File-Name': encodeURIComponent(name),
        },
        body: file,
      });
    } catch {
      throw new ApiError(0, 'network', 'No connection. Check your signal and try again.');
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new ApiError(res.status, data.error ?? 'error', data.message ?? "That file couldn't be uploaded.");
    return data;
  },
};
