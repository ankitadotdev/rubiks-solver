import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "CubeSolver Pro | Solve Any Rubik's Cube in Seconds",
  description:
    "Enter your cube colors and watch a realistic 3D cube solve itself step by step. Premium Rubik's Cube solving platform with animated solutions, learn mode, and camera scanning.",
  keywords: [
    "Rubik's Cube",
    "Cube Solver",
    "3D Cube",
    "Puzzle Solver",
    "Rubik Solution",
    "Step by Step",
  ],
  openGraph: {
    title: "CubeSolver Pro | Solve Any Rubik's Cube in Seconds",
    description:
      "Enter your cube colors and watch a realistic 3D cube solve itself step by step.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-theme="dark" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
