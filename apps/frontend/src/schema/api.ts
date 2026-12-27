import {
  useMutation,
  useQuery
} from '@tanstack/react-query';
import type {
  DataTag,
  DefinedInitialDataOptions,
  DefinedUseQueryResult,
  MutationFunction,
  QueryClient,
  QueryFunction,
  QueryKey,
  UndefinedInitialDataOptions,
  UseMutationOptions,
  UseMutationResult,
  UseQueryOptions,
  UseQueryResult
} from '@tanstack/react-query';

import type {
  CreateGifPd201,
  CreateGifPd404,
  CreateGifPd503,
  CreateGifPdBody,
  CreateInvitation200,
  CreateInvitation429,
  CreateInvitation502,
  CreateInvitationBody,
  CreatePd201,
  CreatePd404,
  CreatePd503,
  CreatePdBody,
  CreateRePd201,
  CreateRePd503,
  CreateRePdBody,
  FetchBookmarkedPds200,
  FetchBookmarkedPdsParams,
  FetchFootprint200,
  FetchMe200,
  FetchMe404,
  FetchNotificationUnreadCount200,
  FetchNotifications200,
  FetchNotificationsParams,
  FetchPds200,
  FetchPdsParams,
  FetchRePds200Item,
  FetchRePdsParams,
  FetchUserDetail200,
  FetchUserDetailParams,
  FetchUserDetails200Item,
  FetchUserDetailsParams,
  FetchWeeklyStats200,
  MarkNotificationsSeen200,
  MutatePdBookmark200,
  MutatePdBookmarkBody,
  MutatePdLike201,
  MutatePdLikeBody,
  MutateRePdLike201,
  MutateRePdLikeBody,
  SearchUsers200Item,
  SearchUsers429,
  SearchUsers503,
  SearchUsersParams,
  SendSupportRequestBody,
  UpdateMe200,
  UpdateMe400,
  UpdateMe404,
  UpdateMe409,
  UpdateMeBody,
  UpdateMyImage200,
  UpdateMyImage400,
  UpdateMyImage404,
  UpdateMyImageBody
} from './models';

import { orvalFetch } from '../lib/orval-fetcher';


type SecondParameter<T extends (...args: never) => unknown> = Parameters<T>[1];


const getHeaders = (...sources: (RequestInit['headers'] | Record<string, string | undefined>)[]) => {
  const seen = new Set<string>();
  const layers: [string, string | readonly string[]][][] = [];
  for (const source of sources.reverse()) {
    if (!source) continue;
    const entries = source instanceof Headers
      ? source.entries()
      : Symbol.iterator in source
        ? Array.from(source as Iterable<Iterable<string>>, (entry) => Array.from(entry) as [string, string])
        : Object.entries<string | readonly string[] | undefined>(source);
    const layer: [string, string | readonly string[]][] = [];
    for (const [name, value] of entries) {
      if (value !== undefined && !seen.has(name.toLowerCase())) layer.push([name, value]);
    }
    for (const [name] of layer) seen.add(name.toLowerCase());
    layers.push(layer);
  }
  return Object.fromEntries(layers.reverse().flat()) as Extract<RequestInit['headers'], Record<string, unknown>>;
};


const withQueryKey = <T extends object, K>(query: T, queryKey: K): T & { queryKey: K } => {
  const result = { queryKey } as T & { queryKey: K };
  for (const key of Object.keys(query)) {
    // The explicit queryKey always wins, matching the previous
    // `{ ...query, queryKey }` spread where it was set last.
    if (key === 'queryKey') continue;
    Object.defineProperty(result, key, {
      enumerable: true,
      configurable: true,
      get: () => (query as Record<string, unknown>)[key],
    });
  }
  return result;
};

export type sendSupportRequestResponse204 = {
  data: void
  status: 204
}

export type sendSupportRequestResponse400 = {
  data: void
  status: 400
}

export type sendSupportRequestResponse429 = {
  data: void
  status: 429
}

export type sendSupportRequestResponseSuccess = (sendSupportRequestResponse204) & {
  headers: Headers;
};
export type sendSupportRequestResponseError = (sendSupportRequestResponse400 | sendSupportRequestResponse429) & {
  headers: Headers;
};

export type sendSupportRequestResponse = (sendSupportRequestResponseSuccess | sendSupportRequestResponseError)

export const getSendSupportRequestUrl = () => {




  return `/api/support/request`
}

export const sendSupportRequest = async (sendSupportRequestBody: SendSupportRequestBody, options?: Parameters<typeof orvalFetch>[1]): Promise<sendSupportRequestResponse> => {

  return orvalFetch<sendSupportRequestResponse>(getSendSupportRequestUrl(),
  {
    ...options,
    method: 'POST',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(sendSupportRequestBody)
  }
);}





export const getSendSupportRequestMutationKey = () => ['sendSupportRequest'] as const;

