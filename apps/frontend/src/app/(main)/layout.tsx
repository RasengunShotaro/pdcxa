import { AppShell } from "@/components/elements/app-shell";
import { PasskeyPromptGate } from "@/feature/passkey/components/passkey-prompt-gate";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <PasskeyPromptGate />
    </>
  );
}
