import Link from "next/link";
import { NotFoundReporter } from "@/components/not-found-reporter";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16">
      <NotFoundReporter />
      <div className="rounded-2xl border border-[#E5EAE7] bg-white p-6 shadow-sm">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-[#78847F]">404</p>
        <h1 className="mt-2 text-2xl font-black text-[#26332F]">Page not found</h1>
        <p className="mt-2 text-sm text-[#5C6964]">This link may be outdated or the page may have moved.</p>
        <Link href="/" className="mt-4 inline-flex rounded-xl bg-[#2F6F5E] px-4 py-2 text-sm font-bold text-white">Go home</Link>
      </div>
    </main>
  );
}
