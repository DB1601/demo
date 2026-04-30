/**
 * Unit configuration — defines display, step, and min-order rules per unit type.
 */

export const UNIT_CONFIG = {
  kg: {
    label: 'kg',
    pluralLabel: 'kg',
    step: 0.5,
    minOrder: 0.5,
    inputType: 'number',
    description: 'Price per kilogram',
  },
  g: {
    label: 'g',
    pluralLabel: 'g',
    step: 50,
    minOrder: 100,
    inputType: 'number',
    description: 'Price per 100 grams',
    // g is priced per 100g for readability
    displayDivisor: 100,
    displayUnit: '100g',
  },
  litre: {
    label: 'L',
    pluralLabel: 'L',
    step: 0.5,
    minOrder: 0.5,
    inputType: 'number',
    description: 'Price per litre',
  },
  piece: {
    label: 'pc',
    pluralLabel: 'pcs',
    step: 1,
    minOrder: 1,
    inputType: 'number',
    description: 'Price per piece',
    isWholeNumber: true,
  },
  dozen: {
    label: 'dz',
    pluralLabel: 'dz',
    step: 1,
    minOrder: 1,
    inputType: 'number',
    description: 'Price per dozen (12 units)',
    isWholeNumber: true,
  },
  bundle: {
    label: 'bundle',
    pluralLabel: 'bundles',
    step: 1,
    minOrder: 1,
    inputType: 'number',
    description: 'Price per bundle',
    isWholeNumber: true,
  },
};

/**
 * Get the unit config object for a given unit string.
 * Falls back to kg if unknown.
 */
export const getUnitConfig = (unit) => UNIT_CONFIG[unit] || UNIT_CONFIG['kg'];

/**
 * Format a price with its unit label.
 * Examples:
 *   formatPrice(35, 'kg')     → "₹35/kg"
 *   formatPrice(20, 'g')      → "₹20/100g"
 *   formatPrice(120, 'dozen') → "₹120/dz"
 *   formatPrice(15, 'piece')  → "₹15/pc"
 */
export const formatPrice = (price, unit) => {
  const cfg = getUnitConfig(unit);
  const displayUnit = cfg.displayUnit || cfg.label;
  return `₹${price}/${displayUnit}`;
};

/**
 * Format a quantity with its unit label.
 * Examples:
 *   formatQty(2.5, 'kg')     → "2.5 kg"
 *   formatQty(500, 'g')      → "500 g"
 *   formatQty(3, 'piece')    → "3 pcs"
 *   formatQty(2, 'dozen')    → "2 dz"
 */
export const formatQty = (qty, unit) => {
  const cfg = getUnitConfig(unit);
  const label = qty === 1 ? cfg.label : cfg.pluralLabel;
  return `${qty} ${label}`;
};

/**
 * Format a quantity x price line for order summaries.
 * Examples:
 *   formatOrderLine(2, 'kg', 35)    → "2 kg × ₹35"
 *   formatOrderLine(3, 'piece', 15) → "3 pcs × ₹15"
 */
export const formatOrderLine = (qty, unit, price) => {
  return `${formatQty(qty, unit)} × ₹${price}`;
};

/**
 * Calculate the total price for a quantity.
 * For grams: price is per 100g, so we divide by 100.
 */
export const calcTotal = (qty, unit, pricePerUnit) => {
  if (unit === 'g') {
    return (qty / 100) * pricePerUnit;
  }
  return qty * pricePerUnit;
};

/**
 * Get step and min values for number inputs based on unit.
 */
export const getInputProps = (unit) => {
  const cfg = getUnitConfig(unit);
  return {
    step: cfg.step,
    min: cfg.minOrder,
  };
};

/**
 * Validate and snap a quantity to the unit's step.
 * Whole-number units (piece, dozen, bundle) round to integers.
 */
export const snapQty = (qty, unit) => {
  const cfg = getUnitConfig(unit);
  let val = parseFloat(qty) || cfg.minOrder;
  if (cfg.isWholeNumber) val = Math.round(val);
  return Math.max(cfg.minOrder, val);
};

/**
 * Return a human-readable minimum order string.
 * Examples:
 *   minOrderLabel('kg', 0.5)     → "Min. 0.5 kg"
 *   minOrderLabel('piece', 1)    → "Min. 1 pc"
 *   minOrderLabel('dozen', 2)    → "Min. 2 dz"
 */
export const minOrderLabel = (unit, minOrder) => {
  return `Min. ${formatQty(minOrder, unit)}`;
};

/**
 * Unit options for select dropdowns.
 */
export const UNIT_OPTIONS = [
  { value: 'kg',     label: 'kg — Kilogram' },
  { value: 'g',      label: 'g — Gram (priced per 100g)' },
  { value: 'litre',  label: 'L — Litre' },
  { value: 'piece',  label: 'pc — Piece' },
  { value: 'dozen',  label: 'dz — Dozen (12 units)' },
  { value: 'bundle', label: 'bundle — Bundle' },
];
