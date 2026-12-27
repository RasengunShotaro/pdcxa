import * as v from "valibot";

export const oneTimeCodeSchema = v.object({
  code: v.pipe(
    v.string(),
    v.regex(/^\d{6}$/, "確認コードは6桁の数字で入力してください"),
  ),
});

export type OneTimeCodeSchema = v.InferOutput<typeof oneTimeCodeSchema>;
