// created by Lakshit Desai
#import <React/RCTBridgeModule.h>
#import <Foundation/Foundation.h>

@interface WorkspaceDownloads : NSObject <RCTBridgeModule, NSURLSessionTaskDelegate>
@property(nonatomic, strong) NSURLSession *session;
@end

@implementation WorkspaceDownloads
RCT_EXPORT_MODULE();
+ (BOOL)requiresMainQueueSetup { return NO; }

- (instancetype)init {
  if ((self = [super init])) {
    NSURLSessionConfiguration *configuration = [NSURLSessionConfiguration ephemeralSessionConfiguration];
    configuration.timeoutIntervalForRequest = 120;
    configuration.timeoutIntervalForResource = 600;
    _session = [NSURLSession sessionWithConfiguration:configuration delegate:self delegateQueue:nil];
  }
  return self;
}

- (NSURL *)root {
  return [[NSFileManager.defaultManager URLsForDirectory:NSCachesDirectory inDomains:NSUserDomainMask].firstObject URLByAppendingPathComponent:@"review-downloads" isDirectory:YES];
}

- (BOOL)sameOrigin:(NSURL *)left other:(NSURL *)right {
  NSNumber *leftPort = left.port ?: ([left.scheme.lowercaseString isEqual:@"https"] ? @443 : @80);
  NSNumber *rightPort = right.port ?: ([right.scheme.lowercaseString isEqual:@"https"] ? @443 : @80);
  return [left.scheme.lowercaseString isEqual:right.scheme.lowercaseString] && [left.host.lowercaseString isEqual:right.host.lowercaseString] && [leftPort isEqual:rightPort];
}

- (void)URLSession:(NSURLSession *)session task:(NSURLSessionTask *)task willPerformHTTPRedirection:(NSHTTPURLResponse *)response newRequest:(NSURLRequest *)request completionHandler:(void (^)(NSURLRequest *))completionHandler {
  if (![@[@"http", @"https"] containsObject:request.URL.scheme.lowercaseString]) { completionHandler(nil); return; }
  NSMutableURLRequest *redirect = [request mutableCopy];
  NSString *authorization = [self sameOrigin:task.originalRequest.URL other:request.URL] ? [task.originalRequest valueForHTTPHeaderField:@"Authorization"] : nil;
  [redirect setValue:authorization forHTTPHeaderField:@"Authorization"];
  completionHandler(redirect);
}

RCT_EXPORT_METHOD(download:(NSString *)uri headers:(NSDictionary *)headers fileName:(NSString *)fileName mimeType:(NSString *)fallbackMime resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  NSURL *url = [NSURL URLWithString:uri];
  if (![@[@"http", @"https"] containsObject:url.scheme.lowercaseString]) { reject(@"DOWNLOAD_FAILED", @"Unsupported download address.", nil); return; }
  NSMutableURLRequest *request = [NSMutableURLRequest requestWithURL:url];
  [request setValue:@"image/*,video/*,application/octet-stream" forHTTPHeaderField:@"Accept"];
  if ([headers[@"Authorization"] isKindOfClass:NSString.class]) [request setValue:headers[@"Authorization"] forHTTPHeaderField:@"Authorization"];
  [[self.session downloadTaskWithRequest:request completionHandler:^(NSURL *location, NSURLResponse *response, NSError *failure) {
    if (failure) { reject(@"DOWNLOAD_FAILED", @"The download could not finish. Please check your connection and try again.", failure); return; }
    NSInteger status = [(NSHTTPURLResponse *)response statusCode];
    if (status == 401) { reject(@"DOWNLOAD_UNAUTHORIZED", @"Your download session expired.", nil); return; }
    if (status < 200 || status > 299 || !location) { reject(@"DOWNLOAD_FAILED", [NSString stringWithFormat:@"Unable to download this file (HTTP %ld). Please refresh the output and try again.", (long)status], nil); return; }
    NSString *type = response.MIMEType.lowercaseString ?: @"";
    if ([type hasPrefix:@"text/"] || [type containsString:@"json"]) { reject(@"DOWNLOAD_FAILED", @"The server returned a page instead of a media file.", nil); return; }
    NSString *mime = ([type hasPrefix:@"image/"] || [type hasPrefix:@"video/"]) ? type : fallbackMime;
    NSDictionary *extensions = @{@"image/jpeg":@"jpg", @"image/png":@"png", @"image/webp":@"webp", @"image/gif":@"gif", @"video/mp4":@"mp4", @"video/quicktime":@"mov", @"video/webm":@"webm"};
    NSCharacterSet *allowed = [NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789._-"];
    NSString *name = [[fileName componentsSeparatedByCharactersInSet:allowed.invertedSet] componentsJoinedByString:@"_"];
    if (name.length > 120) name = [name substringToIndex:120];
    if (!name.length) name = @"Sneezeit-output";
    if (extensions[mime]) name = [[name stringByDeletingPathExtension] stringByAppendingPathExtension:extensions[mime]];
    NSFileManager *files = NSFileManager.defaultManager;
    NSURL *directory = [[self root] URLByAppendingPathComponent:NSUUID.UUID.UUIDString isDirectory:YES];
    NSURL *target = [directory URLByAppendingPathComponent:name];
    NSError *error = nil;
    NSDictionary *metadata = [files attributesOfItemAtPath:location.path error:&error];
    if (!metadata || [metadata[NSFileSize] unsignedLongLongValue] == 0) { reject(@"DOWNLOAD_FAILED", @"The downloaded file is empty. Please try again.", error); return; }
    if (![files createDirectoryAtURL:directory withIntermediateDirectories:YES attributes:nil error:&error] || ![files moveItemAtURL:location toURL:target error:&error]) {
      [files removeItemAtURL:directory error:NULL];
      reject(@"DOWNLOAD_FAILED", @"Unable to save the downloaded file.", error); return;
    }
    resolve(@{@"uri":target.absoluteString, @"fileName":name, @"mimeType":mime});
  }] resume];
}

RCT_EXPORT_METHOD(remove:(NSString *)uri resolve:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject) {
  NSURL *file = [[NSURL URLWithString:uri] URLByResolvingSymlinksInPath];
  NSString *prefix = [[[self root] URLByResolvingSymlinksInPath].path stringByAppendingString:@"/"];
  if (!file.isFileURL || ![file.path hasPrefix:prefix]) { reject(@"DOWNLOAD_CLEANUP_FAILED", @"Invalid temporary file.", nil); return; }
  [NSFileManager.defaultManager removeItemAtURL:file error:NULL];
  [NSFileManager.defaultManager removeItemAtURL:file.URLByDeletingLastPathComponent error:NULL];
  resolve(nil);
}
@end
