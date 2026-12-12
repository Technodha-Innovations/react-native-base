// created by Lakshit Desai
import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

// Line icons drawn on a 24px grid with round 1.8px strokes, matching the
// navigation icon set. Colour follows the surrounding text.
const paths = {
  'chevron-left': ['M15 18l-6-6 6-6'],
  'chevron-right': ['M9 6l6 6-6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  close: ['M6 6l12 12M18 6L6 18'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  plus: ['M12 5v14M5 12h14'],
  calendar: [
    'M8 3v3M16 3v3M4 9.5h16',
    'M6 5h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  ],
  upload: [
    'M12 15V4M7.5 8.5L12 4l4.5 4.5',
    'M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
  ],
  download: [
    'M12 4v11M7.5 10.5L12 15l4.5-4.5',
    'M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
  ],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z'],
  trash: ['M4 7h16M9.5 7V4.5h5V7', 'M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5'],
  refresh: ['M19.5 12a7.5 7.5 0 1 1-2.2-5.3', 'M19.5 4.5v4h-4'],
  image: [
    'M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
    'M4 16.5l4.5-4.5 4 4 2.5-2.5 5 5',
  ],
  edit: ['M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4'],
  sparkle: [
    'M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z',
    'M18.5 16v4M16.5 18h4',
  ],
  shield: ['M12 3l7 3v5c0 4.4-3 8-7 10-4-2-7-5.6-7-10V6z', 'M9 12l2 2 4-4'],
  link: [
    'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1',
    'M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  ],
  clock: ['M12 7.5V12l3 2'],
  copy: [
    'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z',
    'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  ],
  'arrow-right': ['M5 12h14M13 6l6 6-6 6'],
  filter: ['M4 6h16M7 12h10M10 18h4'],
  play: ['M8 5.5v13l10-6.5z'],
  'play-filled': ['M8 5.5v13l10-6.5z'],
  alert: ['M12 4l9 16H3z', 'M12 10v4M12 17h.01'],
  send: ['M21 3L10 14M21 3l-7 18-4-7-7-4z'],
  pause: ['M8 5v14M16 5v14'],
  video: [
    'M4 7h10.5a1.5 1.5 0 0 1 1.5 1.5v7a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 4 7z',
    'M16 10.5l5.5-3v9l-5.5-3',
  ],
  volume: [
    'M4 9.5h3.5L12 5.5v13l-4.5-4H4z',
    'M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
  ],
  'volume-off': ['M4 9.5h3.5L12 5.5v13l-4.5-4H4z', 'M16 9.5l5 5M21 9.5l-5 5'],
  expand: ['M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'],
  collapse: ['M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5'],
  info: ['M12 11v5.5M12 7.5h.01'],
  'eye-off': [
    'M3 3l18 18',
    'M10.6 6a9.6 9.6 0 0 1 1.4-.1c6 0 9.5 6.1 9.5 6.1a16 16 0 0 1-2.6 3.3M6.5 7.2C4 8.8 2.5 12 2.5 12S6 18.5 12 18.5c1.8 0 3.3-.5 4.6-1.3',
    'M9.9 9.9a3 3 0 0 0 4.2 4.2',
  ],
};
const circles = {
  eye: [[12, 12, 3]],
  image: [[9, 9, 1.6]],
  clock: [[12, 12, 8.5]],
  info: [[12, 12, 8.5]],
};
const filled = ['play-filled'];
export const lineIconNames = Object.keys(paths);

export default function LineIcon({
  name,
  size = 18,
  color = '#4955C6',
  strokeWidth = 1.8,
  style,
}) {
  if (!paths[name]) return null;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      testID={`icon-${name}`}
      style={[{ width: size, height: size }, style]}
    >
      <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
        {paths[name].map(d => (
          <Path
            key={d}
            d={d}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill={filled.includes(name) ? color : 'none'}
          />
        ))}
        {(circles[name] || []).map(([cx, cy, r]) => (
          <Circle
            key={`${cx}-${cy}-${r}`}
            cx={cx}
            cy={cy}
            r={r}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
          />
        ))}
      </Svg>
    </View>
  );
}
