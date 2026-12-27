import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface IconCircleProps {
  icon: LucideIcon;
  tone?: "primary" | "problem";
  size?: "default" | "small";
}

export function IconCircle({
  icon: Icon,
  tone = "primary",
  size = "default",
}: IconCircleProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid shrink-0 place-items-center rounded-full",
        size === "default" ? "size-16" : "size-10",
        tone === "primary"
          ? "bg-primary-100 text-primary-800"
          : "bg-card text-destructive",
      )}
    >
      <Icon className={size === "default" ? "size-8" : "size-5"} />
    </span>
  );
}
