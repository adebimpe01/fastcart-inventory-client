"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, ChevronRight, Crown, HelpCircle, X } from "lucide-react";
import Image from "next/image";
import { NAV, canSee } from "@/lib/nav";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/format";

export function Sidebar({ collapsed, onToggle, mobileOpen, onClose }: {
  collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onClose: () => void;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const items = NAV.filter((i) => user && canSee(i, user.role, user.permissions));

  const content = (isMobile: boolean) => {
    const slim = collapsed && !isMobile;
    return (
      <div className="flex h-full flex-col bg-navy-800 text-slate-300">
        <div className={cn("flex items-center gap-3 px-5 py-5", slim && "justify-center px-2")}>
          <Image
            src="/fastcart-logo.svg"
            alt="FastCart logo"
            width={150}
            height={42}
            priority
            className={cn("h-10 w-auto shrink-0", slim && "h-9 w-9 object-contain")}
          />
          {!slim && (
            <div className="leading-tight">
              <p className="text-lg font-bold text-white">FastCart</p>
              <p className="text-[11px] text-slate-400">Supermarket &amp; Pharmacy</p>
            </div>
          )}
          {isMobile && <button onClick={onClose} aria-label="Close menu" className="ml-auto rounded-lg p-2 hover:bg-white/10"><X className="h-5 w-5" /></button>}
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link key={item.href} href={item.href} onClick={onClose} title={slim ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                  active ? "bg-brand-600 text-white" : "hover:bg-white/10 hover:text-white",
                  slim && "justify-center px-0",
                )}>
                <item.icon className="h-5 w-5 shrink-0" />
                {!slim && item.label}
              </Link>
            );
          })}
        </nav>

        {!slim && (
          <div className="m-3 rounded-xl bg-white/5 p-4 text-center">
            <Crown className="mx-auto h-6 w-6 text-amber-400" />
            <p className="mt-2 text-sm font-semibold text-white">Upgrade to Pro</p>
            <p className="mt-1 text-xs text-slate-400">Unlock advanced features and grow your business.</p>
            <Link href="/subscriptions" onClick={onClose} className="mt-3 block rounded-lg bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700">Upgrade Plan</Link>
          </div>
        )}
        <div className={cn("flex items-center gap-3 border-t border-white/10 px-5 py-4 text-xs", slim && "justify-center px-2")}>
          <HelpCircle className="h-5 w-5 shrink-0" />
          {!slim && <div><p className="font-medium text-white">Need Help?</p><p className="text-slate-400">support@fastcart.com</p></div>}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop */}
      <aside className={cn("relative hidden shrink-0 transition-all duration-200 lg:block", collapsed ? "w-[76px]" : "w-64")}>
        <div className="fixed inset-y-0 left-0" style={{ width: collapsed ? 76 : 256 }}>
          {content(false)}
          <button onClick={onToggle} aria-label="Toggle sidebar"
            className="absolute -right-3 top-7 grid h-6 w-6 place-items-center rounded-full border border-slate-200 bg-white text-slate-600 shadow">
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      <div className={cn("fixed inset-0 z-40 lg:hidden", mobileOpen ? "visible" : "invisible")}>
        <div onClick={onClose} className={cn("absolute inset-0 bg-slate-900/50 transition-opacity", mobileOpen ? "opacity-100" : "opacity-0")} />
        <div className={cn("absolute inset-y-0 left-0 w-72 max-w-[85%] transition-transform duration-200", mobileOpen ? "translate-x-0" : "-translate-x-full")}>
          {content(true)}
        </div>
      </div>
    </>
  );
}
