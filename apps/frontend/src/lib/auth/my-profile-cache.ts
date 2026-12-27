import type { Query, QueryClient } from "@tanstack/react-query";
import { type fetchMe, getFetchMeQueryKey } from "@/schema/api";
import type { FetchMe200 } from "@/schema/models";

interface 変更後の自分の情報を表示するInput {
  readonly queryClient: QueryClient;
  readonly changes: Partial<FetchMe200>;
}

export const 変更後の自分の情報を表示する = ({
  queryClient,
  changes,
}: 変更後の自分の情報を表示するInput): void => {
  queryClient.setQueryData<Awaited<ReturnType<typeof fetchMe>>>(
    getFetchMeQueryKey(),
    (shown) => {
      if (shown?.status !== 200) {
        return shown;
      }
      const isSamePerson =
        changes.id === undefined || changes.id === shown.data.id;
      return isSamePerson
        ? { ...shown, data: { ...shown.data, ...changes } }
        : shown;
    },
  );
};

const [MY_PROFILE] = getFetchMeQueryKey();

const isOtherThanMyProfile = ({ queryKey }: Query): boolean =>
  queryKey[0] !== MY_PROFILE;

export const 自分の情報のほかを取り直す = async (
  queryClient: QueryClient,
): Promise<void> => {
  queryClient.removeQueries({
    type: "inactive",
    predicate: isOtherThanMyProfile,
  });
  await queryClient.invalidateQueries({ predicate: isOtherThanMyProfile });
};
