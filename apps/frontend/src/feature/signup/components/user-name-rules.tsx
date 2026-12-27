import { Check, Circle, type LucideIcon, X } from "lucide-react";
import { useFormField } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { IDの規則に合うか確かめる, type RuleStatus } from "../user-name-rules";

interface UserNameRulesProps {
  userName: string;
}

interface RuleProps {
  label: string;
  status: RuleStatus;
  brokenText: string;
}

const ICON: Record<RuleStatus, LucideIcon> = {
  waiting: Circle,
  met: Check,
  broken: X,
};

function Rule({ label, status, brokenText }: RuleProps) {
  const Icon = ICON[status];
  return (
    <li
      className={cn(
        "flex items-center gap-1.5 transition-colors",
        status === "broken" && "font-medium text-destructive",
        status === "met" && "font-medium",
      )}
    >
      <Icon aria-hidden="true" className="size-3.5 shrink-0" />
      <span>{label}</span>
      {status === "broken" ? <span>{brokenText}</span> : null}
      {status === "met" ? (
        <span className="sr-only">満たしています</span>
      ) : null}
    </li>
  );
}

export function UserNameRules({ userName }: UserNameRulesProps) {
  const { formDescriptionId } = useFormField();
  const statuses = IDの規則に合うか確かめる(userName);
  return (
    <ul className="grid gap-1 px-1 text-xs" id={formDescriptionId}>
      <Rule
        brokenText="使えない文字があります"
        label="半角英数字と「-」「_」"
        status={statuses.characters}
      />
      <Rule
        brokenText="長すぎます"
        label="4〜64文字"
        status={statuses.length}
      />
    </ul>
  );
}
