import { PageHeader } from "@/components/AppShell";
import { releases } from "@/lib/releases";
import type { Metadata } from "next";
import appPackage from "../../../../package.json";

export const metadata: Metadata = { title: "Release notes | Hesab" };

export default function ReleaseNotesPage() {
  return (
    <>
      <PageHeader title="Release notes" />
      <ol className="max-w-2xl space-y-4">
        {releases.map(({ version, changes }) => (
          <li key={version} className="card p-5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <h2 className="text-lg font-bold"><bdi>v{version}</bdi></h2>
              {version === appPackage.version ? <span className="text-sm text-muted">Current version</span> : null}
            </div>
            <ul className="mt-3 list-disc space-y-1.5 ps-5 text-sm text-muted">
              {changes.map((change) => <li key={change}>{change}</li>)}
            </ul>
          </li>
        ))}
      </ol>
    </>
  );
}
