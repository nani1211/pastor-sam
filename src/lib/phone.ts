export function telHref(phone: string) {
  const digits = phone.replace(/[^\d+]/g, '');
  return `tel:${digits}`;
}

export function formatPhoneDisplay(phone: string) {
  return phone.trim();
}
