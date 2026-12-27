import { AppShell } from "@/components/elements/app-shell";
import { PasskeyPromptGate } from "@/feature/passkey/components/passkey-prompt-gate";
import { ForcedSignOutGate } from "@/feature/reverification/components/forced-sign-out-gate";
import { SignedInUserGate } from "@/feature/reverification/components/signed-in-user-gate";

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <AppShell>{children}</AppShell>
      <PasskeyPromptGate />
      <ForcedSignOutGate />
      <SignedInUserGate />
    </>
  );
}
