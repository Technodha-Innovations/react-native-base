// created by Lakshit Desai
import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  avatarInitials,
  avatarPresets,
} from '../../features/account/avatarModel';
import { workspaceFonts as f } from '../../designSystem/tokens/workspaceTokens';

export default function UserAvatar({
  selection,
  name,
  email,
  size = 48,
  style,
  label = 'Profile picture',
  testID,
}) {
  return (
    <AvatarContent
      key={`${selection?.type}:${selection?.id || selection?.uri || ''}`}
      {...{ selection, name, email, size, style, label, testID }}
    />
  );
}

function AvatarContent({ selection, name, email, size, style, label, testID }) {
  const [failed, setFailed] = useState(false);
  const preset =
    selection?.type === 'preset' &&
    avatarPresets.find(item => item.id === selection.id);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${label}: ${preset ? preset.label : selection?.type === 'photo' && !failed ? 'uploaded photo' : avatarInitials(name, email)}`}
      testID={testID}
      style={[
        styles.frame,
        { width: size, height: size, borderRadius: size / 2 },
        style,
      ]}
    >
      {selection?.type === 'photo' && !failed ? (
        <Image
          source={{ uri: selection.uri }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
          onError={() => setFailed(true)}
        />
      ) : preset ? (
        <Svg width="100%" height="100%" viewBox="0 0 80 80">
          <Circle
            cx="40"
            cy="40"
            r="39"
            fill={preset.background}
            stroke="#D4D9E1"
          />
          <Path
            d="M16 72C18 55 27 49 40 49S62 55 64 72"
            fill={preset.shirt}
            stroke={preset.trim}
            strokeWidth="4"
          />
          <Circle cx="40" cy="32" r="14" fill={preset.skin} />
          <Path
            d="M24 33V28C24 15 31 10 40 10S56 17 56 28V33Z"
            fill={preset.hair}
          />
          <Path
            d="M36 39Q40 43 44 39"
            fill="none"
            stroke="#9A6047"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </Svg>
      ) : (
        <Text
          style={{
            color: 'white',
            fontFamily: f.bold,
            fontSize: size * 0.32,
            lineHeight: size * 0.45,
          }}
        >
          {avatarInitials(name, email)}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  frame: {
    backgroundColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
