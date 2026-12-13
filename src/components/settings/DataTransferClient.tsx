"use client";

import { ImportBackupSection } from "@/components/settings/ImportBackupSection";

export function DataTransferClient({
  email,
  emailVerified,
}: {
  email: string;
  emailVerified: boolean;
}) {
  return (
    <div className="w-full space-y-6">
      <div className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <h1 className="text-2xl font-semibold tracking-tight">Settings &amp; Data</h1>
        <p className="mt-2 text-sm text-[#525252]">
          Signed in as <span className="font-medium text-[#161616]">{email}</span>{" "}
          ({emailVerified ? "Verified" : "Unverified"})
        </p>
      </div>

      <section className="rounded-md border border-[#e0e0e0] bg-white p-6 shadow-2xs">
        <h2 className="text-base font-semibold">Export Backup</h2>
        <p className="mt-1 text-sm text-[#525252]">
          Download all subjects, sections, topics, notes, resources, tasks, tags,
          and bookmarks as a versioned JSON file (max 5 MB on import).
        </p>
        <a
          href="/api/v1/export"
          className="mt-4 inline-flex h-10 items-center rounded-[3px] bg-[#0f62fe] px-5 text-sm font-medium text-white hover:bg-[#0353e9]"
        >
          Download JSON export
        </a>
      </section>

      <ImportBackupSection />
    </div>
  );
}
