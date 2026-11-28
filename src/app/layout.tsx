import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/shell/AppShell';

export const metadata: Metadata = {
  title: 'Munshi',
  description:
    'Boliye, dikhaiye, likhiye. Speak it, show it, write it. Real writing assistant for official letters, emails, grievances, and creative writing.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F6F2] text-[#25231F] antialiased selection:bg-[#B66B45] selection:text-white">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
