type Send = (request: Request) => Promise<Response>;

interface RouteRequestInput {
  readonly request: Request;
  readonly backend: Send;
  readonly app: Send;
}

const API_PREFIX = "/api/";

export const routeRequest = ({
  request,
  backend,
  app,
}: RouteRequestInput): Promise<Response> =>
  new URL(request.url).pathname.startsWith(API_PREFIX)
    ? backend(request)
    : app(request);
