export interface CompanyInfo {
  name: string;
  taxId: string;
  address: string;
  email: string;
  supportEmail: string;
}

/**
 * Datos legales de la empresa que aparecen en facturas y páginas legales.
 * Se configuran por variables de entorno para no hardcodear datos fiscales.
 */
export function companyInfo(): CompanyInfo {
  return {
    name: process.env.COMPANY_NAME || "KINETIK Sportswear S.L.",
    taxId: process.env.COMPANY_TAX_ID || "B-00000000",
    address: process.env.COMPANY_ADDRESS || "Carrer de la Marina 120 · 08013 Barcelona · España",
    email: process.env.COMPANY_EMAIL || "facturacion@kinetik.com",
    supportEmail: process.env.COMPANY_EMAIL || "hola@kinetik.example",
  };
}
