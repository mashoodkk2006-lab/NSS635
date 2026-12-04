import Link from "next/link";
import { ArrowLeft, FileSearch } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F5F0] px-4 py-16 text-center text-[#1E2421]">
      <div className="max-w-md rounded-3xl border border-[#E4DFD4] bg-white p-8 shadow-[0_20px_50px_-28px_rgba(22,58,44,0.22)] sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E7EFEA] text-[#163A2C]">
          <FileSearch className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.24em] text-[#B8974A]">
          404 · Page Not Found
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#163A2C]">
          Resource Unavailable
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[#55605A]">
          The requested page could not be found. Please check the link or scan the official QR code again.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center gap-2 rounded-xl bg-[#163A2C] px-5 py-2.5 text-sm font-medium text-[#F7F5F0] transition hover:bg-[#0F2A1F]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Return Home
        </Link>
      </div>
    </div>
  );
}
