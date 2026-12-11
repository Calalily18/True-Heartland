import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/assessment/server/db";
import { bookingUrl } from "@/lib/assessment/server/env";
import type { Evaluation } from "@/lib/assessment/server/evaluate";
import { publicResult } from "@/lib/assessment/server/publicResult";
import { ResultView } from "../../../_components/ResultView";

// A private link: never indexed, never cached.
export const metadata: Metadata = {
  title: "Your True Heartland Readiness Assessment results",
  robots: { index: false, follow: false },
};

const TOKEN = /^[A-Za-z0-9_-]{22,64}$/;

async function Result({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();
  const { data } = await db().from("assessment_submissions").select("name, result").eq("token", token).maybeSingle();
  if (!data) notFound();
  const firstName = String(data.name ?? "").trim().split(/\s+/)[0] || undefined;
  return (
    <ResultView
      r={publicResult(data.result as Evaluation)}
      firstName={firstName}
      bookingUrl={bookingUrl()}
    />
  );
}

export default function ResultPage({ params }: PageProps<"/assessment/result/[token]">) {
  return (
    <Suspense fallback={<p>Loading your results…</p>}>
      <Result params={params} />
    </Suspense>
  );
}
