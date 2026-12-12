// created by Lakshit Desai
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { AppText } from '../common/CommonComponents';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

const HEIGHT = 180;
const PAD = { top: 12, bottom: 24, left: 36, right: 8 };

export function usageLabel(value, long = false) {
  const date = new Date(`${String(value).slice(0, 10)}T12:00:00`);
  if (
    !/^\d{4}-\d{2}-\d{2}/.test(String(value)) ||
    !Number.isFinite(date.getTime())
  )
    return String(value || '');
  return date.toLocaleDateString(
    'en-GB',
    long
      ? { day: 'numeric', month: 'short', year: 'numeric' }
      : { day: 'numeric', month: 'short' },
  );
}
const credits = value => Number(value || 0).toLocaleString('en-IN');

// Same reading as the web dashboard: every day of the period as an area
// line, a few evenly spaced date labels, and a tap-to-read value.
export default function UsageAreaChart({ series }) {
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(null);
  const points = series || [];
  if (!points.length) return null;
  const max = Math.max(1, ...points.map(point => point.value));
  const innerWidth = Math.max(1, width - PAD.left - PAD.right);
  const innerHeight = HEIGHT - PAD.top - PAD.bottom;
  const step = points.length > 1 ? innerWidth / (points.length - 1) : 0;
  const coords = points.map((point, index) => [
    PAD.left + (points.length > 1 ? index * step : innerWidth / 2),
    PAD.top + innerHeight - (point.value / max) * innerHeight,
  ]);
  const line = coords
    .map(
      ([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`,
    )
    .join(' ');
  const baseline = PAD.top + innerHeight;
  const area = `${line} L${coords[coords.length - 1][0].toFixed(1)} ${baseline} L${coords[0][0].toFixed(1)} ${baseline} Z`;
  const grid = [0, 0.5, 1].map(ratio => ({
    y: PAD.top + innerHeight * ratio,
    value: Math.round(max * (1 - ratio)),
  }));
  const labelStep = Math.max(1, Math.ceil(points.length / 5));
  const total = points.reduce((sum, point) => sum + point.value, 0);
  const selected = active === null ? null : points[active];
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.summary}>
        <AppText style={styles.summaryValue}>
          {selected ? credits(selected.value) : credits(total)} credits
        </AppText>
        <AppText style={styles.summaryLabel}>
          {selected
            ? usageLabel(selected.label, true)
            : `Total · ${points.length} ${points.length === 1 ? 'day' : 'days'}`}
        </AppText>
      </View>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={`Credit usage chart, ${credits(total)} credits over ${points.length} days, highest ${credits(max)}`}
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        style={{ height: HEIGHT }}
      >
        {width ? (
          <>
            <Svg width={width} height={HEIGHT}>
              {grid.map(row => (
                <Path
                  key={row.y}
                  d={`M${PAD.left} ${row.y} H${width - PAD.right}`}
                  stroke="#E5E8F0"
                  strokeWidth={1}
                />
              ))}
              <Path d={area} fill={c.primary} fillOpacity={0.12} />
              <Path
                d={line}
                stroke={c.primary}
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {active !== null ? (
                <>
                  <Path
                    d={`M${coords[active][0]} ${PAD.top} V${baseline}`}
                    stroke={c.primary}
                    strokeOpacity={0.35}
                    strokeWidth={1}
                  />
                  <Circle
                    cx={coords[active][0]}
                    cy={coords[active][1]}
                    r={5}
                    fill="white"
                    stroke={c.primary}
                    strokeWidth={2}
                  />
                </>
              ) : null}
            </Svg>
            {grid.map(row => (
              <AppText
                key={`label-${row.y}`}
                style={[
                  styles.axis,
                  {
                    top: row.y - 7,
                    left: 0,
                    width: PAD.left - 6,
                    textAlign: 'right',
                  },
                ]}
              >
                {row.value}
              </AppText>
            ))}
            {points.map((point, index) =>
              index % labelStep === 0 || index === points.length - 1 ? (
                <AppText
                  key={`x-${point.label}-${index}`}
                  numberOfLines={1}
                  style={[
                    styles.axis,
                    {
                      top: baseline + 6,
                      width: 48,
                      left: Math.min(
                        width - 48,
                        Math.max(0, coords[index][0] - 24),
                      ),
                      textAlign: 'center',
                    },
                  ]}
                >
                  {usageLabel(point.label)}
                </AppText>
              ) : null,
            )}
            <View style={[StyleSheet.absoluteFill, styles.touchRow]}>
              {points.map((point, index) => (
                <Pressable
                  key={`touch-${index}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${usageLabel(point.label, true)}: ${credits(point.value)} credits`}
                  onPress={() =>
                    setActive(current => (current === index ? null : index))
                  }
                  style={{ flex: 1 }}
                />
              ))}
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summary: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    flexWrap: 'wrap',
  },
  summaryValue: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '600',
    color: c.text,
  },
  summaryLabel: { fontSize: 11, lineHeight: 15, color: c.muted },
  axis: { position: 'absolute', fontSize: 9, lineHeight: 12, color: c.muted },
  touchRow: { flexDirection: 'row', left: PAD.left, right: PAD.right },
});
