import type { Metadata } from 'next';
import './globals.css';
import { AppShell } from '@/components/shell/AppShell';

export const metadata: Metadata = {
  title: 'Munshi',
  description:
    'Boliye, dikhaiye, likhiye. Speak it, show it, write it. Real writing assistant for official letters, emails, grievances, and creative writing.',
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('munshi_theme_v2');var d=t==='dark'||(t==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');var f=parseInt(localStorage.getItem('munshi_font_size_v4.0.0')||'1',10);if(!isNaN(f)&&f>=0&&f<=4){document.documentElement.style.setProperty('--munshi-font-offset',f+'px');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-munshi-bg text-munshi-foreground antialiased selection:bg-munshi-accent selection:text-white">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
