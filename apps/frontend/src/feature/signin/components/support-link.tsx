import { Button } from "@/components/ui/button";

interface SupportLinkProps {
  onClick: () => void;
}

export function SupportLink({ onClick }: SupportLinkProps) {
  return (
    <Button
      className="h-10 justify-self-center px-3 text-xs font-normal text-foreground/70 hover:translate-y-0 hover:text-foreground"
      onClick={onClick}
      type="button"
      variant="link"
    >
      メールが使えない方
    </Button>
  );
}
