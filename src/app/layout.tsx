import type { Metadata } from "next";
import { poppins } from "@/common/fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "TuAutoSeminuevo | Compra Venta Cambio",
  description: "Conoce la mejor seleccion de autos",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-MX" className={poppins.variable}>
      <head>
        {/* GTM Script directo en el head */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
            new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
            j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
            'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','GTM-WD5WT7ZZ');`,
          }}
        />

         {/* GA4 Script */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-D345X9E2NE" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', 'G-D345X9E2NE');
            `,
          }}
        />
      </head>
      <body>
        {/* GTM Noscript */}
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-WD5WT7ZZ"
            height="0"
            width="0"
            style={{ display: "none", visibility: "hidden" }}
          />
        </noscript>
        {children}
        {/* Asistente de preguntas frecuentes (faq-assistant/) */}
        <script src="/tuautoseminuevo-faq.js" defer />
      </body>
    </html>
  );
}