import app from "./.open-next/worker.js";
import { routeRequest } from "./src/lib/worker/route-request";

export default {
  fetch: (request, env, ctx) =>
    routeRequest({
      request,
      backend: (forwarded) => env.BACKEND.fetch(forwarded),
      app: (forwarded) => app.fetch(forwarded, env, ctx),
    }),
} satisfies ExportedHandler<CloudflareEnv>;
