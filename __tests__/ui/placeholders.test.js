// created by Lakshit Desai
import React from 'react';
import { StyleSheet } from 'react-native';
import { render } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import {
  PlanningInput,
  inputPlaceholder,
} from '../../src/components/workspace/PlanningComponents';
import WorkspaceDropdown from '../../src/components/workspace/WorkspaceDropdown';
import { placeholderColor } from '../../src/components/common/CommonComponents';

test('labels become grey hint text and keep acronyms', () => {
  expect(inputPlaceholder('City')).toBe('Enter city');
  expect(inputPlaceholder('SKU')).toBe('Enter SKU');
  expect(inputPlaceholder('Note · Optional')).toBe('Enter note');
  expect(inputPlaceholder('Product type *')).toBe('Enter product type');
  const screen = render(
    <ThemeProvider>
      <PlanningInput label="City" value="" onChangeText={() => {}} />
      <PlanningInput
        label="Business name"
        placeholder="Example: Aarvya Textiles"
        value=""
        onChangeText={() => {}}
      />
    </ThemeProvider>,
  );
  const city = screen.getByLabelText('City');
  expect(city.props.placeholder).toBe('Enter city');
  expect(city.props.placeholderTextColor).toBe(placeholderColor);
  expect(screen.getByLabelText('Business name').props.placeholder).toBe(
    'Example: Aarvya Textiles',
  );
});

test('an empty dropdown shows its placeholder in grey, a chosen value in normal text', () => {
  const screen = render(
    <ThemeProvider>
      <WorkspaceDropdown
        label="Shoes"
        triggerLabel="Shoes"
        value=""
        placeholder="Search shoes"
        options={['Sneakers']}
        onChange={() => {}}
      />
      <WorkspaceDropdown
        label="Background"
        triggerLabel="Background"
        value="Studio white"
        placeholder="Search scene"
        options={['Studio white']}
        onChange={() => {}}
      />
    </ThemeProvider>,
  );
  const empty = screen.getByText('Search shoes');
  expect(StyleSheet.flatten(empty.props.style).color).toBe(placeholderColor);
  const chosen = screen.getByText('Studio white');
  expect(StyleSheet.flatten(chosen.props.style).color).not.toBe(
    placeholderColor,
  );
  expect(screen.queryByText('Search scene')).toBeNull();
});
