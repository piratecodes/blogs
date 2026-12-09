import "@/styles/globals.css";
import { Inter, Space_Grotesk } from "next/font/google";
import { Toaster } from "react-hot-toast";
import CustomCursor from "@/components/shared/CustomCursor";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata = {
  title: {
    template: "%s | Owner Desk",
    default: "Owner Desk | Management Console",
  },
  description: "Private management workspace.",
  robots: { index: false, follow: false },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b0c10",
};

export default function DeskRootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.variable} ${spaceGrotesk.variable} font-sans bg-background text-on-background antialiased selection:bg-primary/30 selection:text-primary min-h-screen`}
      >
        <CustomCursor />
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "rgba(17, 19, 26, 0.95)",
              color: "#f1f0ea",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              backdropFilter: "blur(12px)",
            },
          }}
        />
      </body>
    </html>
  );
}
