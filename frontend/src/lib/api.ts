
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? ""
).replace(/\/+$/, "");

const TOKEN_KEY = "tecso_token";

let memoryToken: string | null = null;

export const tokenStore = {
  get: () => {
    try {
      return sessionStorage.getItem(TOKEN_KEY) ?? memoryToken;
    } catch {
      return memoryToken;
    }
  },

  set: (t: string) => {
    memoryToken = t;
    try {
      sessionStorage.setItem(TOKEN_KEY, t);
    } catch {
      // Keep token in memory
    }
  },

  clear: () => {
    memoryToken = null;
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};

export class ApiError extends Error {
  status: number;
  fields: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fields: Record<string, string> = {}
  ) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (fn: () => void) =>
  (onUnauthorized = fn);

function parseDetail(detail: unknown): {
  message: string;
  fields: Record<string, string>;
} {
  if (typeof detail === "string") {
    return { message: detail, fields: {} };
  }

  if (Array.isArray(detail)) {
    const fields: Record<string, string> = {};

    for (const d of detail) {
      const loc = (d.loc as (string | number)[])
        .filter((p) => p !== "body")
        .join(".");

      const msg = String(d.msg).replace(/^Value error, /, "");

      if (loc && !(loc in fields)) {
        fields[loc] = msg;
      }
    }

    const first = Object.entries(fields)[0];

    return {
      message: first
        ? `${first[0].split(".").pop()?.replace(/_/g, " ")}: ${first[1]}`
        : "Please check the form.",
      fields,
    };
  }

  return {
    message: "Something went wrong. Please try again.",
    fields: {},
  };
}

export async function api<T = unknown>(
  path: string,
  opts: {
    method?: string;
    body?: unknown;
    form?: FormData;
    auth?: boolean;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();

  if (token && opts.auth !== false) {
    headers.Authorization = `Bearer ${token}`;
  }

  let body: BodyInit | undefined;

  if (opts.form) {
    body = opts.form;
  } else if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }

  let res: Response;

  try {
    const requestPath = path.startsWith("/")
      ? path
      : `/${path}`;

    res = await fetch(`${API_BASE_URL}${requestPath}`, {
      method: opts.method ?? "GET",
      headers,
      body,
    });
  } catch {
    throw new ApiError(
      "Can't reach the TECSO server. Check your internet connection and try again.",
      0
    );
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    if (res.status === 401 && token && onUnauthorized) {
      onUnauthorized();
    }

    const { message, fields } = parseDetail(
      (data as { detail?: unknown }).detail
    );

    throw new ApiError(message, res.status, fields);
  }

  return data as T;
}

export const get = <T,>(path: string) => api<T>(path);

export const post = <T,>(path: string, body?: unknown) =>
  api<T>(path, { method: "POST", body });

export const patch = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: "PATCH", body });

export const put = <T,>(path: string, body: unknown) =>
  api<T>(path, { method: "PUT", body });

export const del = (path: string) =>
  api<void>(path, { method: "DELETE" });

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);

  const r = await api<{ url: string }>("/api/uploads", {
    method: "POST",
    form,
  });

  return r.url;
}

export const qs = (
  params: Record<
    string,
    string | number | boolean | undefined | null
  >
) => {
  const p = new URLSearchParams();

  for (const [k, v] of Object.entries(params)) {
    if (
      v !== undefined &&
      v !== null &&
      v !== "" &&
      v !== false
    ) {
      p.set(k, String(v));
    }
  }

  const s = p.toString();

  return s ? `?${s}` : "";
};
