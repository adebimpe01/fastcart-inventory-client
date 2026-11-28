import { CheckCircle2 } from "lucide-react";
import Image from "next/image";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-gradient-to-br from-navy-900 via-navy-800 to-brand-700 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <Image
            src="/fastcart-logo.svg"
            alt="FastCart logo"
            width={180}
            height={48}
            priority
            className="h-12 w-auto"
          />
          <p className="text-xs text-blue-200">Supermarket &amp; Pharmacy</p>
        </div>
        <div>
          <h2 className="text-4xl font-bold leading-tight">Smarter Inventory.<br />Greater Business Growth.</h2>
          <p className="mt-4 max-w-md text-blue-100">Manage sales, stock and employees with ease.</p>
          <ul className="mt-8 space-y-3 text-sm">
            {["Secure & Reliable", "Multi-Store Support", "Real-time Analytics"].map((t) => (
              <li key={t} className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-blue-300" />{t}</li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-blue-200">© FastCart</p>
      </div>
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
