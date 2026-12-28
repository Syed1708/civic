import Link from "next/link";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

export function AuthHero({
  title,
  body,
  footnote,
  align = "start",
}: {
  title: string;
  body: string;
  footnote: string;
  align?: "start" | "end";
}) {
  return (
    <div className="relative hidden overflow-hidden bg-stone-950 lg:block">
      <div
        aria-hidden
        className="absolute inset-0 [background:radial-gradient(65%_55%_at_72%_8%,oklch(0.55_0.15_42/0.55),transparent_65%),radial-gradient(45%_45%_at_12%_92%,oklch(0.4_0.08_65/0.32),transparent_70%)]"
      />
      <div aria-hidden className="pinstripe pinstripe-light absolute inset-0 opacity-70" />
      <div className="relative flex h-full flex-col justify-between p-10 text-white xl:p-12">
        <div className={cn("flex", align === "end" && "justify-end")}>
          <Link href="/" className="[&_span]:text-white">
            <Logo />
          </Link>
        </div>

        <div className="max-w-md">
          <div aria-hidden className="mb-6 h-1 w-12 rounded-full bg-brand-400" />
          <p className="font-display text-[2.4rem] font-medium leading-[1.12] tracking-tight text-balance text-white">
            {title}
          </p>
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-stone-300">{body}</p>
        </div>

        <p className="text-xs tracking-wide text-stone-400">{footnote}</p>
      </div>
    </div>
  );
}
