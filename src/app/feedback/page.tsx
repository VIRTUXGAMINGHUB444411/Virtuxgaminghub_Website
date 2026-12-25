import { redirect } from "next/navigation";
import { address } from "@virtux/shared/lib/services";

export default function FeedbackPage() {
  redirect(address("/feedback"));
}
