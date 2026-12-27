import type { Metadata } from "next";
import { SignupPanel } from "@/feature/signup/components/signup-panel";

export const metadata: Metadata = {
  referrer: "no-referrer",
};

interface SignupPageProps {
  searchParams: Promise<{ token?: string | string[] }>;
}

export default async function SignupPage({ searchParams }: SignupPageProps) {
  const { token } = await searchParams;

  return (
    <SignupPanel token={typeof token === "string" && token ? token : null} />
  );
}
