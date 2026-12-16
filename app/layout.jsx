import './globals.css';
import { AuthProvider } from '../context/AuthContext.jsx';
import { ContestModeProvider } from '../context/ContestModeContext.jsx';
import { ThemeProvider } from '../context/ThemeContext.jsx';
import { Navbar } from '../components/Navbar.jsx';
import { Footer } from '../components/Footer.jsx';
import { ContestBanner } from '../components/ContestBanner.jsx';

export const metadata = {
  title: 'Mentor El72ny — Competitive Programming Mentorship for BATU ICPC',
  description: 'Competitive programming mentorship for BATU ICPC',
  icons: {
    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%239A4A00"/><stop offset="60%" stop-color="%239A4A00"/><stop offset="100%" stop-color="%23FBBF24"/></linearGradient></defs><rect width="64" height="64" fill="url(%23g)"/><text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-family="Arial, sans-serif" font-size="40" font-weight="bold" fill="%23FFFFFF">M</text></svg>',
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('el72ny_theme') || localStorage.getItem('darkMode');
    var isLight = saved === 'light' || saved === 'false';
    if (isLight) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className="min-h-screen flex flex-col bg-light-background dark:bg-dark-background text-light-on-surface dark:text-dark-on-surface font-body transition-colors duration-state-change overflow-x-hidden"
        suppressHydrationWarning
      >
        <ThemeProvider>
          <AuthProvider>
            <ContestModeProvider>
              <ContestBanner />
              <Navbar />
              <main className="flex-1 flex flex-col">
                {children}
              </main>
              <Footer />
            </ContestModeProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
