import type { Metadata, Viewport } from "next";
import { display, text } from "./fonts";

export const metadata: Metadata = {
  metadataBase: new URL("https://data.f3bedrock.com"),
  title: "2026 Bedrock Wrapped",
  description: "Dig up your 2026 with F3 Bedrock.",
};
export const viewport: Viewport = { themeColor: "#0A0908", viewportFit: "cover" };

export default function WrappedLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${display.variable} ${text.variable}`}>{children}</div>;
}
