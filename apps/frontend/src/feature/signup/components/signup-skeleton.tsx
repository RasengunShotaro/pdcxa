import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { LOGIN_FIELD_CLASS } from "@/feature/signin/components/login-scene/login-field";
import { cn } from "@/lib/utils";

interface SignupSkeletonProps {
  isChecking: boolean;
}

const FIELD_CLASS = cn(LOGIN_FIELD_CLASS, "opacity-60");

export function SignupSkeleton({ isChecking }: SignupSkeletonProps) {
  return (
    <div aria-busy={isChecking} className="grid gap-4">
      <p
        className="flex h-10 items-center gap-2 px-1 text-sm font-medium"
        role="status"
      >
        {isChecking ? (
          <>
            <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            招待を確かめています
          </>
        ) : null}
      </p>
      <div aria-hidden="true" className="grid gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Skeleton className={FIELD_CLASS} />
          <Skeleton className={FIELD_CLASS} />
        </div>
        <Skeleton className={FIELD_CLASS} />
        <Skeleton className={FIELD_CLASS} />
      </div>
    </div>
  );
}
