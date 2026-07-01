"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Persistent bottom tab bar on narrow/touch screens, sidebar on desktop
// (GDD Section 7 responsive notes).
const LINKS: { href: string; label: string; short: string }[] = [
  { href: "/", label: "Inbox", short: "Inbox" },
  { href: "/squad", label: "Squad", short: "Squad" },
  { href: "/tactics", label: "Tactics", short: "Tactics" },
  { href: "/training", label: "Training", short: "Train" },
  { href: "/free-agents", label: "Free Agents", short: "Sign" },
  { href: "/fixtures", label: "Fixtures & Results", short: "Fixtures" },
  { href: "/tables", label: "League Tables", short: "Tables" },
];

export default function Nav() {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r border-maverick-line min-h-screen p-4 gap-1 sticky top-0">
        <div className="mb-6 px-2">
          <div className="text-maverick-gold font-black text-xl tracking-tight">
            MAVERICK FC
          </div>
          <div className="text-xs text-gray-500">From nothing to the top</div>
        </div>
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
              isActive(l.href)
                ? "bg-maverick-gold text-black"
                : "text-gray-300 hover:bg-maverick-card"
            }`}
          >
            {l.label}
          </Link>
        ))}
      </aside>

      {/* Mobile / iPad bottom tab bar */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-maverick-card border-t border-maverick-line flex">
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className={`flex-1 py-3 text-center text-[11px] font-medium min-h-[44px] ${
              isActive(l.href) ? "text-maverick-gold" : "text-gray-400"
            }`}
          >
            {l.short}
          </Link>
        ))}
      </nav>
    </>
  );
}
