import { ApiError } from "./api-error";
import {
  type HandleSessionExpired,
  handleSessionExpired,
} from "./auth/session-expired";

interface RequestApiInput {
  readonly path: string;
  readonly options?: RequestInit;
  readonly send: (path: string, init?: RequestInit) => Promise<Response>;
  readonly onSessionExpired: HandleSessionExpired;
}

const parseJsonBody = (body: string): unknown => {
  try {
    return JSON.parse(body);
  } catch {
    return {};
  }
};

const isBinaryResponse = (res: Response): boolean => {
  const contentType = res.headers.get("content-type") ?? "";
  return (
    contentType.includes("application/octet-stream") ||
    contentType.startsWith("image/")
  );
};

export const handleOrvalResponse = async <T>(res: Response): Promise<T> => {
  if (!res.ok) {
    throw new ApiError(res.status);
  }

  if (isBinaryResponse(res)) {
    return {
      data: await res.blob(),
      status: res.status,
      headers: res.headers,
    } as T;
  }

  const body = [204, 205, 304].includes(res.status) ? null : await res.text();
  const data = body ? parseJsonBody(body) : {};

  return {
    data,
    status: res.status,
    headers: res.headers,
  } as T;
};

export const requestApi = async <T>({
  path,
  options,
  send,
  onSessionExpired,
}: RequestApiInput): Promise<T> => {
  const res = await send(path, options);
  if (res.status === 401) {
    onSessionExpired();
  }
  return handleOrvalResponse<T>(res);
};

export const orvalFetch = async <T>(
  path: string,
  options?: RequestInit,
): Promise<T> =>
  requestApi<T>({
    path,
    options,
    send: (target, init) => fetch(target, init),
    onSessionExpired: handleSessionExpired,
  });
