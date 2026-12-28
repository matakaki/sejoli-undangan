import { AuthForm } from "@/components/auth-form";
import { SiteHeader } from "@/components/site-header";
import { safeReturn } from "@/lib/creator";

export default async function Register({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const query = await searchParams;
  return <><SiteHeader /><main className="auth-shell"><AuthForm register next={safeReturn(query.next)} callbackError={false} /></main></>;
}
