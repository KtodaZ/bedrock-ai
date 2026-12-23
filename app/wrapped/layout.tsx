import type { Metadata, Viewport } from "next";
import { display, text } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL("https://data.f3bedrock.com"),
  title: "2026 Bedrock Wrapped",
  description: "Your 2026 with F3 Bedrock, one layer per post.",
};
export const viewport: Viewport = { themeColor: "#14120F", viewportFit: "cover" };

export default function WrappedLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${text.variable}`}>{children}</div>;
}
