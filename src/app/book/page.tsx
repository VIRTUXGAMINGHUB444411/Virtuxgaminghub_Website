import { Suspense } from "react";
import BookingScreen from "@/components/hub/Booking";

export default function BookPage() {
  return <Suspense fallback={<div className="site-width page">Loading booking…</div>}><BookingScreen /></Suspense>;
}
