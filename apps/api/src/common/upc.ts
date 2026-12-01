/** Un UPC-A tiene exactamente 12 dígitos. Se guarda como texto para conservar los ceros (DB-01). */
export const UPC_PATTERN = /^\d{12}$/;

/**
 * Dígito verificador UPC-A: los dígitos en posiciones impares (1.ª, 3.ª, …, 11.ª) se multiplican por 3.
 * La API solo exige 12 dígitos (CSV-08); este cálculo se usa para advertir en la carga.
 */
export function hasValidUpcCheckDigit(upc: string): boolean {
  if (!UPC_PATTERN.test(upc)) return false;
  const digits = upc.split('').map(Number);
  const sum = digits.slice(0, 11).reduce((acc, digit, index) => acc + digit * (index % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === digits[11];
}
