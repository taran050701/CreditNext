import "./globals.css";
import { ReactNode } from "react";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-daybreak-gradient min-h-screen bg-white text-slate-900">
        {children}
      </body>
    </html>
  );
}
