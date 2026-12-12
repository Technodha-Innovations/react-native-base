// created by Lakshit Desai
import { NativeModules } from 'react-native';
import { saveDocuments, errorCodes } from '@react-native-documents/picker';
import { session } from './runtime';
import { mediaSource } from './xtensoftApi';
import { reviewMediaLink } from './reviewMedia';

export async function saveReviewDownload(
  value,
  { title, isVideo, tier = 'original' },
) {
  const bridge = NativeModules.WorkspaceDownloads;
  if (!bridge?.download || !bridge?.remove)
    throw new Error(
      'File downloads are unavailable in this app version. Please update the app.',
    );
  const uri = reviewMediaLink(value, true);
  await session.getToken();
  let source = mediaSource(uri);
  const base =
    String(title || 'Sneezeit-output')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'Sneezeit-output';
  const fileName = `${base}-${tier}.${isVideo ? 'mp4' : 'jpg'}`;
  const mimeType = isVideo ? 'video/mp4' : 'image/jpeg';
  let temporary;
  try {
    try {
      temporary = await bridge.download(
        source.uri,
        source.headers || {},
        fileName,
        mimeType,
      );
    } catch (failure) {
      if (
        failure.code !== 'DOWNLOAD_UNAUTHORIZED' ||
        !source.headers?.Authorization
      )
        throw failure;
      await session.refresh();
      source = mediaSource(uri);
      temporary = await bridge.download(
        source.uri,
        source.headers || {},
        fileName,
        mimeType,
      );
    }
    if (!temporary?.uri)
      throw new Error('The file could not be downloaded. Please try again.');
    const saved = await saveDocuments({
      sourceUris: [temporary.uri],
      fileName: temporary.fileName || fileName,
      mimeType: temporary.mimeType || mimeType,
      copy: true,
    });
    if (!saved?.[0]?.uri || saved[0].error)
      throw new Error(
        'The file could not be saved. Please choose a location and try again.',
      );
    return {
      saved: true,
      fileName: saved[0].name || temporary.fileName || fileName,
    };
  } catch (failure) {
    if (failure.code === errorCodes.OPERATION_CANCELED)
      return { cancelled: true };
    throw failure;
  } finally {
    if (temporary?.uri) await bridge.remove(temporary.uri).catch(() => {});
  }
}
