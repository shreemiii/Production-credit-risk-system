import type { Metadata } from "next";

import { Dashboard } from "@/ui/dashboard";

export const metadata: Metadata = { title: "Dashboard", description: "Pick a batch of applicants and see what the credit model decided, what it cost, what changed in the data and who was treated differently." };

export default function Page() {
  return <Dashboard />;
}
