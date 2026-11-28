
import Image from "next/image";
import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Inventory Management",
    description:
      "Track products, monitor stock levels, manage categories and stay ahead of low-stock alerts.",
  },
  {
    number: "02",
    title: "Point of Sale",
    description:
      "Process sales, manage transactions and keep your business operations organized.",
  },
  {
    number: "03",
    title: "Employee Management",
    description:
      "Manage your team, assign roles and control access to important business operations.",
  },
  {
    number: "04",
    title: "Sales & Reports",
    description:
      "Monitor business performance, review sales activities and make informed decisions.",
  },
  {
    number: "05",
    title: "Multiple Stores",
    description:
      "Manage multiple business locations from one centralized platform.",
  },
  {
    number: "06",
    title: "Restocking & Suppliers",
    description:
      "Organize purchase orders, manage suppliers and keep your shelves stocked.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      {/* Navigation */}
      <header className="bg-navy-900 text-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5 lg:px-8">
          <Link href="/" aria-label="FastCart home">
            <Image
              src="/fastcart-logo.svg"
              alt="FastCart"
              width={150}
              height={42}
              priority
              className="h-10 w-auto"
            />
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-50 to-blue-50 px-6 py-24 lg:py-32">
        <div className="mx-auto max-w-5xl text-center">
          <span className="inline-block rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-orange-700">
            Smarter Business Management
          </span>

          <h1 className="mt-8 text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-6xl">
            Manage Your Store.
            <span className="block text-orange-500">
              Grow Your Business.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-600">
            Take control of your supermarket or pharmacy with one platform
            for inventory, sales, employees, suppliers and business
            performance.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              href="/register"
              className="rounded-lg bg-orange-500 px-8 py-4 font-semibold text-white shadow-lg transition hover:bg-orange-600"
            >
              Get started
            </Link>

            <Link
              href="/login"
              className="rounded-lg border border-slate-300 bg-white px-8 py-4 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign in to FastCart
            </Link>
          </div>

          <p className="mt-5 text-sm text-slate-500">
            Built for supermarkets and pharmacies.
          </p>
        </div>
      </section>

      {/* Features */}
      <section className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-semibold uppercase tracking-wider text-orange-500">
              Everything in one place
            </p>

            <h2 className="mt-3 text-3xl font-bold text-navy-900 sm:text-4xl">
              The tools you need to run your business
            </h2>

            <p className="mt-5 leading-7 text-slate-600">
              Simplify everyday operations and spend less time worrying
              about your store management.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <article
                key={feature.number}
                className="rounded-2xl border border-slate-200 bg-white p-7 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <span className="text-sm font-bold text-orange-500">
                  {feature.number}
                </span>

                <h3 className="mt-4 text-xl font-bold text-navy-900">
                  {feature.title}
                </h3>

                <p className="mt-3 leading-7 text-slate-600">
                  {feature.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="bg-navy-900 px-6 py-20 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl font-bold sm:text-4xl">
            Ready to manage your business smarter?
          </h2>

          <p className="mt-5 leading-7 text-blue-100">
            Bring your inventory, sales and business operations together
            with FastCart.
          </p>

          <Link
            href="/register"
            className="mt-8 inline-block rounded-lg bg-orange-500 px-8 py-4 font-semibold text-white transition hover:bg-orange-600"
          >
            Create your account
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 text-sm text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} FastCart. All rights reserved.</p>
          <p>Smarter Inventory. Greater Business Growth.</p>
        </div>
      </footer>
    </main>
  );
}
