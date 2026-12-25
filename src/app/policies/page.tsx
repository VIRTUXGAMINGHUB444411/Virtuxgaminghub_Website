import { Suspense } from "react";
import { PageHeading } from "@virtux/shared/components/hub/ui";
import { Policies, PolicySections } from "@virtux/shared/components/Policies";

export default function PoliciesPage() {
  return <div className="site-width page">
    <PageHeading title={<>Booking, Refund and <i>P</i>rivacy Policies</>} detail="The café rules, payments and refunds, and how we look after your details." />
    <Suspense fallback={<div className="policies" lang="en"><PolicySections language="en" /></div>}><Policies /></Suspense>
  </div>;
}
