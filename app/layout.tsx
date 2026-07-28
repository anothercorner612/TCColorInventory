import './globals.css';

export const metadata = {
  title: 'This Corner | Color Desk',
  description: 'Client color formulas and inventory tracking for This Corner',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
