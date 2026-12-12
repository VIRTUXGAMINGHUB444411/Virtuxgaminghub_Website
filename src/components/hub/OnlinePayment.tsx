"use client";

import { CreditCard } from "lucide-react";
import { useHub, useSubmit } from "./client";
import { Note } from "./ui";

type Result = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type Options = {
  key: string; order_id: string; amount: number; currency: "INR"; name: string; description: string;
  prefill: { name: string; email: string; contact: string }; handler: (result: Result) => void; modal: { ondismiss: () => void };
};
type Checkout = typeof window & { Razorpay?: new (options: Options) => { open(): void } };
type Intent = { key: string; order: string; amount: number; name: string; user: { name: string; email: string; phone: string } };
let loading: Promise<void> | null = null;
function loadCheckout() {
  if ((window as Checkout).Razorpay) return Promise.resolve();
  if (!loading) loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); loading = null; reject(new Error("Checkout could not be loaded.")); };
    document.head.append(script);
  });
  return loading;
}
export function OnlinePayment({ id, kind }: { id: string; kind: "advance" | "invoice" }) {
  const { data, run } = useHub();
  const form = useSubmit();
  if (!data.integrations?.payments || data.user?.role !== "Customer") return null;
  return <div className="stack"><button className="button primary small" type="button" disabled={form.busy} onClick={async () => {
    const result = await form.submit(async () => {
      await loadCheckout();
      const intent = await run<Intent>("payment.begin", { id, kind });
      const Razorpay = (window as Checkout).Razorpay;
      if (!Razorpay) throw new Error("Checkout is unavailable.");
      const completed = await new Promise<Result | null>(resolve => {
        const checkout = new Razorpay({ key: intent.key, order_id: intent.order, amount: intent.amount, currency: "INR",
          name: intent.name, description: `${kind === "advance" ? "Booking advance" : "Invoice"} ${id}`,
          prefill: { name: intent.user.name, email: intent.user.email, contact: intent.user.phone },
          handler: result => resolve(result), modal: { ondismiss: () => resolve(null) },
        });
        checkout.open();
      });
      if (!completed) return { dismissed: true, settled: false };
      return run<{ settled: boolean; dismissed?: boolean }>("payment.confirm", {
        order: completed.razorpay_order_id, payment: completed.razorpay_payment_id, signature: completed.razorpay_signature,
      });
    });
    if (result && typeof result === "object" && !result.dismissed) form.setMessage(result.settled ? "Payment confirmed." : "Payment submitted. Your balance updates when the provider confirms it.");
  }}><CreditCard size={17} /> {kind === "advance" ? "Pay booking advance" : "Pay online"}</button>
  <Note error={form.error} message={form.message} /></div>;
}
