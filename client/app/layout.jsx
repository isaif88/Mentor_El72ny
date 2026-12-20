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
    icon: [
      { url: '/favicon.png?v=2', type: 'image/png', sizes: '256x256' },
      { url: '/icon.png?v=2', type: 'image/png', sizes: '256x256' },
    ],
    shortcut: '/favicon.png?v=2',
    apple: '/favicon.png?v=2',
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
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
              <main className="flex-1 flex flex-col animate-fi">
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
