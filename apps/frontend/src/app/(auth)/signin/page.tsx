import { SignedInRedirect } from "@/feature/signin/components/signed-in-redirect";
import { SignInForm } from "@/feature/signin/components/signin-form";

export default function SignInPage() {
  return (
    <>
      <SignedInRedirect />
      <SignInForm />
    </>
  );
}
