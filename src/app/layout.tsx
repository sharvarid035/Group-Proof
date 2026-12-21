import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GroupProof — Fair Contribution Evidence & Viva Review",
  description:
    "Academic group project contribution ledger, invisible work recognition, Red Zone health monitoring, and role-separated AI viva preparation.",
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('gp-theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-[#f6f7f5] text-[#102420] dark:bg-[#0b100f] dark:text-[#eef3f1] transition-colors">
        {children}
      </body>
    </html>
  );
}
