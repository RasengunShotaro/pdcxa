import {
  HttpResponse,
  http
} from 'msw';
import type {
  HttpResponseResolver,
  PathParams,
  RequestHandlerOptions
} from 'msw';

import type {
  CreateGifPd201,
  CreateGifPdBody,
  CreateInvitation200,
  CreateInvitationBody,
  CreatePd201,
  CreatePdBody,
  CreateRePd201,
  CreateRePdBody,
  FetchBookmarkedPds200,
  FetchFootprint200,
  FetchMe200,
  FetchNotificationUnreadCount200,
  FetchNotifications200,
  FetchPds200,
  FetchRePds200Item,
  FetchUserDetail200,
  FetchUserDetails200Item,
  FetchWeeklyStats200,
  MarkNotificationsSeen200,
  MutatePdBookmark200,
  MutatePdBookmarkBody,
  MutatePdLike201,
  MutatePdLikeBody,
  MutateRePdLike201,
  MutateRePdLikeBody,
  SearchUsers200Item,
  SendSupportRequestBody,
  UpdateMe200,
  UpdateMeBody,
  UpdateMyImage200,
  UpdateMyImageBody
} from './models';


export const getCreateInvitationResponseMock = (): CreateInvitation200 => ({"message":"招待を作成しました"})

export const getFetchMeResponseMock = (): FetchMe200 => ({"id":"user_2abc","displayName":"太郎 田中","imageUrl":"/api/avatar/0123456789abcdef0123456789abcdef.jpg","userName":"taro","email":"taro@example.com"})

export const getUpdateMeResponseMock = (): UpdateMe200 => ({"id":"user_2abc","displayName":"太郎 田中","imageUrl":"/api/avatar/0123456789abcdef0123456789abcdef.jpg","userName":"taro","email":"taro@example.com"})

export const getUpdateMyImageResponseMock = (): UpdateMyImage200 => ({"imageUrl":"/api/avatar/0123456789abcdef0123456789abcdef.jpg"})

export const getFetchUserDetailResponseMock = (): FetchUserDetail200 => ({"id":"user_2abc","displayName":"太郎 田中","imageUrl":"/api/avatar/0f3c.jpg","userName":"taro","badges":["originator"]})

export const getFetchUserDetailsResponseMock = (): FetchUserDetails200Item[] => ([{"id":"user_2abc","displayName":"太郎 田中","imageUrl":"/api/avatar/0f3c.jpg","userName":"taro","badges":["originator"]}])

export const getSearchUsersResponseMock = (): SearchUsers200Item[] => ([{"id":"user_2abc","displayName":"太郎 田中","imageUrl":"/api/avatar/0f3c.jpg","userName":"taro"}])

export const getFetchPdsResponseMock = (): FetchPds200 => ({"items":[{"isMyPd":false,"isBookmarked":false,"quoteCount":0,"quotedPd":null,"likeCount":3,"replyCount":1,"likes":[{"userId":"user_2abc"}],"id":"0190d2c0-0000-7000-8000-000000000001","content":"今日学んだことを共有します","createdAt":"2026-06-24T00:00:00.000Z","userId":"user_2abc","imageFileName":null,"mentions":[{"handle":"taro","userId":"user_2def"}]}]})

export const getFetchWeeklyStatsResponseMock = (): FetchWeeklyStats200 => ({"range":{"start":"2026-06-18","end":"2026-06-24"},"totals":{"pdCount":20,"rePdCount":30,"likeCount":50,"activeAuthorCount":4,"averagePdPerAuthor":5},"daily":[{"date":"2026-06-24","pdCount":5,"rePdCount":8,"likeCount":12}],"rankings":[{"userId":"user_2abc","pdCount":5,"rePdCount":8,"likeCount":12}]})

export const getFetchFootprintResponseMock = (): FetchFootprint200 => ({"range":{"start":"2025-06-26","end":"2026-06-24"},"days":[{"date":"2026-06-24","pdCount":2,"rePdCount":3,"likeCount":6}],"currentStreak":4})

export const getCreatePdResponseMock = (): CreatePd201 => ({"isMyPd":false,"isBookmarked":false,"quoteCount":0,"quotedPd":null,"likeCount":3,"replyCount":1,"likes":[{"userId":"user_2abc"}],"id":"0190d2c0-0000-7000-8000-000000000001","content":"今日学んだことを共有します","createdAt":"2026-06-24T00:00:00.000Z","userId":"user_2abc","imageFileName":null,"mentions":[{"handle":"taro","userId":"user_2def"}]})