export const getSendSupportRequestMutationOptions = <TError = void,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendSupportRequest>>, TError,SendSupportRequestMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof sendSupportRequest>>, TError,SendSupportRequestMutationVariables, TContext> => {

const mutationKey = getSendSupportRequestMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof sendSupportRequest>>, SendSupportRequestMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  sendSupportRequest(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type SendSupportRequestMutationResult = NonNullable<Awaited<ReturnType<typeof sendSupportRequest>>>
    export type SendSupportRequestMutationBody = SendSupportRequestBody
    export type SendSupportRequestMutationError = void
    export type SendSupportRequestMutationVariables = {data: SendSupportRequestBody}

    export const useSendSupportRequest = <TError = void,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof sendSupportRequest>>, TError,SendSupportRequestMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof sendSupportRequest>>,
        TError,
        SendSupportRequestMutationVariables,
        TContext
      > => {
      return useMutation(getSendSupportRequestMutationOptions(options), queryClient);
    }

export type createInvitationResponse200 = {
  data: CreateInvitation200
  status: 200
}

export type createInvitationResponse400 = {
  data: void
  status: 400
}

export type createInvitationResponse429 = {
  data: CreateInvitation429
  status: 429
}

export type createInvitationResponse502 = {
  data: CreateInvitation502
  status: 502
}

export type createInvitationResponseSuccess = (createInvitationResponse200) & {
  headers: Headers;
};
export type createInvitationResponseError = (createInvitationResponse400 | createInvitationResponse429 | createInvitationResponse502) & {
  headers: Headers;
};

export type createInvitationResponse = (createInvitationResponseSuccess | createInvitationResponseError)

export const getCreateInvitationUrl = () => {




  return `/api/invitation/create`
}

export const createInvitation = async (createInvitationBody: CreateInvitationBody, options?: Parameters<typeof orvalFetch>[1]): Promise<createInvitationResponse> => {

  return orvalFetch<createInvitationResponse>(getCreateInvitationUrl(),
  {
    ...options,
    method: 'POST',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(createInvitationBody)
  }
);}





export const getCreateInvitationMutationKey = () => ['createInvitation'] as const;

export const getCreateInvitationMutationOptions = <TError = void | CreateInvitation429 | CreateInvitation502,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createInvitation>>, TError,CreateInvitationMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createInvitation>>, TError,CreateInvitationMutationVariables, TContext> => {

const mutationKey = getCreateInvitationMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createInvitation>>, CreateInvitationMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createInvitation(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateInvitationMutationResult = NonNullable<Awaited<ReturnType<typeof createInvitation>>>
    export type CreateInvitationMutationBody = CreateInvitationBody
    export type CreateInvitationMutationError = void | CreateInvitation429 | CreateInvitation502
    export type CreateInvitationMutationVariables = {data: CreateInvitationBody}

    export const useCreateInvitation = <TError = void | CreateInvitation429 | CreateInvitation502,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createInvitation>>, TError,CreateInvitationMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createInvitation>>,
        TError,
        CreateInvitationMutationVariables,
        TContext
      > => {
      return useMutation(getCreateInvitationMutationOptions(options), queryClient);
    }

export type fetchMeResponse200 = {
  data: FetchMe200
  status: 200
}

export type fetchMeResponse404 = {
  data: FetchMe404
  status: 404
}

export type fetchMeResponseSuccess = (fetchMeResponse200) & {
  headers: Headers;
};
export type fetchMeResponseError = (fetchMeResponse404) & {
  headers: Headers;
};

export type fetchMeResponse = (fetchMeResponseSuccess | fetchMeResponseError)

export const getFetchMeUrl = () => {




  return `/api/user/me`
}

export const fetchMe = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<fetchMeResponse> => {

  return orvalFetch<fetchMeResponse>(getFetchMeUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchMeQueryKey = () => {
    return [
    `/api/user/me`
    ] as const;
    }


export const getFetchMeQueryOptions = <TData = Awaited<ReturnType<typeof fetchMe>>, TError = FetchMe404>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchMe>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchMeQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchMe>>> = ({ signal }) => fetchMe({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchMe>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchMeQueryResult = NonNullable<Awaited<ReturnType<typeof fetchMe>>>
export type FetchMeQueryError = FetchMe404


export function useFetchMe<TData = Awaited<ReturnType<typeof fetchMe>>, TError = FetchMe404>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchMe>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchMe>>,
          TError,
          Awaited<ReturnType<typeof fetchMe>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchMe<TData = Awaited<ReturnType<typeof fetchMe>>, TError = FetchMe404>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchMe>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchMe>>,
          TError,
          Awaited<ReturnType<typeof fetchMe>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchMe<TData = Awaited<ReturnType<typeof fetchMe>>, TError = FetchMe404>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchMe>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchMe<TData = Awaited<ReturnType<typeof fetchMe>>, TError = FetchMe404>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchMe>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchMeQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type updateMeResponse200 = {
  data: UpdateMe200
  status: 200
}

export type updateMeResponse400 = {
  data: UpdateMe400
  status: 400
}

export type updateMeResponse404 = {
  data: UpdateMe404
  status: 404
}

export type updateMeResponse409 = {
  data: UpdateMe409
  status: 409
}

export type updateMeResponseSuccess = (updateMeResponse200) & {
  headers: Headers;
};
export type updateMeResponseError = (updateMeResponse400 | updateMeResponse404 | updateMeResponse409) & {
  headers: Headers;
};

export type updateMeResponse = (updateMeResponseSuccess | updateMeResponseError)

export const getUpdateMeUrl = () => {




  return `/api/user/me`
}

export const updateMe = async (updateMeBody: UpdateMeBody, options?: Parameters<typeof orvalFetch>[1]): Promise<updateMeResponse> => {

  return orvalFetch<updateMeResponse>(getUpdateMeUrl(),
  {
    ...options,
    method: 'PATCH',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(updateMeBody)
  }
);}





export const getUpdateMeMutationKey = () => ['updateMe'] as const;

export const getUpdateMeMutationOptions = <TError = UpdateMe400 | UpdateMe404 | UpdateMe409,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateMe>>, TError,UpdateMeMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof updateMe>>, TError,UpdateMeMutationVariables, TContext> => {

const mutationKey = getUpdateMeMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof updateMe>>, UpdateMeMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  updateMe(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UpdateMeMutationResult = NonNullable<Awaited<ReturnType<typeof updateMe>>>
    export type UpdateMeMutationBody = UpdateMeBody
    export type UpdateMeMutationError = UpdateMe400 | UpdateMe404 | UpdateMe409
    export type UpdateMeMutationVariables = {data: UpdateMeBody}

    export const useUpdateMe = <TError = UpdateMe400 | UpdateMe404 | UpdateMe409,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateMe>>, TError,UpdateMeMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof updateMe>>,
        TError,
        UpdateMeMutationVariables,
        TContext
      > => {
      return useMutation(getUpdateMeMutationOptions(options), queryClient);
    }

export type updateMyImageResponse200 = {
  data: UpdateMyImage200
  status: 200
}

export type updateMyImageResponse400 = {
  data: UpdateMyImage400
  status: 400
}

export type updateMyImageResponse404 = {
  data: UpdateMyImage404
  status: 404
}

export type updateMyImageResponseSuccess = (updateMyImageResponse200) & {
  headers: Headers;
};
export type updateMyImageResponseError = (updateMyImageResponse400 | updateMyImageResponse404) & {
  headers: Headers;
};

export type updateMyImageResponse = (updateMyImageResponseSuccess | updateMyImageResponseError)

export const getUpdateMyImageUrl = () => {




  return `/api/user/me/image`
}

export const updateMyImage = async (updateMyImageBody: UpdateMyImageBody, options?: Parameters<typeof orvalFetch>[1]): Promise<updateMyImageResponse> => {
    const formData = new FormData();
formData.append(`image`, updateMyImageBody.image);

  return orvalFetch<updateMyImageResponse>(getUpdateMyImageUrl(),
  {
    ...options,
    method: 'PUT'
    ,
    body: formData
  }
);}





export const getUpdateMyImageMutationKey = () => ['updateMyImage'] as const;

export const getUpdateMyImageMutationOptions = <TError = UpdateMyImage400 | UpdateMyImage404,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateMyImage>>, TError,UpdateMyImageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof updateMyImage>>, TError,UpdateMyImageMutationVariables, TContext> => {

const mutationKey = getUpdateMyImageMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof updateMyImage>>, UpdateMyImageMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  updateMyImage(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type UpdateMyImageMutationResult = NonNullable<Awaited<ReturnType<typeof updateMyImage>>>
    export type UpdateMyImageMutationBody = UpdateMyImageBody
    export type UpdateMyImageMutationError = UpdateMyImage400 | UpdateMyImage404
    export type UpdateMyImageMutationVariables = {data: UpdateMyImageBody}

    export const useUpdateMyImage = <TError = UpdateMyImage400 | UpdateMyImage404,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof updateMyImage>>, TError,UpdateMyImageMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof updateMyImage>>,
        TError,
        UpdateMyImageMutationVariables,
        TContext
      > => {
      return useMutation(getUpdateMyImageMutationOptions(options), queryClient);
    }

export type fetchUserDetailResponse200 = {
  data: FetchUserDetail200
  status: 200
}

export type fetchUserDetailResponseSuccess = (fetchUserDetailResponse200) & {
  headers: Headers;
};
;

export type fetchUserDetailResponse = (fetchUserDetailResponseSuccess)

export const getFetchUserDetailUrl = (params: FetchUserDetailParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/user/detail?${stringifiedParams}` : `/api/user/detail`
}

export const fetchUserDetail = async (params: FetchUserDetailParams, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchUserDetailResponse> => {

  return orvalFetch<fetchUserDetailResponse>(getFetchUserDetailUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchUserDetailQueryKey = (params?: FetchUserDetailParams,) => {
    return [
    `/api/user/detail`, ...(params ? [params] : [])
    ] as const;
    }


export const getFetchUserDetailQueryOptions = <TData = Awaited<ReturnType<typeof fetchUserDetail>>, TError = unknown>(params: FetchUserDetailParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetail>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchUserDetailQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchUserDetail>>> = ({ signal }) => fetchUserDetail(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetail>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchUserDetailQueryResult = NonNullable<Awaited<ReturnType<typeof fetchUserDetail>>>
export type FetchUserDetailQueryError = unknown


export function useFetchUserDetail<TData = Awaited<ReturnType<typeof fetchUserDetail>>, TError = unknown>(
 params: FetchUserDetailParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetail>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchUserDetail>>,
          TError,
          Awaited<ReturnType<typeof fetchUserDetail>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchUserDetail<TData = Awaited<ReturnType<typeof fetchUserDetail>>, TError = unknown>(
 params: FetchUserDetailParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetail>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchUserDetail>>,
          TError,
          Awaited<ReturnType<typeof fetchUserDetail>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchUserDetail<TData = Awaited<ReturnType<typeof fetchUserDetail>>, TError = unknown>(
 params: FetchUserDetailParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetail>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchUserDetail<TData = Awaited<ReturnType<typeof fetchUserDetail>>, TError = unknown>(
 params: FetchUserDetailParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetail>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchUserDetailQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchUserDetailsResponse200 = {
  data: FetchUserDetails200Item[]
  status: 200
}

export type fetchUserDetailsResponseSuccess = (fetchUserDetailsResponse200) & {
  headers: Headers;
};
;

export type fetchUserDetailsResponse = (fetchUserDetailsResponseSuccess)

export const getFetchUserDetailsUrl = (params?: FetchUserDetailsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/user/details?${stringifiedParams}` : `/api/user/details`
}

export const fetchUserDetails = async (params?: FetchUserDetailsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchUserDetailsResponse> => {

  return orvalFetch<fetchUserDetailsResponse>(getFetchUserDetailsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchUserDetailsQueryKey = (params?: FetchUserDetailsParams,) => {
    return [
    `/api/user/details`, ...(params ? [params] : [])
    ] as const;
    }


export const getFetchUserDetailsQueryOptions = <TData = Awaited<ReturnType<typeof fetchUserDetails>>, TError = unknown>(params?: FetchUserDetailsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetails>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchUserDetailsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchUserDetails>>> = ({ signal }) => fetchUserDetails(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetails>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchUserDetailsQueryResult = NonNullable<Awaited<ReturnType<typeof fetchUserDetails>>>
export type FetchUserDetailsQueryError = unknown


export function useFetchUserDetails<TData = Awaited<ReturnType<typeof fetchUserDetails>>, TError = unknown>(
 params: undefined |  FetchUserDetailsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetails>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchUserDetails>>,
          TError,
          Awaited<ReturnType<typeof fetchUserDetails>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchUserDetails<TData = Awaited<ReturnType<typeof fetchUserDetails>>, TError = unknown>(
 params?: FetchUserDetailsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetails>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchUserDetails>>,
          TError,
          Awaited<ReturnType<typeof fetchUserDetails>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchUserDetails<TData = Awaited<ReturnType<typeof fetchUserDetails>>, TError = unknown>(
 params?: FetchUserDetailsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetails>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchUserDetails<TData = Awaited<ReturnType<typeof fetchUserDetails>>, TError = unknown>(
 params?: FetchUserDetailsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchUserDetails>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchUserDetailsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type searchUsersResponse200 = {
  data: SearchUsers200Item[]
  status: 200
}

export type searchUsersResponse429 = {
  data: SearchUsers429
  status: 429
}

export type searchUsersResponse503 = {
  data: SearchUsers503
  status: 503
}

export type searchUsersResponseSuccess = (searchUsersResponse200) & {
  headers: Headers;
};
export type searchUsersResponseError = (searchUsersResponse429 | searchUsersResponse503) & {
  headers: Headers;
};

export type searchUsersResponse = (searchUsersResponseSuccess | searchUsersResponseError)

export const getSearchUsersUrl = (params: SearchUsersParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/user/search?${stringifiedParams}` : `/api/user/search`
}

export const searchUsers = async (params: SearchUsersParams, options?: Parameters<typeof orvalFetch>[1]): Promise<searchUsersResponse> => {

  return orvalFetch<searchUsersResponse>(getSearchUsersUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getSearchUsersQueryKey = (params?: SearchUsersParams,) => {
    return [
    `/api/user/search`, ...(params ? [params] : [])
    ] as const;
    }


export const getSearchUsersQueryOptions = <TData = Awaited<ReturnType<typeof searchUsers>>, TError = SearchUsers429 | SearchUsers503>(params: SearchUsersParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof searchUsers>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getSearchUsersQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof searchUsers>>> = ({ signal }) => searchUsers(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof searchUsers>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type SearchUsersQueryResult = NonNullable<Awaited<ReturnType<typeof searchUsers>>>
export type SearchUsersQueryError = SearchUsers429 | SearchUsers503


export function useSearchUsers<TData = Awaited<ReturnType<typeof searchUsers>>, TError = SearchUsers429 | SearchUsers503>(
 params: SearchUsersParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof searchUsers>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof searchUsers>>,
          TError,
          Awaited<ReturnType<typeof searchUsers>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useSearchUsers<TData = Awaited<ReturnType<typeof searchUsers>>, TError = SearchUsers429 | SearchUsers503>(
 params: SearchUsersParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof searchUsers>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof searchUsers>>,
          TError,
          Awaited<ReturnType<typeof searchUsers>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useSearchUsers<TData = Awaited<ReturnType<typeof searchUsers>>, TError = SearchUsers429 | SearchUsers503>(
 params: SearchUsersParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof searchUsers>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useSearchUsers<TData = Awaited<ReturnType<typeof searchUsers>>, TError = SearchUsers429 | SearchUsers503>(
 params: SearchUsersParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof searchUsers>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getSearchUsersQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchPdsResponse200 = {
  data: FetchPds200
  status: 200
}

export type fetchPdsResponseSuccess = (fetchPdsResponse200) & {
  headers: Headers;
};
;

export type fetchPdsResponse = (fetchPdsResponseSuccess)

export const getFetchPdsUrl = (params?: FetchPdsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/pd?${stringifiedParams}` : `/api/pd`
}

export const fetchPds = async (params?: FetchPdsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchPdsResponse> => {

  return orvalFetch<fetchPdsResponse>(getFetchPdsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchPdsQueryKey = (params?: FetchPdsParams,) => {
    return [
    `/api/pd`, ...(params ? [params] : [])
    ] as const;
    }


export const getFetchPdsQueryOptions = <TData = Awaited<ReturnType<typeof fetchPds>>, TError = unknown>(params?: FetchPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchPdsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchPds>>> = ({ signal }) => fetchPds(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchPds>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchPdsQueryResult = NonNullable<Awaited<ReturnType<typeof fetchPds>>>
export type FetchPdsQueryError = unknown


export function useFetchPds<TData = Awaited<ReturnType<typeof fetchPds>>, TError = unknown>(
 params: undefined |  FetchPdsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPds>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchPds>>,
          TError,
          Awaited<ReturnType<typeof fetchPds>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchPds<TData = Awaited<ReturnType<typeof fetchPds>>, TError = unknown>(
 params?: FetchPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPds>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchPds>>,
          TError,
          Awaited<ReturnType<typeof fetchPds>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchPds<TData = Awaited<ReturnType<typeof fetchPds>>, TError = unknown>(
 params?: FetchPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchPds<TData = Awaited<ReturnType<typeof fetchPds>>, TError = unknown>(
 params?: FetchPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchPdsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchWeeklyStatsResponse200 = {
  data: FetchWeeklyStats200
  status: 200
}

export type fetchWeeklyStatsResponseSuccess = (fetchWeeklyStatsResponse200) & {
  headers: Headers;
};
;

export type fetchWeeklyStatsResponse = (fetchWeeklyStatsResponseSuccess)

export const getFetchWeeklyStatsUrl = () => {




  return `/api/pd/stats/weekly`
}

export const fetchWeeklyStats = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<fetchWeeklyStatsResponse> => {

  return orvalFetch<fetchWeeklyStatsResponse>(getFetchWeeklyStatsUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchWeeklyStatsQueryKey = () => {
    return [
    `/api/pd/stats/weekly`
    ] as const;
    }


export const getFetchWeeklyStatsQueryOptions = <TData = Awaited<ReturnType<typeof fetchWeeklyStats>>, TError = unknown>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchWeeklyStats>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchWeeklyStatsQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchWeeklyStats>>> = ({ signal }) => fetchWeeklyStats({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchWeeklyStats>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchWeeklyStatsQueryResult = NonNullable<Awaited<ReturnType<typeof fetchWeeklyStats>>>
export type FetchWeeklyStatsQueryError = unknown


export function useFetchWeeklyStats<TData = Awaited<ReturnType<typeof fetchWeeklyStats>>, TError = unknown>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchWeeklyStats>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchWeeklyStats>>,
          TError,
          Awaited<ReturnType<typeof fetchWeeklyStats>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchWeeklyStats<TData = Awaited<ReturnType<typeof fetchWeeklyStats>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchWeeklyStats>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchWeeklyStats>>,
          TError,
          Awaited<ReturnType<typeof fetchWeeklyStats>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchWeeklyStats<TData = Awaited<ReturnType<typeof fetchWeeklyStats>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchWeeklyStats>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchWeeklyStats<TData = Awaited<ReturnType<typeof fetchWeeklyStats>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchWeeklyStats>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchWeeklyStatsQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchFootprintResponse200 = {
  data: FetchFootprint200
  status: 200
}

export type fetchFootprintResponseSuccess = (fetchFootprintResponse200) & {
  headers: Headers;
};
;

export type fetchFootprintResponse = (fetchFootprintResponseSuccess)

export const getFetchFootprintUrl = () => {




  return `/api/pd/stats/footprint`
}

export const fetchFootprint = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<fetchFootprintResponse> => {

  return orvalFetch<fetchFootprintResponse>(getFetchFootprintUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchFootprintQueryKey = () => {
    return [
    `/api/pd/stats/footprint`
    ] as const;
    }


export const getFetchFootprintQueryOptions = <TData = Awaited<ReturnType<typeof fetchFootprint>>, TError = unknown>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchFootprint>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchFootprintQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchFootprint>>> = ({ signal }) => fetchFootprint({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchFootprint>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchFootprintQueryResult = NonNullable<Awaited<ReturnType<typeof fetchFootprint>>>
export type FetchFootprintQueryError = unknown


export function useFetchFootprint<TData = Awaited<ReturnType<typeof fetchFootprint>>, TError = unknown>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchFootprint>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchFootprint>>,
          TError,
          Awaited<ReturnType<typeof fetchFootprint>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchFootprint<TData = Awaited<ReturnType<typeof fetchFootprint>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchFootprint>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchFootprint>>,
          TError,
          Awaited<ReturnType<typeof fetchFootprint>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchFootprint<TData = Awaited<ReturnType<typeof fetchFootprint>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchFootprint>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchFootprint<TData = Awaited<ReturnType<typeof fetchFootprint>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchFootprint>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchFootprintQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type createPdResponse201 = {
  data: CreatePd201
  status: 201
}

export type createPdResponse404 = {
  data: CreatePd404
  status: 404
}

export type createPdResponse503 = {
  data: CreatePd503
  status: 503
}

export type createPdResponseSuccess = (createPdResponse201) & {
  headers: Headers;
};
export type createPdResponseError = (createPdResponse404 | createPdResponse503) & {
  headers: Headers;
};

export type createPdResponse = (createPdResponseSuccess | createPdResponseError)

export const getCreatePdUrl = () => {




  return `/api/pd/create`
}

export const createPd = async (createPdBody?: CreatePdBody, options?: Parameters<typeof orvalFetch>[1]): Promise<createPdResponse> => {
    const formData = createPdBody === undefined ? undefined : (() => {
const formData = new FormData();
if(createPdBody?.content !== undefined) {
 formData.append(`content`, createPdBody.content);
 }
if(createPdBody?.quotedPdId !== undefined) {
 formData.append(`quotedPdId`, createPdBody.quotedPdId);
 }
if(createPdBody?.image !== undefined) {
 formData.append(`image`, createPdBody.image);
 }
return formData;
})();

  const requestInit: { body?: unknown } & NonNullable<Parameters<typeof orvalFetch>[1]> = {
    ...options,
    method: 'POST'


  };
  if (formData === undefined) {
    delete requestInit.body;
  } else {
    requestInit.body = formData;
  }
  return orvalFetch<createPdResponse>(getCreatePdUrl(),
  requestInit
);}





export const getCreatePdMutationKey = () => ['createPd'] as const;

export const getCreatePdMutationOptions = <TError = CreatePd404 | CreatePd503,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createPd>>, TError,CreatePdMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createPd>>, TError,CreatePdMutationVariables, TContext> => {

const mutationKey = getCreatePdMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createPd>>, CreatePdMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createPd(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreatePdMutationResult = NonNullable<Awaited<ReturnType<typeof createPd>>>
    export type CreatePdMutationBody = CreatePdBody | undefined
    export type CreatePdMutationError = CreatePd404 | CreatePd503
    export type CreatePdMutationVariables = {data?: CreatePdBody}

    export const useCreatePd = <TError = CreatePd404 | CreatePd503,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createPd>>, TError,CreatePdMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createPd>>,
        TError,
        CreatePdMutationVariables,
        TContext
      > => {
      return useMutation(getCreatePdMutationOptions(options), queryClient);
    }

export type createGifPdResponse201 = {
  data: CreateGifPd201
  status: 201
}

export type createGifPdResponse404 = {
  data: CreateGifPd404
  status: 404
}

export type createGifPdResponse503 = {
  data: CreateGifPd503
  status: 503
}

export type createGifPdResponseSuccess = (createGifPdResponse201) & {
  headers: Headers;
};
export type createGifPdResponseError = (createGifPdResponse404 | createGifPdResponse503) & {
  headers: Headers;
};

export type createGifPdResponse = (createGifPdResponseSuccess | createGifPdResponseError)

export const getCreateGifPdUrl = () => {




  return `/api/pd/create-gif`
}

export const createGifPd = async (createGifPdBody?: CreateGifPdBody, options?: Parameters<typeof orvalFetch>[1]): Promise<createGifPdResponse> => {
    const formData = createGifPdBody === undefined ? undefined : (() => {
const formData = new FormData();
if(createGifPdBody?.content !== undefined) {
 formData.append(`content`, createGifPdBody.content);
 }
if(createGifPdBody?.quotedPdId !== undefined) {
 formData.append(`quotedPdId`, createGifPdBody.quotedPdId);
 }
if(createGifPdBody?.image !== undefined) {
 formData.append(`image`, createGifPdBody.image);
 }
return formData;
})();

  const requestInit: { body?: unknown } & NonNullable<Parameters<typeof orvalFetch>[1]> = {
    ...options,
    method: 'POST'


  };
  if (formData === undefined) {
    delete requestInit.body;
  } else {
    requestInit.body = formData;
  }
  return orvalFetch<createGifPdResponse>(getCreateGifPdUrl(),
  requestInit
);}





export const getCreateGifPdMutationKey = () => ['createGifPd'] as const;

export const getCreateGifPdMutationOptions = <TError = CreateGifPd404 | CreateGifPd503,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createGifPd>>, TError,CreateGifPdMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createGifPd>>, TError,CreateGifPdMutationVariables, TContext> => {

const mutationKey = getCreateGifPdMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createGifPd>>, CreateGifPdMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createGifPd(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateGifPdMutationResult = NonNullable<Awaited<ReturnType<typeof createGifPd>>>
    export type CreateGifPdMutationBody = CreateGifPdBody | undefined
    export type CreateGifPdMutationError = CreateGifPd404 | CreateGifPd503
    export type CreateGifPdMutationVariables = {data?: CreateGifPdBody}

    export const useCreateGifPd = <TError = CreateGifPd404 | CreateGifPd503,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createGifPd>>, TError,CreateGifPdMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createGifPd>>,
        TError,
        CreateGifPdMutationVariables,
        TContext
      > => {
      return useMutation(getCreateGifPdMutationOptions(options), queryClient);
    }

export type mutatePdLikeResponse201 = {
  data: MutatePdLike201
  status: 201
}

export type mutatePdLikeResponseSuccess = (mutatePdLikeResponse201) & {
  headers: Headers;
};
;

export type mutatePdLikeResponse = (mutatePdLikeResponseSuccess)

export const getMutatePdLikeUrl = () => {




  return `/api/pd/like`
}

export const mutatePdLike = async (mutatePdLikeBody?: MutatePdLikeBody, options?: Parameters<typeof orvalFetch>[1]): Promise<mutatePdLikeResponse> => {

  return orvalFetch<mutatePdLikeResponse>(getMutatePdLikeUrl(),
  {
    ...options,
    method: 'PUT',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(mutatePdLikeBody)
  }
);}





export const getMutatePdLikeMutationKey = () => ['mutatePdLike'] as const;

export const getMutatePdLikeMutationOptions = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mutatePdLike>>, TError,MutatePdLikeMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof mutatePdLike>>, TError,MutatePdLikeMutationVariables, TContext> => {

const mutationKey = getMutatePdLikeMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof mutatePdLike>>, MutatePdLikeMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  mutatePdLike(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type MutatePdLikeMutationResult = NonNullable<Awaited<ReturnType<typeof mutatePdLike>>>
    export type MutatePdLikeMutationBody = MutatePdLikeBody | undefined
    export type MutatePdLikeMutationError = unknown
    export type MutatePdLikeMutationVariables = {data?: MutatePdLikeBody}

    export const useMutatePdLike = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mutatePdLike>>, TError,MutatePdLikeMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof mutatePdLike>>,
        TError,
        MutatePdLikeMutationVariables,
        TContext
      > => {
      return useMutation(getMutatePdLikeMutationOptions(options), queryClient);
    }

export type mutatePdBookmarkResponse200 = {
  data: MutatePdBookmark200
  status: 200
}

export type mutatePdBookmarkResponseSuccess = (mutatePdBookmarkResponse200) & {
  headers: Headers;
};
;

export type mutatePdBookmarkResponse = (mutatePdBookmarkResponseSuccess)

export const getMutatePdBookmarkUrl = () => {




  return `/api/pd/bookmark`
}

export const mutatePdBookmark = async (mutatePdBookmarkBody?: MutatePdBookmarkBody, options?: Parameters<typeof orvalFetch>[1]): Promise<mutatePdBookmarkResponse> => {

  return orvalFetch<mutatePdBookmarkResponse>(getMutatePdBookmarkUrl(),
  {
    ...options,
    method: 'PUT',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(mutatePdBookmarkBody)
  }
);}





export const getMutatePdBookmarkMutationKey = () => ['mutatePdBookmark'] as const;

export const getMutatePdBookmarkMutationOptions = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mutatePdBookmark>>, TError,MutatePdBookmarkMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof mutatePdBookmark>>, TError,MutatePdBookmarkMutationVariables, TContext> => {

const mutationKey = getMutatePdBookmarkMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof mutatePdBookmark>>, MutatePdBookmarkMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  mutatePdBookmark(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type MutatePdBookmarkMutationResult = NonNullable<Awaited<ReturnType<typeof mutatePdBookmark>>>
    export type MutatePdBookmarkMutationBody = MutatePdBookmarkBody | undefined
    export type MutatePdBookmarkMutationError = unknown
    export type MutatePdBookmarkMutationVariables = {data?: MutatePdBookmarkBody}

    export const useMutatePdBookmark = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mutatePdBookmark>>, TError,MutatePdBookmarkMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof mutatePdBookmark>>,
        TError,
        MutatePdBookmarkMutationVariables,
        TContext
      > => {
      return useMutation(getMutatePdBookmarkMutationOptions(options), queryClient);
    }

export type fetchBookmarkedPdsResponse200 = {
  data: FetchBookmarkedPds200
  status: 200
}

export type fetchBookmarkedPdsResponseSuccess = (fetchBookmarkedPdsResponse200) & {
  headers: Headers;
};
;

export type fetchBookmarkedPdsResponse = (fetchBookmarkedPdsResponseSuccess)

export const getFetchBookmarkedPdsUrl = (params?: FetchBookmarkedPdsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/pd/bookmarks?${stringifiedParams}` : `/api/pd/bookmarks`
}

export const fetchBookmarkedPds = async (params?: FetchBookmarkedPdsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchBookmarkedPdsResponse> => {

  return orvalFetch<fetchBookmarkedPdsResponse>(getFetchBookmarkedPdsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchBookmarkedPdsQueryKey = (params?: FetchBookmarkedPdsParams,) => {
    return [
    `/api/pd/bookmarks`, ...(params ? [params] : [])
    ] as const;
    }


export const getFetchBookmarkedPdsQueryOptions = <TData = Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError = unknown>(params?: FetchBookmarkedPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchBookmarkedPdsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchBookmarkedPds>>> = ({ signal }) => fetchBookmarkedPds(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchBookmarkedPdsQueryResult = NonNullable<Awaited<ReturnType<typeof fetchBookmarkedPds>>>
export type FetchBookmarkedPdsQueryError = unknown


export function useFetchBookmarkedPds<TData = Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError = unknown>(
 params: undefined |  FetchBookmarkedPdsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchBookmarkedPds>>,
          TError,
          Awaited<ReturnType<typeof fetchBookmarkedPds>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchBookmarkedPds<TData = Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError = unknown>(
 params?: FetchBookmarkedPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchBookmarkedPds>>,
          TError,
          Awaited<ReturnType<typeof fetchBookmarkedPds>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchBookmarkedPds<TData = Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError = unknown>(
 params?: FetchBookmarkedPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchBookmarkedPds<TData = Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError = unknown>(
 params?: FetchBookmarkedPdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchBookmarkedPds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchBookmarkedPdsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchPdImageResponse200 = {
  data: Blob
  status: 200
}

export type fetchPdImageResponseSuccess = (fetchPdImageResponse200) & {
  headers: Headers;
};
;

export type fetchPdImageResponse = (fetchPdImageResponseSuccess)

export const getFetchPdImageUrl = (fileName: string,) => {




  return `/api/pd/image/${fileName}`
}

export const fetchPdImage = async (fileName: string, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchPdImageResponse> => {

  return orvalFetch<fetchPdImageResponse>(getFetchPdImageUrl(fileName),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchPdImageQueryKey = (fileName: string,) => {
    return [
    `/api/pd/image/${fileName}`
    ] as const;
    }


export const getFetchPdImageQueryOptions = <TData = Awaited<ReturnType<typeof fetchPdImage>>, TError = unknown>(fileName: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPdImage>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchPdImageQueryKey(fileName);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchPdImage>>> = ({ signal }) => fetchPdImage(fileName, { signal, ...requestOptions });





   return  { queryKey, queryFn, enabled: fileName !== null && fileName !== undefined, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchPdImage>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchPdImageQueryResult = NonNullable<Awaited<ReturnType<typeof fetchPdImage>>>
export type FetchPdImageQueryError = unknown


export function useFetchPdImage<TData = Awaited<ReturnType<typeof fetchPdImage>>, TError = unknown>(
 fileName: string, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPdImage>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchPdImage>>,
          TError,
          Awaited<ReturnType<typeof fetchPdImage>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchPdImage<TData = Awaited<ReturnType<typeof fetchPdImage>>, TError = unknown>(
 fileName: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPdImage>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchPdImage>>,
          TError,
          Awaited<ReturnType<typeof fetchPdImage>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchPdImage<TData = Awaited<ReturnType<typeof fetchPdImage>>, TError = unknown>(
 fileName: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPdImage>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchPdImage<TData = Awaited<ReturnType<typeof fetchPdImage>>, TError = unknown>(
 fileName: string, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchPdImage>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchPdImageQueryOptions(fileName,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchRePdsResponse200 = {
  data: FetchRePds200Item[]
  status: 200
}

export type fetchRePdsResponseSuccess = (fetchRePdsResponse200) & {
  headers: Headers;
};
;

export type fetchRePdsResponse = (fetchRePdsResponseSuccess)

export const getFetchRePdsUrl = (params: FetchRePdsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/repd?${stringifiedParams}` : `/api/repd`
}

export const fetchRePds = async (params: FetchRePdsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchRePdsResponse> => {

  return orvalFetch<fetchRePdsResponse>(getFetchRePdsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchRePdsQueryKey = (params?: FetchRePdsParams,) => {
    return [
    `/api/repd`, ...(params ? [params] : [])
    ] as const;
    }


export const getFetchRePdsQueryOptions = <TData = Awaited<ReturnType<typeof fetchRePds>>, TError = unknown>(params: FetchRePdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchRePds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchRePdsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchRePds>>> = ({ signal }) => fetchRePds(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchRePds>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchRePdsQueryResult = NonNullable<Awaited<ReturnType<typeof fetchRePds>>>
export type FetchRePdsQueryError = unknown


export function useFetchRePds<TData = Awaited<ReturnType<typeof fetchRePds>>, TError = unknown>(
 params: FetchRePdsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchRePds>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchRePds>>,
          TError,
          Awaited<ReturnType<typeof fetchRePds>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchRePds<TData = Awaited<ReturnType<typeof fetchRePds>>, TError = unknown>(
 params: FetchRePdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchRePds>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchRePds>>,
          TError,
          Awaited<ReturnType<typeof fetchRePds>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchRePds<TData = Awaited<ReturnType<typeof fetchRePds>>, TError = unknown>(
 params: FetchRePdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchRePds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchRePds<TData = Awaited<ReturnType<typeof fetchRePds>>, TError = unknown>(
 params: FetchRePdsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchRePds>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchRePdsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type createRePdResponse201 = {
  data: CreateRePd201
  status: 201
}

export type createRePdResponse503 = {
  data: CreateRePd503
  status: 503
}

export type createRePdResponseSuccess = (createRePdResponse201) & {
  headers: Headers;
};
export type createRePdResponseError = (createRePdResponse503) & {
  headers: Headers;
};

export type createRePdResponse = (createRePdResponseSuccess | createRePdResponseError)

export const getCreateRePdUrl = () => {




  return `/api/repd/create`
}

export const createRePd = async (createRePdBody?: CreateRePdBody, options?: Parameters<typeof orvalFetch>[1]): Promise<createRePdResponse> => {

  return orvalFetch<createRePdResponse>(getCreateRePdUrl(),
  {
    ...options,
    method: 'POST',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(createRePdBody)
  }
);}





export const getCreateRePdMutationKey = () => ['createRePd'] as const;

export const getCreateRePdMutationOptions = <TError = CreateRePd503,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRePd>>, TError,CreateRePdMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof createRePd>>, TError,CreateRePdMutationVariables, TContext> => {

const mutationKey = getCreateRePdMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof createRePd>>, CreateRePdMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  createRePd(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type CreateRePdMutationResult = NonNullable<Awaited<ReturnType<typeof createRePd>>>
    export type CreateRePdMutationBody = CreateRePdBody | undefined
    export type CreateRePdMutationError = CreateRePd503
    export type CreateRePdMutationVariables = {data?: CreateRePdBody}

    export const useCreateRePd = <TError = CreateRePd503,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof createRePd>>, TError,CreateRePdMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof createRePd>>,
        TError,
        CreateRePdMutationVariables,
        TContext
      > => {
      return useMutation(getCreateRePdMutationOptions(options), queryClient);
    }

export type mutateRePdLikeResponse201 = {
  data: MutateRePdLike201
  status: 201
}

export type mutateRePdLikeResponseSuccess = (mutateRePdLikeResponse201) & {
  headers: Headers;
};
;

export type mutateRePdLikeResponse = (mutateRePdLikeResponseSuccess)

export const getMutateRePdLikeUrl = () => {




  return `/api/repd/like`
}

export const mutateRePdLike = async (mutateRePdLikeBody?: MutateRePdLikeBody, options?: Parameters<typeof orvalFetch>[1]): Promise<mutateRePdLikeResponse> => {

  return orvalFetch<mutateRePdLikeResponse>(getMutateRePdLikeUrl(),
  {
    ...options,
    method: 'PUT',
    headers: getHeaders({ 'Content-Type': 'application/json' }, options?.headers),
    body: JSON.stringify(mutateRePdLikeBody)
  }
);}





export const getMutateRePdLikeMutationKey = () => ['mutateRePdLike'] as const;

export const getMutateRePdLikeMutationOptions = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mutateRePdLike>>, TError,MutateRePdLikeMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof mutateRePdLike>>, TError,MutateRePdLikeMutationVariables, TContext> => {

const mutationKey = getMutateRePdLikeMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof mutateRePdLike>>, MutateRePdLikeMutationVariables> = (props) => {
          const {data} = props ?? {};

          return  mutateRePdLike(data,requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type MutateRePdLikeMutationResult = NonNullable<Awaited<ReturnType<typeof mutateRePdLike>>>
    export type MutateRePdLikeMutationBody = MutateRePdLikeBody | undefined
    export type MutateRePdLikeMutationError = unknown
    export type MutateRePdLikeMutationVariables = {data?: MutateRePdLikeBody}

    export const useMutateRePdLike = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof mutateRePdLike>>, TError,MutateRePdLikeMutationVariables, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof mutateRePdLike>>,
        TError,
        MutateRePdLikeMutationVariables,
        TContext
      > => {
      return useMutation(getMutateRePdLikeMutationOptions(options), queryClient);
    }

export type fetchNotificationUnreadCountResponse200 = {
  data: FetchNotificationUnreadCount200
  status: 200
}

export type fetchNotificationUnreadCountResponseSuccess = (fetchNotificationUnreadCountResponse200) & {
  headers: Headers;
};
;

export type fetchNotificationUnreadCountResponse = (fetchNotificationUnreadCountResponseSuccess)

export const getFetchNotificationUnreadCountUrl = () => {




  return `/api/notifications/unread-count`
}

export const fetchNotificationUnreadCount = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<fetchNotificationUnreadCountResponse> => {

  return orvalFetch<fetchNotificationUnreadCountResponse>(getFetchNotificationUnreadCountUrl(),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchNotificationUnreadCountQueryKey = () => {
    return [
    `/api/notifications/unread-count`
    ] as const;
    }


export const getFetchNotificationUnreadCountQueryOptions = <TData = Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError = unknown>( options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchNotificationUnreadCountQueryKey();



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>> = ({ signal }) => fetchNotificationUnreadCount({ signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchNotificationUnreadCountQueryResult = NonNullable<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>>
export type FetchNotificationUnreadCountQueryError = unknown


export function useFetchNotificationUnreadCount<TData = Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError = unknown>(
  options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchNotificationUnreadCount>>,
          TError,
          Awaited<ReturnType<typeof fetchNotificationUnreadCount>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchNotificationUnreadCount<TData = Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchNotificationUnreadCount>>,
          TError,
          Awaited<ReturnType<typeof fetchNotificationUnreadCount>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchNotificationUnreadCount<TData = Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchNotificationUnreadCount<TData = Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError = unknown>(
  options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotificationUnreadCount>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchNotificationUnreadCountQueryOptions(options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type fetchNotificationsResponse200 = {
  data: FetchNotifications200
  status: 200
}

export type fetchNotificationsResponseSuccess = (fetchNotificationsResponse200) & {
  headers: Headers;
};
;

export type fetchNotificationsResponse = (fetchNotificationsResponseSuccess)

export const getFetchNotificationsUrl = (params?: FetchNotificationsParams,) => {
  const normalizedParams = new URLSearchParams();

  Object.entries(params || {}).forEach(([key, value]) => {

    if (value !== undefined) {
      normalizedParams.append(key, value === null ? 'null' : String(value))
    }
  });

  const stringifiedParams = normalizedParams.toString();

  return stringifiedParams.length > 0 ? `/api/notifications?${stringifiedParams}` : `/api/notifications`
}

export const fetchNotifications = async (params?: FetchNotificationsParams, options?: Parameters<typeof orvalFetch>[1]): Promise<fetchNotificationsResponse> => {

  return orvalFetch<fetchNotificationsResponse>(getFetchNotificationsUrl(params),
  {
    ...options,
    method: 'GET'


  }
);}





export const getFetchNotificationsQueryKey = (params?: FetchNotificationsParams,) => {
    return [
    `/api/notifications`, ...(params ? [params] : [])
    ] as const;
    }


export const getFetchNotificationsQueryOptions = <TData = Awaited<ReturnType<typeof fetchNotifications>>, TError = unknown>(params?: FetchNotificationsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotifications>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
) => {

const {query: queryOptions, request: requestOptions} = options ?? {};

  const queryKey =  queryOptions?.queryKey ?? getFetchNotificationsQueryKey(params);



    const queryFn: QueryFunction<Awaited<ReturnType<typeof fetchNotifications>>> = ({ signal }) => fetchNotifications(params, { signal, ...requestOptions });





   return  { queryKey, queryFn, ...queryOptions} as UseQueryOptions<Awaited<ReturnType<typeof fetchNotifications>>, TError, TData> & { queryKey: DataTag<QueryKey, TData, TError> }
}

export type FetchNotificationsQueryResult = NonNullable<Awaited<ReturnType<typeof fetchNotifications>>>
export type FetchNotificationsQueryError = unknown


export function useFetchNotifications<TData = Awaited<ReturnType<typeof fetchNotifications>>, TError = unknown>(
 params: undefined |  FetchNotificationsParams, options: { query:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotifications>>, TError, TData>> & Pick<
        DefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchNotifications>>,
          TError,
          Awaited<ReturnType<typeof fetchNotifications>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  DefinedUseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchNotifications<TData = Awaited<ReturnType<typeof fetchNotifications>>, TError = unknown>(
 params?: FetchNotificationsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotifications>>, TError, TData>> & Pick<
        UndefinedInitialDataOptions<
          Awaited<ReturnType<typeof fetchNotifications>>,
          TError,
          Awaited<ReturnType<typeof fetchNotifications>>
        > , 'initialData'
      >, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchNotifications<TData = Awaited<ReturnType<typeof fetchNotifications>>, TError = unknown>(
 params?: FetchNotificationsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotifications>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
  ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> }
export function useFetchNotifications<TData = Awaited<ReturnType<typeof fetchNotifications>>, TError = unknown>(
 params?: FetchNotificationsParams, options?: { query?:Partial<UseQueryOptions<Awaited<ReturnType<typeof fetchNotifications>>, TError, TData>>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient
 ):  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> } {

  const queryOptions = getFetchNotificationsQueryOptions(params,options)

  const query = useQuery(queryOptions, queryClient) as  UseQueryResult<TData, TError> & { queryKey: DataTag<QueryKey, TData, TError> };

  return withQueryKey(query, queryOptions.queryKey);
}







export type markNotificationsSeenResponse200 = {
  data: MarkNotificationsSeen200
  status: 200
}

export type markNotificationsSeenResponseSuccess = (markNotificationsSeenResponse200) & {
  headers: Headers;
};
;

export type markNotificationsSeenResponse = (markNotificationsSeenResponseSuccess)

export const getMarkNotificationsSeenUrl = () => {




  return `/api/notifications/seen`
}

export const markNotificationsSeen = async ( options?: Parameters<typeof orvalFetch>[1]): Promise<markNotificationsSeenResponse> => {

  return orvalFetch<markNotificationsSeenResponse>(getMarkNotificationsSeenUrl(),
  {
    ...options,
    method: 'POST'


  }
);}





export const getMarkNotificationsSeenMutationKey = () => ['markNotificationsSeen'] as const;

export const getMarkNotificationsSeenMutationOptions = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof markNotificationsSeen>>, TError,void, TContext>, request?: SecondParameter<typeof orvalFetch>}
): UseMutationOptions<Awaited<ReturnType<typeof markNotificationsSeen>>, TError,void, TContext> => {

const mutationKey = getMarkNotificationsSeenMutationKey();
const {mutation: mutationOptions, request: requestOptions} = options ?
      options.mutation && 'mutationKey' in options.mutation && options.mutation.mutationKey ?
      options
      : {...options, mutation: {...options.mutation, mutationKey}}
      : {mutation: { mutationKey, }, request: undefined};




      const mutationFn: MutationFunction<Awaited<ReturnType<typeof markNotificationsSeen>>, void> = () => {


          return  markNotificationsSeen(requestOptions)
        }






  return  { mutationFn, ...mutationOptions }}

    export type MarkNotificationsSeenMutationResult = NonNullable<Awaited<ReturnType<typeof markNotificationsSeen>>>

    export type MarkNotificationsSeenMutationError = unknown


    export const useMarkNotificationsSeen = <TError = unknown,
    TContext = unknown>(options?: { mutation?:UseMutationOptions<Awaited<ReturnType<typeof markNotificationsSeen>>, TError,void, TContext>, request?: SecondParameter<typeof orvalFetch>}
 , queryClient?: QueryClient): UseMutationResult<
        Awaited<ReturnType<typeof markNotificationsSeen>>,
        TError,
        void,
        TContext
      > => {
      return useMutation(getMarkNotificationsSeenMutationOptions(options), queryClient);
    }

