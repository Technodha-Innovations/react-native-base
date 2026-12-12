// created by Lakshit Desai
import config from '../config/runtimeConfig';
import { AppError } from '../core/errors/AppError';
import { mediaSource } from './xtensoftApi';
import { addMediaParameter } from '../features/review/reviewModel';

export function reviewMediaSource(value, revision) {
  const source = mediaSource(value);
  return source &&
    /^https?:\/\//i.test(source.uri) &&
    new URL(source.uri).origin === new URL(config.network.apiBaseUrl).origin &&
    !new URL(source.uri).search
    ? mediaSource(addMediaParameter(source.uri, 'v', revision))
    : source;
}
export function reviewMediaLink(value, download = false) {
  const source = mediaSource(value);
  if (!source || !/^https?:\/\//i.test(source.uri))
    throw new AppError('VALIDATION', 'This file is not available to open.');
  const url = new URL(source.uri);
  const origin = new URL(config.network.apiBaseUrl).origin;
  return download && url.origin === origin && !url.search
    ? addMediaParameter(source.uri, 'download', 'true')
    : source.uri;
}
