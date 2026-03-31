/**
 * ThemeScript — put this inside <head> in your root layout.tsx
 * It runs synchronously before any rendering, so there's zero flash.
 *
 * Usage in layout.tsx:
 *   import ThemeScript from "@/components/ThemeScript";
 *   ...
 *   <html lang="en">
 *     <head>
 *       <ThemeScript />
 *     </head>
 *     <body>
 *       <ThemeProvider>{children}</ThemeProvider>
 *     </body>
 *   </html>
 */
export default function ThemeScript() {
  const script = `
    (function() {
      try {
        var saved = localStorage.getItem('ecoswap-theme');
        var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        var isDark = saved ? saved === 'dark' : prefersDark;
        if (isDark) document.documentElement.classList.add('dark');
      } catch(e) {}
    })();
  `;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}