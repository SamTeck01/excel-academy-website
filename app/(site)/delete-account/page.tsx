import type { Metadata } from "next";
import { DeleteAccount } from "@/components/DeleteAccount";

export const metadata: Metadata = {
  title: "Delete your account | Excel Academy",
  description: "Permanently delete your Excel Academy account and personal data.",
};
export default function Page() {
  return <DeleteAccount />;
}
