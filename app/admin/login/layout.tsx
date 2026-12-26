import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Newsroom Sign In',
  robots: { index: false, follow: false },
};

export default function AdminLoginLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
