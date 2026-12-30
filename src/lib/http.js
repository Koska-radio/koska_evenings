// Small web helpers with no knowledge of evenings or Cloudinary.

export async function fetchJson(url, options) {
  const response = await fetch(url, options);
  if (response.ok) return response.json();

  // evenings and our own function both explain a failure in `error`.
  const body = await response.json().catch(() => null);
  throw new Error(body?.error || `Request failed (${response.status})`);
}

/** URL object for a web link (the protocol may be missing), or null. */
export function parseLink(url) {
  if (!url) return null;
  try {
    return new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`);
  } catch {
    return null;
  }
}
