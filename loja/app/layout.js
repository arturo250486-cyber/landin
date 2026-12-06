import './globals.css';
import { SacolaProvider } from '@/components/Sacola';

export const metadata = {
  title: 'Modas Escobar – Moda feminina no atacado no Brás',
  description:
    'Confecções Escobar: roupa feminina no atacado e varejo para lojistas e revendedoras. Estoque ao vivo, pedido mínimo de 10 peças, entrega grátis a partir de 50 peças.',
};

export const viewport = { themeColor: '#4B1026' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&family=Lato:ital,wght@0,400;0,700;0,900;1,400&display=swap"
        />
      </head>
      <body>
        <SacolaProvider>{children}</SacolaProvider>
      </body>
    </html>
  );
}