export const getCreateGifPdResponseMock = (): CreateGifPd201 => ({"isMyPd":false,"isBookmarked":false,"quoteCount":0,"quotedPd":null,"likeCount":3,"replyCount":1,"likes":[{"userId":"user_2abc"}],"id":"0190d2c0-0000-7000-8000-000000000001","content":"今日学んだことを共有します","createdAt":"2026-06-24T00:00:00.000Z","userId":"user_2abc","imageFileName":null,"mentions":[{"handle":"taro","userId":"user_2def"}]})

export const getMutatePdLikeResponseMock = (): MutatePdLike201 => ({"message":"いいね状態を更新しました"})

export const getMutatePdBookmarkResponseMock = (): MutatePdBookmark200 => ({"message":"ブックマーク状態を更新しました"})

export const getFetchBookmarkedPdsResponseMock = (): FetchBookmarkedPds200 => ({"items":[{"isMyPd":false,"isBookmarked":false,"quoteCount":0,"quotedPd":null,"likeCount":3,"replyCount":1,"likes":[{"userId":"user_2abc"}],"id":"0190d2c0-0000-7000-8000-000000000001","content":"今日学んだことを共有します","createdAt":"2026-06-24T00:00:00.000Z","userId":"user_2abc","imageFileName":null,"mentions":[{"handle":"taro","userId":"user_2def"}]}]})

export const getFetchPdImageResponseMock = () => ((() =>
              Uint8Array.from(
                atob(
                  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
                ),
                (char) => char.charCodeAt(0)
              ).buffer)())

export const getFetchRePdsResponseMock = (): FetchRePds200Item[] => ([{"isMyRePd":false,"likeCount":2,"likes":[{"userId":"user_2abc"}],"id":"0190d2c0-0000-7000-8000-000000000003","content":"とても参考になりました","createdAt":"2026-06-24T00:00:00.000Z","userId":"user_2abc","pdId":"0190d2c0-0000-7000-8000-000000000001","mentions":[{"handle":"taro","userId":"user_2def"}]}])

export const getCreateRePdResponseMock = (): CreateRePd201 => ({"message":"RePDが作成されました"})

export const getMutateRePdLikeResponseMock = (): MutateRePdLike201 => ({"message":"RePDのいいね状態を更新しました"})

export const getFetchNotificationUnreadCountResponseMock = (): FetchNotificationUnreadCount200 => ({"count":3})

export const getFetchNotificationsResponseMock = (): FetchNotifications200 => ({"items":[{"kind":"pdLike","actor":{"id":"user_2abc","displayName":"太郎 田中","imageUrl":"/api/avatar/0f3c.jpg","userName":"taro"},"pdId":"0190d2c0-0000-7000-8000-000000000001","rePdId":null,"excerpt":"今日学んだことを共有します","createdAt":"2026-06-24T00:00:00.000Z"}]})

export const getMarkNotificationsSeenResponseMock = (): MarkNotificationsSeen200 => ({"ok":true})


export const getSendSupportRequestMockHandler = (overrideResponse?: void | ((info: Parameters<HttpResponseResolver<PathParams, SendSupportRequestBody>>[0]) => Promise<void> | void), options?: RequestHandlerOptions) => {
  return http.post<PathParams, SendSupportRequestBody>('*/api/support/request', async (info: Parameters<HttpResponseResolver<PathParams, SendSupportRequestBody>>[0]) => {
  if (typeof overrideResponse === 'function') {await overrideResponse(info); }

    return new HttpResponse(null,
      { status: 204
      })
  }, options)
}

