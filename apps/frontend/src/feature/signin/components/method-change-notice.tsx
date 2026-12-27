import { Fingerprint, Mail } from "lucide-react";
import { useId } from "react";

interface MethodChangeNoticeProps {
  supportsPasskey: boolean;
}

export function MethodChangeNotice({
  supportsPasskey,
}: MethodChangeNoticeProps) {
  const titleId = useId();
  return (
    <div
      aria-labelledby={titleId}
      className="grid gap-1.5 rounded-xl bg-foreground/5 px-3 py-2.5 text-sm max-sm:px-2"
      role="note"
    >
      <p className="font-medium" id={titleId}>
        パスワードログインは廃止しました
      </p>
      <ul className="grid gap-1 [word-break:auto-phrase] max-sm:text-xs">
        <li className="flex items-center gap-2 max-sm:gap-1.5">
          <Mail
            aria-hidden="true"
            className="size-4 shrink-0 max-sm:size-3.5"
          />
          {supportsPasskey
            ? "初回はメールでログインしてください"
            : "これからはメールでログインしてください"}
        </li>
        {supportsPasskey ? (
          <li className="flex items-center gap-2 max-sm:gap-1.5">
            <Fingerprint
              aria-hidden="true"
              className="size-4 shrink-0 max-sm:size-3.5"
            />
            次回からはパスキーでログインできます
          </li>
        ) : null}
      </ul>
    </div>
  );
}
