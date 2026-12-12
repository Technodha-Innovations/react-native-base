// created by Lakshit Desai
import React, { useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { DesignAsset, StudioText, ws } from './WorkspaceComponents';
import { workspaceColors as c } from '../../designSystem/tokens/workspaceTokens';

export default function DesignSlider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  display,
  description,
}) {
  const [width, setWidth] = useState(0);
  const track = useRef(null);
  const start = useRef(0);
  const current = useRef({ width, min, max, step, onChange });
  current.current = { width, min, max, step, onChange };
  const responder = useMemo(() => {
    function update(pageX) {
      const options = current.current;
      if (!options.width) return;
      const ratio = Math.max(
        0,
        Math.min(1, (pageX - start.current) / options.width),
      );
      const next =
        options.min +
        Math.round((ratio * (options.max - options.min)) / options.step) *
          options.step;
      options.onChange(Number(Math.min(options.max, next).toFixed(2)));
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: event => {
        const pageX = event.nativeEvent.pageX;
        track.current?.measureInWindow(x => {
          start.current = x;
          update(pageX);
        });
      },
      onPanResponderMove: event => update(event.nativeEvent.pageX),
    });
  }, []);
  const percentage = ((value - min) / (max - min)) * 100;
  return (
    <View style={{ gap: 12 }}>
      <View style={ws.between}>
        <StudioText weight="600" style={styles.label}>
          {label}
        </StudioText>
        <StudioText weight="600" style={[styles.label, { color: c.primary }]}>
          {display || `${value}%`}
        </StudioText>
      </View>
      <View
        ref={track}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={label}
        accessibilityValue={{
          min,
          max,
          now: value,
          text: display || `${value}%`,
        }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={event =>
          onChange(
            Math.max(
              min,
              Math.min(
                max,
                value +
                  (event.nativeEvent.actionName === 'increment' ? step : -step),
              ),
            ),
          )
        }
        onLayout={event => setWidth(event.nativeEvent.layout.width)}
        {...responder.panHandlers}
        style={styles.track}
      >
        <View style={styles.background} />
        <View style={[styles.selected, { width: `${percentage}%` }]} />
        <View
          pointerEvents="none"
          style={[styles.thumb, { left: `${percentage}%` }]}
        >
          <DesignAsset id="slider-thumb" />
        </View>
      </View>
      <StudioText style={styles.description}>{description}</StudioText>
    </View>
  );
}
const styles = StyleSheet.create({
  label: { fontSize: 11, lineHeight: 13 },
  track: { height: 14, marginVertical: 5 },
  background: {
    position: 'absolute',
    height: 4,
    top: 5,
    left: 0,
    right: 0,
    backgroundColor: c.paleBorder,
    borderRadius: 99,
  },
  selected: {
    position: 'absolute',
    height: 4,
    top: 5,
    left: 0,
    backgroundColor: c.primary,
    borderRadius: 99,
  },
  thumb: { position: 'absolute', top: 0, transform: [{ translateX: -7 }] },
  description: { fontSize: 10, lineHeight: 15, color: c.muted },
});
