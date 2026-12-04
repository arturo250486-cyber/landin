import './globals.css';
import { SacolaProvider } from '@/components/Sacola';

export const metadata = {
  title: 'Modas Escobar – Moda feminina no atacado no Brás',
  description:
    'Confecções Escobar: roupa feminina no atacado e varejo para lojistas e revendedoras. Estoque ao vivo, pedido mínimo de 10 peças, entrega grátis a partir de 50 peças.',
};

export const viewport = { themeColor: '#A3215F' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=Inter:wght@400;500;600;700&display=swap"
        />
      </head>
      <body>
        <SacolaProvider>{children}</SacolaProvider>
      </body>
    </html>
  );
}
