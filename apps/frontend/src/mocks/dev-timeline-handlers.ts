import { HttpResponse, http } from "msw";
import { MOCK_USER_ID } from "@/lib/auth/mock-user";
import { getCreatePdResponseMock } from "@/schema/api.msw";
import { 開発用のあしあとを作る } from "./dev-footprint";
import { 開発用の週間統計 } from "./dev-stats";
import {
  開発用のPDを探す,
  開発用のタイムラインを1ページ分返す,
  開発用の投稿者たち,
} from "./dev-timeline";

export const 開発用のタイムラインのハンドラ = [
  http.post("*/pd/create", () =>
    HttpResponse.json(
      {
        ...getCreatePdResponseMock(),
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      },
      { status: 201 },
    ),
  ),
  http.get("*/pd/stats/weekly", () => HttpResponse.json(開発用の週間統計)),
  http.get("*/pd/stats/footprint", () =>
    HttpResponse.json(
      開発用のあしあとを作る(new Date().toISOString().slice(0, 10)),
    ),
  ),
  http.get("*/pd", ({ request }) => {
    const params = new URL(request.url).searchParams;
    const pdId = params.get("pdId");
    if (pdId) {
      const pd = 開発用のPDを探す(pdId);
      return HttpResponse.json({ items: pd ? [pd] : [] });
    }
    return HttpResponse.json(
      開発用のタイムラインを1ページ分返す({
        cursor: params.get("cursor"),
        userName: params.get("userName"),
      }),
    );
  }),
  http.get("*/user/search", ({ request }) => {
    const q = (new URL(request.url).searchParams.get("q") ?? "")
      .normalize("NFKC")
      .toLowerCase();
    return HttpResponse.json(
      開発用の投稿者たち
        .filter(({ id }) => id !== MOCK_USER_ID)
        .filter(({ userName, displayName }) => {
          const 名前 = displayName.split(" ");
          return [userName, 名前.join(""), 名前.toReversed().join("")].some(
            (text) => text.includes(q),
          );
        })
        .map((author) => ({ ...author, imageUrl: null })),
    );
  }),
  http.get("*/user/details", () =>
    HttpResponse.json(
      開発用の投稿者たち.map((author) => ({
        ...author,
        imageUrl: null,
        badges: author.id === "user_2abc" ? ["originator"] : [],
      })),
    ),
  ),
  http.get<{ fileName: string }>("*/pd/image/:fileName", async ({ params }) => {
    const image = await fetch(`/${params.fileName}`);
    return new HttpResponse(await image.arrayBuffer(), {
      headers: { "Content-Type": "image/webp" },
    });
  }),
];
