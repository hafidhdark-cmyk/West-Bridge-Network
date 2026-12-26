import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact News Bureau',
  description:
    'Contact the West Bridge News editorial bureau for news tips, press releases, corrections, or advertising partnerships.',
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
