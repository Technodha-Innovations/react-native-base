// created by Lakshit Desai
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { AppText } from '../common/CommonComponents';
import { useTheme } from '../../designSystem/ThemeProvider';
export function BarChart({ data, label = 'Bar chart' }) {
  const t = useTheme();
  const max = Math.max(1, ...data.map(d => d.value));
  return (
    <View accessibilityLabel={label}>
      {data.map(d => (
        <View key={d.label} style={styles.row}>
          <AppText>
            {d.label}: {d.value}
          </AppText>
          <View
            style={[
              styles.bar,
              {
                width: `${(Math.max(0, d.value) / max) * 100}%`,
                backgroundColor: t.primary,
              },
            ]}
          />
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create({
  row: { marginVertical: 8 },
  bar: { height: 12, borderRadius: 4, marginTop: 4 },
});
