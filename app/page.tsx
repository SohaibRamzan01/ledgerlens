import { existsSync } from "node:fs";
import path from "node:path";
import { LedgerLens } from "@/components/invoices/ledgerlens";
import { hasKey } from "@/lib/lab/gemini";
import samples from "@/data/samples/invoices.json";
export const dynamic = "force-dynamic";

export default function Home() {
  const availableImages = samples
    .filter((s) => existsSync(path.join(process.cwd(), "public", s.image)))
    .map((s) => s.id);
  return <LedgerLens liveEnabled={hasKey()} availableImages={availableImages} />;
}
