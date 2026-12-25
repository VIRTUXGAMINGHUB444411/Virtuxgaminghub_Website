import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { address } from "@virtux/shared/lib/services";

export const metadata: Metadata = { title: "Feedback | VIRTUXGAMINGHUB", robots: { index: false, follow: true } };

export default function FeedbackPage() {
  redirect(address("/feedback"));
}
