import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { getSession } from "@/lib/session";
import { isSeoLocale } from "@/lib/seo-locales";

export default async function PublicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();

  const session = await getSession();
  const user = session?.user
    ? { name: session.user.name, email: session.user.email }
    : null;

  return (
    <div className="mx-auto flex min-h-dvh w-full flex-col sm:w-[90%] lg:w-[85%]">
      <PublicHeader lang={lang} user={user} />
      <main className="flex-1 px-4 py-8 sm:px-6">{children}</main>
      <PublicFooter lang={lang} />
    </div>
  );
}
