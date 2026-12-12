// created by Lakshit Desai
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import BackendImage from './BackendImage';
import { StudioText } from './WorkspaceComponents';
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { xtensoftApi } from '../../services/xtensoftApi';
import { workspaceColors as colors } from '../../designSystem/tokens/workspaceTokens';

const imageKinds = {
  '/api/settings/brand-kit/logo': 'logo',
  '/api/settings/brand-kit/preview-image': 'preview',
  '/api/settings/watermark/image': 'watermark',
};

export default function BrandKitImage({ source, ...props }) {
  const uri = typeof source === 'string' ? source : source?.uri;
  const kind = imageKinds[uri?.split('?')[0]];
  const query = useXtensoftQuery(
    ['brand-kit-image', kind, uri],
    signal => xtensoftApi.brandKitImage(kind, signal),
    { enabled: Boolean(kind) },
  );
  if (!kind) return <BackendImage source={source} {...props} />;
  if (!query.data)
    return (
      <View
        style={[
          props.style,
          {
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: colors.pale,
            gap: 8,
          },
        ]}
      >
        {query.isError ? (
          <>
            {!props.compact ? (
              <StudioText
                accessibilityRole="alert"
                style={{
                  color: colors.muted,
                  textAlign: 'center',
                  padding: 12,
                }}
              >
                {query.error?.message || 'Unable to load brand image.'}
              </StudioText>
            ) : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Retry ${props.label || 'brand image'}`}
              hitSlop={8}
              onPress={() => query.refetch()}
            >
              <StudioText style={{ color: colors.primary }}>Retry</StudioText>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator
            color={colors.primary}
            accessibilityLabel={`Loading ${props.label || 'brand image'}`}
          />
        )}
      </View>
    );
  return <BackendImage source={query.data} {...props} />;
}
