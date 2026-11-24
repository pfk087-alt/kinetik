import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";
import { getSession } from "@/lib/auth";
import { testPaymentsAllowed } from "@/lib/settings";
import { companyInfo } from "@/lib/company";
import { CartProvider } from "@/components/cart-provider";
import { SiteChrome } from "@/components/site-chrome";

export const metadata: Metadata = {
  title: {
    default: "KINETIK — Ropa deportiva personalizada",
    template: "%s · KINETIK",
  },
  description:
    "Diseña tu ropa deportiva, previsualízala en tiempo real y recíbela en casa. Fabricación bajo demanda, sin mínimos. Camisetas, sudaderas, leggings, shorts y equipaciones.",
  keywords: ["ropa deportiva personalizada", "equipaciones", "print on demand", "KINETIK"],
  openGraph: {
    title: "KINETIK — Custom sportswear",
    description: "Diseña, previsualiza y pide ropa deportiva personalizada fabricada bajo demanda.",
    type: "website",
  },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  const testMode =
    testPaymentsAllowed() ||
    (process.env.PRINTFUL_TEST_MODE !== "false" || !process.env.PRINTFUL_API_KEY);

  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <CartProvider>
          <SiteChrome user={session} testMode={testMode} company={companyInfo()}>
            {children}
          </SiteChrome>
          <Toaster
            theme="dark"
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#121820",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#f4f4f5",
              },
            }}
          />
        </CartProvider>
      </body>
    </html>
  );
}
