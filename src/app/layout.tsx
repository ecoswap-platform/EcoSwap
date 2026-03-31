import { Figtree } from "next/font/google";
import "./globals.css";
import ThemeScript       from "@/components/ThemeScript";
import ThemeProvider     from "@/components/ThemeProvider";
import { UserProvider }     from "@/providers/user.context";
import { LanguageProvider } from "@/providers/language.context";
import ChatWidget           from "@/components/ai/ChatWidget";

// Figtree is a Google Font — no Vercel-only packages needed
const figtree = Figtree({
    subsets: ["latin"],
    variable: "--font-sans",
    display: "swap",
});

export const metadata = {
    title: "EcoSwap",
    description: "Trade what you have. Discover what you need.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" className={`${figtree.variable} w-full h-full`} suppressHydrationWarning>
            <head>
                <ThemeScript />
            </head>
            <body className={`${figtree.variable} antialiased h-full w-full`}>
                <ThemeProvider>
                    <LanguageProvider>
                        <UserProvider>
                            {children}
                            {/* EcoSwap AI Assistant — floating chat widget */}
                            <ChatWidget />
                        </UserProvider>
                    </LanguageProvider>
                </ThemeProvider>
            </body>
        </html>
    );
}
