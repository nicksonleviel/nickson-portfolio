import { Instrument_Sans, Red_Hat_Mono, Wix_Madefor_Display } from "next/font/google";

/** Body and UI text. */
const sans = Instrument_Sans({ variable: "--font-instrument-sans", subsets: ["latin"], display: "swap" });
/** Headlines and display type. */
const display = Wix_Madefor_Display({ variable: "--font-wix-display", subsets: ["latin"], display: "swap" });
/** Technical labels, metadata and code. */
const mono = Red_Hat_Mono({ variable: "--font-red-hat-mono", subsets: ["latin"], display: "swap" });

/** Class names that define the three font CSS variables. Apply to `<html>`. */
export const fontVariables = `${sans.variable} ${display.variable} ${mono.variable}`;
