// created by Lakshit Desai
export const contentLanguages = ['English', 'Hindi', 'Hinglish', 'Gujarati'];
export const sellerTypes = ['manufacturer', 'wholesaler', 'retailer'];
export function companyFields(profile = {}) {
  return {
    business_name: profile.business_name ?? '',
    seller_type: profile.seller_type ?? '',
    city: profile.city ?? '',
    content_language: profile.content_language ?? 'English',
  };
}
export function companyRequest(fields) {
  const body = {
    business_name: fields.business_name.trim(),
    seller_type: fields.seller_type,
    city: fields.city.trim(),
    content_language: fields.content_language,
  };
  if (!body.business_name || body.business_name.length > 200)
    throw new Error('Enter a business name of up to 200 characters.');
  if (!body.city || body.city.length > 120)
    throw new Error('Enter a city of up to 120 characters.');
  if (!sellerTypes.includes(body.seller_type))
    throw new Error('Choose your seller type.');
  if (!contentLanguages.includes(body.content_language))
    throw new Error('Choose a content language.');
  return body;
}
