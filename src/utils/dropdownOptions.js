// created by Lakshit Desai
const isValue = value =>
  typeof value === 'string' ||
  (typeof value === 'number' && Number.isFinite(value)) ||
  typeof value === 'boolean';

export function dropdownOptions(options) {
  const seen = new Set();
  return (Array.isArray(options) ? options : []).flatMap(option => {
    const object = option !== null && typeof option === 'object';
    if (object && Array.isArray(option)) return [];
    const value = object
      ? (option.value ?? option.key ?? option.id ?? option.label ?? option.name)
      : option;
    const label = object
      ? (option.label ?? option.name ?? option.value ?? option.key ?? option.id)
      : option;
    if (!isValue(value) || !isValue(label) || !String(label).trim()) return [];
    const normalized = { value: String(value), label: String(label) };
    if (seen.has(normalized.value)) return [];
    seen.add(normalized.value);
    return [normalized];
  });
}
