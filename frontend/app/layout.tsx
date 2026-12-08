import "./globals.css";
import "@fontsource/inter/400.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/jetbrains-mono/400.css";
import { Shell } from "./workspace";
export const metadata = {
  title: "TracePix — Digital Image Compression Forensics",
  description: "Analisis jejak pemrosesan citra secara lokal",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
