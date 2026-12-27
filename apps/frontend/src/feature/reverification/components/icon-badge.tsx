import type { LucideIcon } from "lucide-react";

interface IconBadgeProps {
  icon: LucideIcon;
}

export function IconBadge({ icon: Icon }: IconBadgeProps) {
  return (
    <span
      aria-hidden="true"
      className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-soft text-brand-ink"
    >
      <Icon className="size-7" />
    </span>
  );
}
