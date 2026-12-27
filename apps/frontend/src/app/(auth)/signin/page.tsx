import { redirect } from "next/navigation";

import { SignInForm } from "@/feature/signin/components/signin-form";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import { getCurrentUser } from "@/lib/auth/server";

export default async function SignInPage() {
  const user = AUTH_MOCKING ? null : await getCurrentUser();

  if (user) redirect("/");

  return <SignInForm />;
}
