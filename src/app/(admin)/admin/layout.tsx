import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { MotionProvider } from "@/components/shared/reveal";
import { Toaster } from "@/components/ui/toaster";
import "../../globals.css";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/** The admin always uses the default emerald dark theme so it stays readable
 *  regardless of what the administrator is configuring for visitors. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      data-scroll-behavior="smooth"
      lang="en"
      data-preset="emerald"
      data-mode="dark"
      data-grid="off"
      data-texture="off"
      data-motion="subtle"
      className={`${fontVariables} h-full antialiased`}
    >
      <body className="min-h-full">
        <MotionProvider>{children}</MotionProvider>
        <Toaster />
      </body>
    </html>
  );
}
