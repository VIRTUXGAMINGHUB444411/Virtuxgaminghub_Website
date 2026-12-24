import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeading } from "@virtux/shared/components/hub/ui";
import { Policies } from "@virtux/shared/components/Policies";

export const metadata: Metadata = { title: "Policies, refunds and privacy", description: "Café rules, payments and refunds, theft and damage, and how VIRTUX Gaming uses your details." };

export default function PoliciesPage() {
  return <div className="site-width page"><PageHeading title={<>Fair <i>P</i>lay.</>} detail="The café rules, payments and refunds, and how we look after your details." /><Suspense><Policies /></Suspense></div>;
}
