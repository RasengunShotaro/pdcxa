import Link from "next/link";
import { Linkify } from "@/components/ui/linkify";
import { 本文をメンションで分ける } from "@/feature/mention/utils/split-mentions";
import type { Mention } from "@/feature/pd/types";
import { cn } from "@/lib/utils";

interface PdBodyProps {
  content: string;
  mentions: Mention[];
  className?: string;
}

export function PdBody({ content, mentions, className }: PdBodyProps) {
  return (
    <p
      className={cn(
        "whitespace-pre-wrap break-words text-[0.9375rem] leading-[1.8] text-ink [overflow-wrap:anywhere]",
        className,
      )}
    >
      {本文をメンションで分ける({ content, mentions }).map((断片) =>
        断片.kind === "mention" ? (
          <Link
            className="relative z-[1] rounded-sm text-brand-ink underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            href={`/user/${断片.userName}`}
            key={断片.start}
          >
            @{断片.userName}
          </Link>
        ) : (
          <Linkify key={断片.start}>{断片.text}</Linkify>
        ),
      )}
    </p>
  );
}
