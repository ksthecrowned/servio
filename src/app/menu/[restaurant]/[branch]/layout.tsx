import { Fraunces, Geist } from "next/font/google";

import { CartProvider } from "@/components/menu/cart-provider";

import "../../guest.css";

// Ink & Porcelain: Geist for UI chrome, Fraunces for food display titles.
const guestSans = Geist({
  subsets: ["latin"],
  variable: "--font-guest-sans",
});

const guestDisplay = Fraunces({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-guest-display",
});

const FONT_VARIABLES = [guestSans, guestDisplay].map((font) => font.variable).join(" ");

export default function MenuLayout({ children }: LayoutProps<"/menu/[restaurant]/[branch]">) {
  return (
    <CartProvider>
      <div className={`${FONT_VARIABLES} guest-app`}>
        <div className="app-shell">{children}</div>
      </div>
    </CartProvider>
  );
}
