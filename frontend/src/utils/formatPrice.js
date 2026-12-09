export function formatPrice(amount) {
  if (amount === null || amount === undefined) return '';
  return `৳${Number(amount).toLocaleString('en-BD')}`;
}

export function getDiscountPercent(basePrice, discountPrice) {
  if (!discountPrice || discountPrice >= basePrice) return 0;
  return Math.round(((basePrice - discountPrice) / basePrice) * 100);
}
