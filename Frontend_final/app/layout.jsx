import "./globals.css";

export const metadata = {
  title: "CurioCortex - University Learning Companion",
  description:
    "Your learning materials, understood. Your study plan, personalized. An AI-powered university learning assistant.",
  icons: {
    icon: "/images/brand/curio-logo.jpg",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen bg-curio-canvas text-curio-ink m-0 p-0">
        {children}
      </body>
    </html>
  );
}
