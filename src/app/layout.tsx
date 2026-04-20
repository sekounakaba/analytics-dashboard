import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ApolloProvider } from '@apollo/client';
import { apolloClient } from '@/lib/graphql/client';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Dashboard Analytics | Sekouna KABA',
  description:
    'Tableau de bord interactif avec visualisations temps réel D3.js, filtres dynamiques multi-dimensionnels et exports personnalisés.',
  keywords: ['analytics', 'dashboard', 'D3.js', 'GraphQL', 'real-time', 'visualization'],
  authors: [{ name: 'Sekouna KABA' }],
  openGraph: {
    title: 'Dashboard Analytics',
    description: 'Tableau de bord interactif avec visualisations temps réel',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={inter.variable}>
      <body className="min-h-screen bg-slate-50 antialiased">
        <ApolloProvider client={apolloClient}>
          <div className="flex min-h-screen flex-col">
            {/* Header */}
            <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-lg">
              <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700">
                    <svg
                      className="h-5 w-5 text-white"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h1 className="text-lg font-bold text-slate-900">
                      Dashboard Analytics
                    </h1>
                    <p className="text-xs text-slate-500">
                      Temps réel • D3.js • GraphQL
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {/* Live indicator */}
                  <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                    </span>
                    <span className="text-xs font-medium text-emerald-700">Live</span>
                  </div>

                  {/* Date */}
                  <span className="text-sm text-slate-500">
                    {new Date().toLocaleDateString('fr-FR', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </header>

            {/* Main Content */}
            <main className="flex-1">{children}</main>

            {/* Footer */}
            <footer className="border-t border-slate-200 bg-white">
              <div className="mx-auto flex max-w-[1440px] items-center justify-between px-6 py-4">
                <p className="text-sm text-slate-500">
                  &copy; {new Date().getFullYear()}{' '}
                  <span className="font-medium text-slate-700">Sekouna KABA</span>{' '}
                  — Dashboard Analytics
                </p>
                <p className="text-sm text-slate-400">
                  Next.js • D3.js • GraphQL • PostgreSQL
                </p>
              </div>
            </footer>
          </div>
        </ApolloProvider>
      </body>
    </html>
  );
}
