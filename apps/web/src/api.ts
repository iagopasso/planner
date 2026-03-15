export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  let payload: any = {};
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = { raw: text };
    }
  }

  if (!response.ok) {
    const message =
      (payload && typeof payload.error === "string" && payload.error) ||
      (payload && typeof payload.message === "string" && payload.message) ||
      (typeof payload?.raw === "string" ? payload.raw.trim() : "") ||
      "Erro ao processar requisicao.";
    throw new ApiError(message, response.status);
  }

  if (typeof payload?.raw === "string") {
    return payload.raw as T;
  }

  return payload as T;
}

export function getJson<T>(path: string) {
  return request<T>(path, { method: "GET" });
}

export function postJson<T>(path: string, body?: unknown) {
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body ?? {})
  });
}

export function patchJson<T>(path: string, body?: unknown) {
  return request<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body ?? {})
  });
}

export function deleteJson<T>(path: string) {
  return request<T>(path, {
    method: "DELETE"
  });
}
