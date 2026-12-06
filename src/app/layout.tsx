import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: "MindTrace — Don't just learn it. Prove you understand it.",
  description:
    'MindTrace is a local-first, BYOK study workspace that turns your PDFs into source-grounded study sessions, adaptive quizzes, and ExplainBack comprehension checks.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} min-h-screen antialiased`}>{children}</body>
    </html>
  );
}