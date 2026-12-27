import { describe, expect, it } from "vitest";
import { routeRequest } from "./route-request";

const createDestinations = () => {
  const received: { backend: Request[]; app: Request[] } = {
    backend: [],
    app: [],
  };
  return {
    received,
    backend: async (request: Request) => {
      received.backend.push(request);
      return new Response("backend");
    },
    app: async (request: Request) => {
      received.app.push(request);
      return new Response("app");
    },
  };
};

describe("routeRequest", () => {
  it.each(["/api/auth/get-session", "/api/pd?cursor=1", "/api/"])(
    "API への要求 %s は backend が応える",
    async (path) => {
      const { backend, app } = createDestinations();

      const response = await routeRequest({
        request: new Request(`https://pdcxa.com${path}`),
        backend,
        app,
      });

      expect(await response.text()).toBe("backend");
    },
  );

  it.each(["/", "/apiary", "/api", "/signin?next=/api/pd", "/user/api/"])(
    "API ではない %s は画面が応える",
    async (path) => {
      const { backend, app } = createDestinations();

      const response = await routeRequest({
        request: new Request(`https://pdcxa.com${path}`),
        backend,
        app,
      });

      expect(await response.text()).toBe("app");
    },
  );

  it("本文と接続元を変えずに backend へ渡す", async () => {
    const { received, backend, app } = createDestinations();

    await routeRequest({
      request: new Request("https://pdcxa.com/api/auth/sign-in/email-otp", {
        method: "POST",
        headers: { "cf-connecting-ip": "203.0.113.7" },
        body: '{"otp":"123456"}',
      }),
      backend,
      app,
    });

    const [passed] = received.backend;
    expect({
      method: passed.method,
      source: passed.headers.get("cf-connecting-ip"),
      body: await passed.text(),
    }).toEqual({
      method: "POST",
      source: "203.0.113.7",
      body: '{"otp":"123456"}',
    });
  });

  it("受け取った要求そのものを渡し、cookie を落とさない", async () => {
    const { received, backend, app } = createDestinations();
    const request = new Request("https://pdcxa.com/api/pd");

    await routeRequest({ request, backend, app });

    expect(received.backend[0]).toBe(request);
  });

  it.each([
    ["複数の cookie を渡す応え", new Response("ok")],
    ["ほかの画面への転送", Response.redirect("https://pdcxa.com/signin", 302)],
  ])("backend の%sは、作り直さずそのまま返す", async (_, answer) => {
    const response = await routeRequest({
      request: new Request("https://pdcxa.com/api/auth/sign-in/email-otp"),
      backend: async () => answer,
      app: async () => new Response("app"),
    });

    expect(response).toBe(answer);
  });
});
