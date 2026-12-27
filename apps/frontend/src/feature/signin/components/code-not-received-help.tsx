import { FolderSearch } from "lucide-react";

export function CodeNotReceivedHelp() {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-foreground/5 px-2.5 py-2 text-xs leading-relaxed">
      <FolderSearch aria-hidden="true" className="size-4 shrink-0" />
      <p>
        <span className="block font-medium">届かないときは</span>
        <span className="inline-block">迷惑メールと</span>
        <span className="inline-block">「プロモーション」を確認</span>
      </p>
    </div>
  );
}
