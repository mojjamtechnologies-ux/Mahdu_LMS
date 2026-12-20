
import i18n from "../i18n";export type Role = "admin" | "teacher" | "student" | "parent";
export interface User {
  id: string;
  email: string;
  role: Role;
  status: string;
  firstName: string;
  lastName: string;
  /** Changes whenever the profile picture does (null = no picture). */
  avatarVersion?: number | null;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: { field: string; message: string }[],
  ) {
    super(message);
  }
}

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/+$/, "");
let accessToken: string | null = null;
let refreshing: Promise<User | null> | null = null;
let onSessionLost: () => void = () => {};

export const setSessionLostHandler = (fn: () => void) => {
  onSessionLost = fn;
};
// A small "was signed in" hint, so a signed-out visitor does not call /auth/refresh at all (that call can only fail with a 401,
// and the browser prints every failed request in red). It holds no token: the real session is still the secure cookie.
const HINT = "mrei_session";
const hint = {
  get: () => {
    try {
      return localStorage.getItem(HINT) === "1";
    } catch {
      return true;
    }
  },
  set: () => {
    try {
      localStorage.setItem(HINT, "1");
    } catch {
      /* private mode: ignore */
    }
  },
  clear: () => {
    try {
      localStorage.removeItem(HINT);
    } catch {
      /* ignore */
    }
  },
};

export const setAccessToken = (t: string | null) => {
  accessToken = t;
  if (t) hint.set();
  else hint.clear();
};

async function send(
  path: string,
  method: string,
  body?: unknown,
  withAuth = true,
) {
  const isForm = body instanceof FormData; // the browser sets the multipart boundary itself
  return fetch(`${BASE}/api${path}`, {
    method,
    credentials: "include",
    headers: {
      ...(body !== undefined && !isForm
        ? { "Content-Type": "application/json" }
        : {}),
      ...(withAuth && accessToken
        ? { Authorization: `Bearer ${accessToken}` }
        : {}),
    },
    body:
      body === undefined
        ? undefined
        : isForm
          ? (body as FormData)
          : JSON.stringify(body),
  });
}

async function parse<T>(res: Response): Promise<T> {
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    const e = json?.error;
    throw new ApiError(
      res.status,
      e?.code ?? "UNKNOWN",
      e?.message ?? i18n.t("shared:x.something_went_wrong_please_try_again"),
      e?.details,
    );
  }
  return json.data as T;
}

// Shared so that React StrictMode's double effect (or two components) makes only one refresh call.
export function refreshSession(): Promise<User | null> {
  refreshing ??= (async () => {
    try {
      if (!hint.get()) {
        accessToken = null;
        return null;
      } // signed out: nothing to refresh, so no request
      const res = await send("/auth/refresh", "POST", undefined, false);
      if (!res.ok) {
        accessToken = null;
        hint.clear();
        return null;
      }
      const data = await parse<{ user: User; accessToken: string }>(res);
      accessToken = data.accessToken;
      hint.set();
      return data.user;
    } catch {
      accessToken = null;
      return null;
    } finally {
      setTimeout(() => {
        refreshing = null;
      }, 0);
    }
  })();
  return refreshing;
}

export async function api<T>(
  path: string,
  opts: { method?: string; body?: unknown; auth?: boolean } = {},
): Promise<T> {
  const {
    method = opts.body !== undefined ? "POST" : "GET",
    body,
    auth = true,
  } = opts;
  let res: Response;
  try {
    res = await send(path, method, body, auth);
  } catch {
    throw new ApiError(
      0,
      "NETWORK",
      i18n.t("shared:x.cannot_reach_the_server_check_your_internet"),
    );
  }
  if (res.status === 401 && auth) {
    const user = await refreshSession();
    if (!user) {
      onSessionLost();
      throw new ApiError(401, "UNAUTHENTICATED", i18n.t("shared:x.please_sign_in_to_continue"));
    }
    res = await send(path, method, body, auth);
  }
  return parse<T>(res);
}

export const uploadFile = (
  file: File,
  purpose?: "resource" | "assignment" | "submission" | "public",
) => {
  const form = new FormData();
  form.append("file", file);
  return api<{ id: string; name: string; mimeType: string; sizeBytes: number }>(
    `/files${purpose ? `?purpose=${purpose}` : ""}`,
    { body: form },
  );
};

