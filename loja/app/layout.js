import '@fontsource-variable/bodoni-moda/opsz.css';
import '@fontsource-variable/archivo/wdth.css';
import './globals.css';
import { SacolaProvider } from '@/components/Sacola';

export const metadata = {
  title: 'Modas Escobar – Moda feminina no atacado no Brás',
  description:
    'Confecções Escobar: roupa feminina no atacado e varejo para lojistas e revendedoras. Estoque ao vivo, pedido mínimo de 10 peças, entrega grátis a partir de 50 peças.',
};

export const viewport = { themeColor: '#4A0E2C' };

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>
        <SacolaProvider>{children}</SacolaProvider>
      </body>
    </html>
  );
}
