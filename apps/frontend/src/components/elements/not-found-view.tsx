"use client";

import { Compass, Home } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { IconCircle } from "./icon-circle";

export function NotFoundView() {
  return (
    <div className="grid min-h-96 w-full flex-1 place-items-center px-6 py-16">
      <div className="grid justify-items-center gap-6 text-center">
        <IconCircle icon={Compass} pops size="large" />
        <div className="grid gap-2">
          <p className="text-sm font-medium text-ink-3">404</p>
          <h2 className="text-2xl font-bold text-ink">
            ページが見つかりません
          </h2>
          <p className="text-base text-balance text-ink-2 [word-break:auto-phrase]">
            URLが間違っているか、ページが削除された可能性があります。
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/">
            <Home />
            ホームに戻る
          </Link>
        </Button>
      </div>
    </div>
  );
}
