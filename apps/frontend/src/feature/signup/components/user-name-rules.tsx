import { Check, X } from "lucide-react";
import { m, useReducedMotionConfig } from "motion/react";
import { EASE_OUT, NORMAL_SECONDS } from "@/components/elements/motion-timing";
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

function RuleMark({ status }: Pick<RuleProps, "status">) {
  const reducesMotion = useReducedMotionConfig();
  if (status === "waiting") {
    return (
      <span
        aria-hidden="true"
        className="size-5 shrink-0 rounded-full border border-dashed border-foreground/60"
      />
    );
  }
  const Icon = status === "met" ? Check : X;
  return (
    <m.span
      animate={{ opacity: 1, scale: 1 }}
      aria-hidden="true"
      className={cn(
        "inline-grid size-5 shrink-0 place-items-center rounded-full text-white",
        status === "met" ? "bg-primary-700" : "bg-red-700",
      )}
      initial={{ opacity: 0, scale: reducesMotion ? 1 : 0.5 }}
      key={status}
      transition={{ duration: NORMAL_SECONDS, ease: EASE_OUT }}
    >
      <Icon className="size-3.5" strokeWidth={3} />
    </m.span>
  );
}

function Rule({ label, status, brokenText }: RuleProps) {
  return (
    <li
      className={cn(
        "flex items-start gap-2 transition-colors",
        status === "waiting" && "text-foreground/70",
        status === "met" &&
          "font-medium text-primary-800 dark:text-primary-200",
        status === "broken" && "font-medium text-red-700 dark:text-red-300",
      )}
    >
      <RuleMark status={status} />
      <span>
        {label}
        {status === "broken" ? (
          <span className="block">{brokenText}</span>
        ) : null}
      </span>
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
    <ul className="grid gap-1.5 px-1 text-sm" id={formDescriptionId}>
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
