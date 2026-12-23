import { connection } from "next/server";
import { loadWrappedNames } from "@/lib/wrappedSource";
import Picker from "../Picker";

export default async function FindPage() {
  await connection();
  return <Picker names={await loadWrappedNames()} />;
}
