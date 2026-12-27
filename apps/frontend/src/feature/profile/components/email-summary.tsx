import { Mail, Pencil } from "lucide-react";
import type { Ref } from "react";
import { IconCircle } from "@/components/elements/icon-circle";
import { Button } from "@/components/ui/button";

interface EmailSummaryProps {
  email: string | null;
  changeRef: Ref<HTMLButtonElement>;
  onChange: () => void;
}

export function EmailSummary({
  email,
  changeRef,
  onChange,
}: EmailSummaryProps) {
  return (
    <div className="flex items-center gap-3">
      <IconCircle icon={Mail} size="small" />
      <p className="min-w-0 flex-1 text-base leading-normal font-medium break-all">
        {email ?? "未設定"}
      </p>
      <Button
        aria-label="メールアドレスを変更する"
        onClick={onChange}
        ref={changeRef}
        type="button"
        variant="outline"
      >
        <Pencil />
        変更する
      </Button>
    </div>
  );
}
