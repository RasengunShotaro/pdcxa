import { createAuthApi } from "./auth-client";

interface Reply {
  readonly status: number;
  readonly body?: unknown;
}

interface ReceivedRequest {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
}

const readBody = async (request: Request): Promise<unknown> => {
  const text = await request.text();
  return text ? JSON.parse(text) : null;
};

export const createAuthTestServer = (reply: Reply | "offline") => {
  const requests: ReceivedRequest[] = [];
  const expirations: string[] = [];
  const client = createAuthApi({
    send: async (input, init) => {
      const request = new Request(input, init);
      const { pathname, search } = new URL(request.url);
      requests.push({
        method: request.method,
        path: `${pathname}${search}`,
        body: await readBody(request),
      });
      if (reply === "offline") {
        throw new TypeError("Failed to fetch");
      }
      return Response.json(reply.body ?? null, { status: reply.status });
    },
    onSessionExpired: () => {
      expirations.push("expired");
    },
  });
  return { client, requests, expirations };
};
