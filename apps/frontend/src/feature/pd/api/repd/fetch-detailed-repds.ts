import type { RePd } from "../../types";
import {
  RePdのユーザーIDリストを抽出する,
  RePdを詳細化する,
} from "../../utils/repd-data-transformer";
import { fetchUserDetails } from "../fetch-user-details";
import { fetchRawRePds } from "./fetch-raw-repds";

export const fetchDetailedRepds = async (pdId: string): Promise<RePd[]> => {
  const fetchedRePds = await fetchRawRePds(pdId);
  if (fetchedRePds.length === 0) {
    return [];
  }

  const userDetails = await fetchUserDetails(
    RePdのユーザーIDリストを抽出する(fetchedRePds),
  );

  return RePdを詳細化する(fetchedRePds, userDetails);
};
