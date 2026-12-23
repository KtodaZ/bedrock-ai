import localFont from "next/font/local";

// Both SIL Open Font License 1.1; see the OFL files beside them.
export const display = localFont({
  src: "./fonts/Anybody.woff2",
  weight: "700 900",
  declarations: [{ prop: "font-stretch", value: "50% 150%" }],
  variable: "--wrapped-display",
  display: "block",
});
export const text = localFont({
  src: "./fonts/InstrumentSans.woff2",
  weight: "400 700",
  variable: "--wrapped-text",
  display: "swap",
});
