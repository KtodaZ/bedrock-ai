import { redirect } from "next/navigation";

/** The old name list; links to it are already out. */
export default function FindPage() {
  redirect("/wrapped");
}
