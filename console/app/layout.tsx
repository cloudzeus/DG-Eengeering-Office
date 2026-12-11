import './globals.css';
import type { Metadata } from 'next';
import Shell from '@/app/components/Shell';

export const metadata: Metadata = {
  title: 'DG Office Console',
  description: 'Τοπικό κέντρο συντονισμού & αποφάσεων του DG Engineering Office',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="el" data-theme="light">
      <body className="text-neutral-90 antialiased"><Shell>{children}</Shell></body>
    </html>
  );
}