// Files sit behind permission checks, so a plain <a href> cannot send the sign-in token. Fetch, then save the blob.
export async function downloadFile(id: string, filename: string) {
  let res = await send(`/files/${id}/download`, "GET");
  if (res.status === 401) {
    const user = await refreshSession();
    if (!user) {
      onSessionLost();
      throw new ApiError(401, "UNAUTHENTICATED", i18n.t("shared:x.please_sign_in_to_continue"));
    }
    res = await send(`/files/${id}/download`, "GET");
  }
  if (!res.ok)
    throw new ApiError(
      res.status,
      "DOWNLOAD_FAILED",
      i18n.t("shared:x.this_file_is_not_available"),
    );
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Where public pictures live. In development the API is proxied (empty base); in production it is the API's address.
export const mediaSrc = (url: string | null | undefined) =>
  url ? `${BASE}${url}` : "";

// For admin previews of pictures that are not public yet: fetched with the sign-in token, then shown from memory.
export async function fetchFileBlob(id: string): Promise<Blob> {
  let res = await send(`/files/${id}/download`, "GET");
  if (res.status === 401) {
    const user = await refreshSession();
    if (!user) {
      onSessionLost();
      throw new ApiError(401, "UNAUTHENTICATED", i18n.t("shared:x.please_sign_in_to_continue"));
    }
    res = await send(`/files/${id}/download`, "GET");
  }
  if (!res.ok)
    throw new ApiError(
      res.status,
      "DOWNLOAD_FAILED",
      i18n.t("shared:x.this_picture_is_not_available"),
    );
  return res.blob();
}

// Same idea for reports: fetched with the sign-in token, then saved from memory.
export async function downloadFromApi(path: string, filename: string) {
  let res = await send(path, "GET");
  if (res.status === 401) {
    const user = await refreshSession();
    if (!user) {
      onSessionLost();
      throw new ApiError(401, "UNAUTHENTICATED", i18n.t("shared:x.please_sign_in_to_continue"));
    }
    res = await send(path, "GET");
  }
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    throw new ApiError(
      res.status,
      "DOWNLOAD_FAILED",
      j?.error?.message ?? i18n.t("shared:x.the_download_failed_please_try_again"),
    );
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Any authenticated response read as a file (profile pictures, ID card PDFs). POST is supported for bulk requests.
export async function fetchApiBlob(path: string, opts: { method?: string; body?: unknown } = {}): Promise<Blob> {
  const method = opts.method ?? (opts.body !== undefined ? "POST" : "GET");
  let res: Response;
  try {
    res = await send(path, method, opts.body);
  } catch {
    throw new ApiError(0, "NETWORK", i18n.t("shared:x.cannot_reach_the_server_check_your_internet"));
  }
  if (res.status === 401) {
    const user = await refreshSession();
    if (!user) {
      onSessionLost();
      throw new ApiError(401, "UNAUTHENTICATED", i18n.t("shared:x.please_sign_in_to_continue"));
    }
    res = await send(path, method, opts.body);
  }
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    throw new ApiError(res.status, j?.error?.code ?? "DOWNLOAD_FAILED", j?.error?.message ?? i18n.t("shared:x.the_download_failed_please_try_again"));
  }
  return res.blob();
}

export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Prints a PDF blob without leaving the page: it is loaded into a hidden frame and the browser's print dialog is opened.
export function printBlob(blob: Blob) {
  const url = URL.createObjectURL(blob);
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0;";
  frame.src = url;
  frame.onload = () => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } catch {
      window.open(url, "_blank"); // some browsers will not print from a frame: show the PDF so it can be printed from there
    }
    setTimeout(() => { frame.remove(); URL.revokeObjectURL(url); }, 60_000);
  };
  document.body.appendChild(frame);
}

// Upload with a progress callback (fetch cannot report upload progress, XMLHttpRequest can). Retries once after a token refresh.
export function uploadWithProgress<T>(path: string, file: File, onProgress: (percent: number) => void, method = "POST"): Promise<T> {
  const attempt = (): Promise<{ status: number; json: any }> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, `${BASE}/api${path}`);
      xhr.withCredentials = true;
      if (accessToken) xhr.setRequestHeader("Authorization", `Bearer ${accessToken}`);
      xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100)); };
      xhr.onload = () => {
        let json: any = null;
        try { json = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
        resolve({ status: xhr.status, json });
      };
      xhr.onerror = () => reject(new ApiError(0, "NETWORK", i18n.t("shared:x.cannot_reach_the_server_check_your_internet")));
      const form = new FormData();
      form.append("file", file);
      xhr.send(form);
    });
  return (async () => {
    let r = await attempt();
    if (r.status === 401) {
      const user = await refreshSession();
      if (!user) { onSessionLost(); throw new ApiError(401, "UNAUTHENTICATED", i18n.t("shared:x.please_sign_in_to_continue")); }
      r = await attempt();
    }
    if (r.status < 200 || r.status >= 300 || !r.json?.success) {
      const e = r.json?.error;
      throw new ApiError(r.status, e?.code ?? "UNKNOWN", e?.message ?? i18n.t("shared:x.something_went_wrong_please_try_again"), e?.details);
    }
    return r.json.data as T;
  })();
}
