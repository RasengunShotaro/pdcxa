import { redirect } from "next/navigation";

import { SignInForm } from "@/feature/signin/components/signin-form";
import { getCurrentUser } from "@/lib/auth/server";

export default async function SignInPage() {
  const user = await getCurrentUser();

  if (user) redirect("/");

  return <SignInForm />;
}