export const getCreateInvitationMockHandler = (overrideResponse?: CreateInvitation200 | ((info: Parameters<HttpResponseResolver<PathParams, CreateInvitationBody>>[0]) => Promise<CreateInvitation200> | CreateInvitation200), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateInvitationBody>('*/api/invitation/create', async (info: Parameters<HttpResponseResolver<PathParams, CreateInvitationBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateInvitationResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchMeMockHandler = (overrideResponse?: FetchMe200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchMe200> | FetchMe200), options?: RequestHandlerOptions) => {
  return http.get('*/api/user/me', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchMeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateMeMockHandler = (overrideResponse?: UpdateMe200 | ((info: Parameters<HttpResponseResolver<PathParams, UpdateMeBody>>[0]) => Promise<UpdateMe200> | UpdateMe200), options?: RequestHandlerOptions) => {
  return http.patch<PathParams, UpdateMeBody>('*/api/user/me', async (info: Parameters<HttpResponseResolver<PathParams, UpdateMeBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateMeResponseMock(),
      { status: 200
      })
  }, options)
}

export const getUpdateMyImageMockHandler = (overrideResponse?: UpdateMyImage200 | ((info: Parameters<HttpResponseResolver<PathParams, UpdateMyImageBody>>[0]) => Promise<UpdateMyImage200> | UpdateMyImage200), options?: RequestHandlerOptions) => {
  return http.put<PathParams, UpdateMyImageBody>('*/api/user/me/image', async (info: Parameters<HttpResponseResolver<PathParams, UpdateMyImageBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getUpdateMyImageResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchUserDetailMockHandler = (overrideResponse?: FetchUserDetail200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchUserDetail200> | FetchUserDetail200), options?: RequestHandlerOptions) => {
  return http.get('*/api/user/detail', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchUserDetailResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchUserDetailsMockHandler = (overrideResponse?: FetchUserDetails200Item[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchUserDetails200Item[]> | FetchUserDetails200Item[]), options?: RequestHandlerOptions) => {
  return http.get('*/api/user/details', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchUserDetailsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getSearchUsersMockHandler = (overrideResponse?: SearchUsers200Item[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<SearchUsers200Item[]> | SearchUsers200Item[]), options?: RequestHandlerOptions) => {
  return http.get('*/api/user/search', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getSearchUsersResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchPdsMockHandler = (overrideResponse?: FetchPds200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchPds200> | FetchPds200), options?: RequestHandlerOptions) => {
  return http.get('*/api/pd', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchPdsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchWeeklyStatsMockHandler = (overrideResponse?: FetchWeeklyStats200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchWeeklyStats200> | FetchWeeklyStats200), options?: RequestHandlerOptions) => {
  return http.get('*/api/pd/stats/weekly', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchWeeklyStatsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchFootprintMockHandler = (overrideResponse?: FetchFootprint200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchFootprint200> | FetchFootprint200), options?: RequestHandlerOptions) => {
  return http.get('*/api/pd/stats/footprint', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchFootprintResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreatePdMockHandler = (overrideResponse?: CreatePd201 | ((info: Parameters<HttpResponseResolver<PathParams, CreatePdBody>>[0]) => Promise<CreatePd201> | CreatePd201), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreatePdBody>('*/api/pd/create', async (info: Parameters<HttpResponseResolver<PathParams, CreatePdBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreatePdResponseMock(),
      { status: 201
      })
  }, options)
}

export const getCreateGifPdMockHandler = (overrideResponse?: CreateGifPd201 | ((info: Parameters<HttpResponseResolver<PathParams, CreateGifPdBody>>[0]) => Promise<CreateGifPd201> | CreateGifPd201), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateGifPdBody>('*/api/pd/create-gif', async (info: Parameters<HttpResponseResolver<PathParams, CreateGifPdBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateGifPdResponseMock(),
      { status: 201
      })
  }, options)
}

export const getMutatePdLikeMockHandler = (overrideResponse?: MutatePdLike201 | ((info: Parameters<HttpResponseResolver<PathParams, MutatePdLikeBody>>[0]) => Promise<MutatePdLike201> | MutatePdLike201), options?: RequestHandlerOptions) => {
  return http.put<PathParams, MutatePdLikeBody>('*/api/pd/like', async (info: Parameters<HttpResponseResolver<PathParams, MutatePdLikeBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMutatePdLikeResponseMock(),
      { status: 201
      })
  }, options)
}

export const getMutatePdBookmarkMockHandler = (overrideResponse?: MutatePdBookmark200 | ((info: Parameters<HttpResponseResolver<PathParams, MutatePdBookmarkBody>>[0]) => Promise<MutatePdBookmark200> | MutatePdBookmark200), options?: RequestHandlerOptions) => {
  return http.put<PathParams, MutatePdBookmarkBody>('*/api/pd/bookmark', async (info: Parameters<HttpResponseResolver<PathParams, MutatePdBookmarkBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMutatePdBookmarkResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchBookmarkedPdsMockHandler = (overrideResponse?: FetchBookmarkedPds200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchBookmarkedPds200> | FetchBookmarkedPds200), options?: RequestHandlerOptions) => {
  return http.get('*/api/pd/bookmarks', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchBookmarkedPdsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchPdImageMockHandler = (overrideResponse?: Blob | ((info: Parameters<HttpResponseResolver<{ fileName: string }>>[0]) => Promise<Blob> | Blob), options?: RequestHandlerOptions) => {
  return http.get<{ fileName: string }>('*/api/pd/image/:fileName', async (info: Parameters<HttpResponseResolver<{ fileName: string }>>[0]) => {

  const binaryBody = overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchPdImageResponseMock();
    return new HttpResponse(binaryBody,
      { status: 200,
        headers: { 'Content-Type': 'application/octet-stream' }
      })
  }, options)
}

export const getFetchRePdsMockHandler = (overrideResponse?: FetchRePds200Item[] | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchRePds200Item[]> | FetchRePds200Item[]), options?: RequestHandlerOptions) => {
  return http.get('*/api/repd', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchRePdsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getCreateRePdMockHandler = (overrideResponse?: CreateRePd201 | ((info: Parameters<HttpResponseResolver<PathParams, CreateRePdBody>>[0]) => Promise<CreateRePd201> | CreateRePd201), options?: RequestHandlerOptions) => {
  return http.post<PathParams, CreateRePdBody>('*/api/repd/create', async (info: Parameters<HttpResponseResolver<PathParams, CreateRePdBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getCreateRePdResponseMock(),
      { status: 201
      })
  }, options)
}

export const getMutateRePdLikeMockHandler = (overrideResponse?: MutateRePdLike201 | ((info: Parameters<HttpResponseResolver<PathParams, MutateRePdLikeBody>>[0]) => Promise<MutateRePdLike201> | MutateRePdLike201), options?: RequestHandlerOptions) => {
  return http.put<PathParams, MutateRePdLikeBody>('*/api/repd/like', async (info: Parameters<HttpResponseResolver<PathParams, MutateRePdLikeBody>>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMutateRePdLikeResponseMock(),
      { status: 201
      })
  }, options)
}

export const getFetchNotificationUnreadCountMockHandler = (overrideResponse?: FetchNotificationUnreadCount200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchNotificationUnreadCount200> | FetchNotificationUnreadCount200), options?: RequestHandlerOptions) => {
  return http.get('*/api/notifications/unread-count', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchNotificationUnreadCountResponseMock(),
      { status: 200
      })
  }, options)
}

export const getFetchNotificationsMockHandler = (overrideResponse?: FetchNotifications200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<FetchNotifications200> | FetchNotifications200), options?: RequestHandlerOptions) => {
  return http.get('*/api/notifications', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getFetchNotificationsResponseMock(),
      { status: 200
      })
  }, options)
}

export const getMarkNotificationsSeenMockHandler = (overrideResponse?: MarkNotificationsSeen200 | ((info: Parameters<HttpResponseResolver>[0]) => Promise<MarkNotificationsSeen200> | MarkNotificationsSeen200), options?: RequestHandlerOptions) => {
  return http.post('*/api/notifications/seen', async (info: Parameters<HttpResponseResolver>[0]) => {


    return HttpResponse.json(overrideResponse !== undefined
    ? (typeof overrideResponse === "function" ? await overrideResponse(info) : overrideResponse)
    : getMarkNotificationsSeenResponseMock(),
      { status: 200
      })
  }, options)
}
export const getPdcxaApiMock = () => [
  getSendSupportRequestMockHandler(),
  getCreateInvitationMockHandler(),
  getFetchMeMockHandler(),
  getUpdateMeMockHandler(),
  getUpdateMyImageMockHandler(),
  getFetchUserDetailMockHandler(),
  getFetchUserDetailsMockHandler(),
  getSearchUsersMockHandler(),
  getFetchPdsMockHandler(),
  getFetchWeeklyStatsMockHandler(),
  getFetchFootprintMockHandler(),
  getCreatePdMockHandler(),
  getCreateGifPdMockHandler(),
  getMutatePdLikeMockHandler(),
  getMutatePdBookmarkMockHandler(),
  getFetchBookmarkedPdsMockHandler(),
  getFetchPdImageMockHandler(),
  getFetchRePdsMockHandler(),
  getCreateRePdMockHandler(),
  getMutateRePdLikeMockHandler(),
  getFetchNotificationUnreadCountMockHandler(),
  getFetchNotificationsMockHandler(),
  getMarkNotificationsSeenMockHandler()
]
