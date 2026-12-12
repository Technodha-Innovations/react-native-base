// created by Lakshit Desai
export const garmentTextFields = [
  ['sku', 'SKU', ['sku']],
  ['garment_name', 'Garment name', ['garment_name', 'product_name']],
  ['fabric', 'Fabric', ['fabric']],
  ['color', 'Colour', ['color', 'colour']],
  ['price_inr', 'Price (INR)', ['price_inr', 'price']],
  [
    'min_order_qty',
    'Minimum order quantity',
    ['min_order_qty', 'minimum_order_quantity', 'moq', 'min_order_quantity'],
  ],
];
export const garmentModelFields = [
  ['model_gender', 'Model gender'],
  ['model_age_group', 'Model age group'],
  ['model_framing', 'Model framing'],
  ['model_scene', 'Model scene'],
  ['detail_level', 'Garment detail'],
];
export const fieldApiKey = (slot, field) => {
  const aliases = garmentTextFields.find(([name]) => name === field)?.[2] || [
    field,
  ];
  return aliases.find(key => Object.hasOwn(slot, key)) || aliases[0];
};
export function garmentFields(slot) {
  const analysis =
    slot.garment_analysis?.product_facts ||
    slot.product_facts ||
    slot.garment_analysis ||
    {};
  return {
    ...Object.fromEntries(
      garmentTextFields.map(([field]) => [
        field,
        String(slot[fieldApiKey(slot, field)] ?? analysis[field] ?? ''),
      ]),
    ),
    ...Object.fromEntries(
      garmentModelFields.map(([field]) => [
        field,
        slot[field] ?? (field === 'detail_level' ? 'normal' : ''),
      ]),
    ),
    rate_slabs: Array.isArray(slot.rate_slabs) ? slot.rate_slabs : [],
    show_rate_in_caption: Boolean(slot.show_rate_in_caption),
    rights_confirmed: Boolean(slot.rights_confirmed),
    garment_visible: Boolean(slot.garment_visible),
  };
}
export const rateKeys = row => ({
  quantity:
    ['min_qty', 'min_quantity', 'minimum_quantity', 'quantity'].find(key =>
      Object.hasOwn(row, key),
    ) || 'min_qty',
  rate:
    ['rate', 'rate_inr', 'price_inr', 'price'].find(key =>
      Object.hasOwn(row, key),
    ) || 'rate',
});
export function garmentPayload(slot, fields, keys = Object.keys(fields)) {
  const body = {};
  for (const field of keys) {
    if (field === 'rate_slabs') {
      body.rate_slabs = fields.rate_slabs.map(row => {
        const mapping = rateKeys(row);
        const quantity = Number(row[mapping.quantity]);
        const rate = Number(row[mapping.rate]);
        if (
          !String(row[mapping.quantity] ?? '').trim() ||
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          !String(row[mapping.rate] ?? '').trim() ||
          !Number.isFinite(rate) ||
          rate < 0
        )
          throw new Error(
            'Each wholesale rate needs a positive whole minimum quantity and a valid rate.',
          );
        return { ...row, [mapping.quantity]: quantity, [mapping.rate]: rate };
      });
    } else if (field === 'price_inr' || field === 'min_order_qty') {
      const value = String(fields[field]).trim();
      const number = Number(value);
      if (
        value &&
        (!Number.isFinite(number) ||
          number < 0 ||
          (field === 'min_order_qty' &&
            (!Number.isInteger(number) || number < 1)))
      )
        throw new Error(
          field === 'price_inr'
            ? 'Enter a valid price.'
            : 'Minimum order quantity must be a positive whole number.',
        );
      body[fieldApiKey(slot, field)] = value ? number : null;
    } else
      body[fieldApiKey(slot, field)] =
        typeof fields[field] === 'string'
          ? fields[field].trim()
          : fields[field];
  }
  return body;
}
