// created by Lakshit Desai
import { AppError } from '../core/errors/AppError';

export function imageDataUrl(image) {
  if (!image || image.size > 25 * 1024 * 1024)
    throw new AppError(
      'INVALID_IMAGE',
      'The image is missing or larger than 25 MB.',
    );
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const encoded = String(reader.result || '').split(',')[1];
      const type = encoded?.startsWith('iVBORw0KGgo')
        ? 'png'
        : encoded?.startsWith('/9j/')
          ? 'jpeg'
          : encoded?.startsWith('R0lGOD')
            ? 'gif'
            : /^UklGR.{6}XRUJQ/.test(encoded || '')
              ? 'webp'
              : null;
      if (!type) {
        reject(
          new AppError(
            'INVALID_IMAGE',
            'The server did not return a supported photo.',
          ),
        );
        return;
      }
      resolve(`data:image/${type};base64,${encoded}`);
    };
    reader.onerror = () =>
      reject(
        new AppError(
          'IMAGE_READ_FAILED',
          'Unable to read the post photo. Please try again.',
        ),
      );
    reader.onabort = () =>
      reject(new AppError('CANCELED', 'Photo loading canceled.'));
    reader.readAsDataURL(image);
  });
}
