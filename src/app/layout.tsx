import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NEXUS — AI Xəbər Şəbəkəsi',
  description: 'AI dəstəkli sosial xəbər və icma platforması',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
