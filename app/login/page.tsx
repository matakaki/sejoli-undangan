import { AuthForm } from "@/components/auth-form";
import { SiteHeader } from "@/components/site-header";
import { safeReturn } from "@/lib/creator";

export default async function Login({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const query = await searchParams;
  return <><SiteHeader /><main className="auth-shell"><AuthForm register={false} next={safeReturn(query.next)} callbackError={query.error === "callback"} /></main></>;
}
