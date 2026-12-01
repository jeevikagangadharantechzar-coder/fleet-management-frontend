/*
 * Every ISO 4217 currency the browser knows (~160), with English names,
 * plus one money formatter used across the app.
 *
 * The company currency is chosen in Settings → Company profile. Each expense
 * keeps the currency it was recorded in, so changing the setting later does
 * not relabel old amounts.
 */

// Used if the browser is too old to list currencies itself
const FALLBACK = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'SAR', 'QAR', 'KWD', 'OMR', 'BHD', 'SGD', 'MYR', 'LKR', 'NPR', 'BDT', 'PKR', 'AUD', 'NZD', 'CAD', 'ZAR', 'KES', 'NGN', 'JPY', 'CNY', 'HKD', 'IDR', 'THB', 'PHP', 'VND', 'BRL', 'MXN', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'TRY', 'RUB'];

let names;
try {
  names = new Intl.DisplayNames(['en'], { type: 'currency' });
} catch {
  names = null;
}

const codes = (() => {
  try {
    const list = Intl.supportedValuesOf('currency');
    if (list?.length) return list;
  } catch {
    /* older browser */
  }
  return FALLBACK;
})();

export const currencyName = (code) => names?.of(code) || code;

// Symbol as shown in amounts, e.g. "₹", "$", "AED"
export function currencySymbol(code) {
  try {
    return new Intl.NumberFormat(localeFor(code), { style: 'currency', currency: code }).formatToParts(0).find((p) => p.type === 'currency')?.value || code;
  } catch {
    return code;
  }
}

// [{ value: 'INR', label: 'INR – Indian Rupee (₹)' }, …] sorted by code
export const CURRENCY_OPTIONS = [...codes]
  .sort()
  .map((code) => {
    const sym = currencySymbol(code);
    return { value: code, label: `${code} – ${currencyName(code)}${sym !== code ? ` (${sym})` : ''}` };
  });

export const isCurrency = (code) => codes.includes(String(code || '').toUpperCase());

// Indian grouping (1,00,000) for rupees; international grouping (100,000) for every other currency
function localeFor(code) {
  return code === 'INR' ? 'en-IN' : 'en';
}

let defaultCurrency = 'INR';
// Set from the company settings once they load (see useSettings)
export function setDefaultCurrency(code) {
  if (code) defaultCurrency = String(code).toUpperCase();
}
export const getDefaultCurrency = () => defaultCurrency;

/*
 * formatMoney(1234.5)               -> "₹1,234.5" (company currency)
 * formatMoney(1234.5, 'USD')        -> "$1,234.50"
 * formatMoney(150000, null, { compact: true }) -> "₹1.5L" / "$150K"
 * Currencies without decimals (JPY, KRW …) are shown without them automatically.
 */
export function formatMoney(value, currency, { compact = false, decimals } = {}) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const code = String(currency || defaultCurrency).toUpperCase();
  try {
    const base = { style: 'currency', currency: code };
    if (compact) return new Intl.NumberFormat(localeFor(code), { ...base, notation: 'compact', maximumSignificantDigits: 3 }).format(value);
    const natural = new Intl.NumberFormat(localeFor(code), base).resolvedOptions().maximumFractionDigits;
    const max = decimals ?? natural;
    return new Intl.NumberFormat(localeFor(code), { ...base, minimumFractionDigits: max, maximumFractionDigits: max }).format(value);
  } catch {
    return `${code} ${Number(value).toFixed(2)}`;
  }
}
