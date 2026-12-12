import { Receipt } from "@/components/hub/Receipt";

export default async function ReceiptPage({ params }: { params: Promise<{ invoiceId: string }> }) {
  const { invoiceId } = await params;
  return <Receipt invoiceId={invoiceId} />;
}
