// created by Lakshit Desai
import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import {
  AppButton,
  AppTextInput,
  Checkbox,
  ProgressBar,
  Dropdown,
  SafeAreaScreen,
} from '../../src/components/common/CommonComponents';
import { SafeAreaView } from 'react-native-safe-area-context';
const wrap = children => render(<ThemeProvider>{children}</ThemeProvider>);

test('headerless screens respect the top safe area and can defer it to a visible header', () => {
  const screen = wrap(<SafeAreaScreen />);
  expect(screen.UNSAFE_getByType(SafeAreaView).props.edges).toContain('top');
  screen.rerender(
    <ThemeProvider>
      <SafeAreaScreen edges={['left', 'right', 'bottom']} />
    </ThemeProvider>,
  );
  expect(screen.UNSAFE_getByType(SafeAreaView).props.edges).not.toContain(
    'top',
  );
});
test('button exposes disabled/busy state and blocks duplicate presses', () => {
  const press = jest.fn();
  const screen = wrap(<AppButton title="Save" loading onPress={press} />);
  const button = screen.getByRole('button');
  expect(button).toBeDisabled();
  expect(button.props.accessibilityState).toMatchObject({
    disabled: true,
    busy: true,
  });
  fireEvent.press(button);
  expect(press).not.toHaveBeenCalled();
});
test('input associates label with editable field and error', () => {
  const change = jest.fn();
  const screen = wrap(
    <AppTextInput
      label="Email"
      error="Invalid email"
      value=""
      onChangeText={change}
    />,
  );
  fireEvent.changeText(screen.getByLabelText('Email'), 'wrong');
  expect(change).toHaveBeenCalledWith('wrong');
  expect(screen.getByRole('alert')).toHaveTextContent('Invalid email');
});
test('checkbox announces checked state and toggles', () => {
  const toggle = jest.fn();
  const screen = wrap(
    <Checkbox label="Remember" value={false} onValueChange={toggle} />,
  );
  fireEvent.press(screen.getByRole('checkbox'));
  expect(toggle).toHaveBeenCalledWith(true);
});
test('progress clamps its accessibility value', () => {
  const screen = wrap(<ProgressBar value={2} />);
  expect(screen.getByRole('progressbar').props.accessibilityValue).toEqual({
    now: 100,
    min: 0,
    max: 100,
  });
});
test('dropdown selection is functional', () => {
  const onValueChange = jest.fn();
  const screen = wrap(
    <Dropdown
      label="Choice"
      options={[{ value: 'a', label: 'Alpha' }]}
      value={null}
      onValueChange={onValueChange}
    />,
  );
  fireEvent.press(screen.getByText('Choice: Select'));
  fireEvent.press(screen.getByText('Alpha'));
  expect(onValueChange).toHaveBeenCalledWith('a');
});
