// created by Lakshit Desai
export function mediaUri(value) {
  if (typeof value === 'string') return value.trim() || null;
  if (!value || typeof value !== 'object') return null;
  for (const key of [
    'uri',
    'url',
    'signed_url',
    'playback_url',
    'video_url',
    'image_url',
    'download_url',
    'src',
  ]) {
    if (typeof value[key] === 'string' && value[key].trim())
      return value[key].trim();
  }
  return null;
}
const videoFile = value => {
  const uri = mediaUri(value);
  return uri &&
    (/\.(?:mp4|mov|webm|m3u8)(?:[?#]|$)/i.test(uri) ||
      /video/i.test(
        value?.content_type ||
          value?.mime_type ||
          value?.type ||
          value?.kind ||
          '',
      ))
    ? uri
    : null;
};
export function videoUri(item, seen = new Set()) {
  if (!item || typeof item !== 'object' || seen.has(item)) return null;
  seen.add(item);
  const explicit = [
    item.video_url,
    item.video,
    item.playback_url,
    item.output?.video_url,
    item.output?.video,
    item.result?.video_url,
    item.media?.video_url,
    item.media?.video,
    item.artifacts?.video_url,
  ];
  for (const value of explicit) {
    const uri = mediaUri(value);
    if (uri) return uri;
  }
  for (const list of [
    item.videos,
    item.video_urls,
    item.artifacts,
    item.outputs,
    item.images,
    item.media,
  ]) {
    if (!Array.isArray(list)) continue;
    for (const value of list) {
      const uri =
        list === item.videos || list === item.video_urls
          ? mediaUri(value)
          : videoFile(value);
      if (uri) return uri;
    }
  }
  const direct = videoFile({
    url:
      item.uri || item.url || item.signed_url || item.download_url || item.src,
    content_type: item.content_type || item.mime_type || item.type || item.kind,
  });
  if (direct) return direct;
  // Review responses keep generated media in the current revision. Read only
  // returned media fields; never infer a video URL from the run ID or filename.
  for (const nested of [
    item.current_revision,
    item.revision,
    item.latest_revision,
    item.media,
    item.output,
    item.result,
  ]) {
    const uri = videoUri(nested, seen);
    if (uri) return uri;
  }
  return null;
}
