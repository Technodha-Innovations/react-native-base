// created by Lakshit Desai
import React from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { StudioText } from './WorkspaceComponents';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

export default function WorkspaceRequestState({ query, children }) {
  if (!query.live) return children;
  if (query.isPending)
    return (
      <View style={{ alignItems: 'center', padding: 28, gap: 12 }}>
        <ActivityIndicator color={c.primary} />
        <StudioText>Loading workspace data…</StudioText>
      </View>
    );
  if (query.isError)
    return (
      <View style={{ alignItems: 'center', padding: 24, gap: 12 }}>
        <StudioText
          accessibilityRole="alert"
          style={{ color: c.danger, textAlign: 'center' }}
        >
          {query.error?.message || 'Unable to load data.'}
        </StudioText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry loading data"
          onPress={() => query.refetch()}
          style={{ padding: 12 }}
        >
          <StudioText weight="600" style={{ color: c.primary }}>
            Try again
          </StudioText>
        </Pressable>
      </View>
    );
  return children;
}
