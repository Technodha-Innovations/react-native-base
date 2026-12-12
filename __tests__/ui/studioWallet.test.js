// created by Lakshit Desai
import React from 'react';
import { Alert } from '../../src/components/common/CommonComponents';
import { openDropdown } from './helpers/dropdown';
import {
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import WalletScreen from '../../src/screens/WalletScreen';
import ProductStudioScreen from '../../src/screens/ProductStudioScreen';

const navigation = { navigate: jest.fn() };
const wrap = Component =>
  render(
    <ThemeProvider>
      <Component navigation={navigation} />
    </ThemeProvider>,
  );
beforeEach(() => {
  jest.clearAllMocks();
  launchImageLibrary.mockResolvedValue({ didCancel: true });
});
afterEach(() => jest.restoreAllMocks());

function choose(screen, label, option) {
  openDropdown(screen, label);
  fireEvent.press(screen.getByRole('radio', { name: option }));
}

test('Wallet keeps Account selected and connects the Studio tab without inventing billing data', () => {
  const screen = wrap(WalletScreen);
  expect(screen.getByText('No plan yet')).toBeTruthy();
  expect(screen.getByText('Plan credits: —')).toBeTruthy();
  expect(screen.queryByText('developer verify')).toBeNull();
  expect(
    screen.getByRole('tab', { name: 'Account' }).props.accessibilityState
      .selected,
  ).toBe(true);
  fireEvent.press(screen.getByRole('tab', { name: 'Studio' }));
  expect(navigation.navigate).toHaveBeenCalledWith('ProductStudio');
});

test('Studio summary expands, estimates Premium quality and model count', () => {
  const screen = wrap(ProductStudioScreen);
  expect(screen.getByText('Est. Cost: 40 Credits')).toBeTruthy();
  fireEvent.press(screen.getByRole('radio', { name: 'Premium quality' }));
  choose(screen, 'Total models', '2');
  expect(screen.getByText('Est. Cost: 120 Credits')).toBeTruthy();
  fireEvent.press(screen.getByRole('checkbox', { name: 'Add watermark' }));
  expect(screen.getByText('Watermark')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'Photoshoot summary' }));
  expect(screen.queryByText('References')).toBeNull();
});

test('Studio allows custom category input and reference uploads without hidden dependencies', async () => {
  launchImageLibrary.mockResolvedValue({
    assets: [
      { uri: 'file:///garment.jpg', type: 'image/jpeg', fileSize: 1000 },
    ],
  });
  const screen = wrap(ProductStudioScreen);
  openDropdown(screen, 'Category');
  fireEvent.changeText(
    screen.getByLabelText('Search Category'),
    'Embroidered set',
  );
  fireEvent(screen.getByLabelText('Search Category'), 'submitEditing');
  expect(
    screen.getByRole('button', { name: 'Category' }).props.accessibilityHint,
  ).toBe('Embroidered set');
  fireEvent.press(
    screen.getByRole('button', { name: 'Add garment reference images' }),
  );
  await waitFor(() => expect(screen.getByText('1 image')).toBeTruthy());
  fireEvent.press(screen.getByRole('button', { name: 'Remove reference 1' }));
  expect(screen.getByText('0 images')).toBeTruthy();
});

test('Studio reports required fields before generation and validates model age', () => {
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const screen = wrap(ProductStudioScreen);
  fireEvent.changeText(screen.getByLabelText('Model age'), '0');
  fireEvent.press(screen.getByRole('button', { name: 'Generate Photoshoot' }));
  expect(screen.getByText('Enter a model age from 1 to 99.')).toBeTruthy();
  expect(alert).toHaveBeenCalledWith(
    'Complete your photoshoot',
    expect.stringContaining('garment reference image'),
    [expect.objectContaining({ text: 'OK' })],
  );
});

test('Product video switches the same screen, preserves both drafts and shows only video fields', async () => {
  launchImageLibrary.mockResolvedValue({
    assets: [
      {
        uri: 'file:///video-reference.jpg',
        type: 'image/jpeg',
        fileSize: 100 * 1024,
      },
    ],
  });
  const screen = wrap(ProductStudioScreen);
  const header = screen.getByTestId('workspace-header');
  const footer = screen.getByTestId('workspace-bottom-navigation');
  fireEvent.press(screen.getByRole('radio', { name: 'Premium quality' }));
  fireEvent.press(screen.getByRole('radio', { name: 'Product video' }));
  expect(screen.getByTestId('workspace-header')).toBe(header);
  expect(screen.getByTestId('workspace-bottom-navigation')).toBe(footer);
  expect(screen.queryByText('Soon')).toBeNull();
  expect(
    screen.getByRole('radio', { name: '15 seconds' }).props.accessibilityState
      .checked,
  ).toBe(true);
  expect(screen.getByText('Est. Cost: 500 Credits')).toBeTruthy();
  expect(screen.queryByLabelText('Model age')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Background' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Category' })).toBeNull();
  expect(screen.queryByRole('checkbox', { name: 'Add watermark' })).toBeNull();
  expect(screen.getAllByRole('checkbox')).toHaveLength(1);
  fireEvent(screen.getByLabelText('With Audio'), 'valueChange', false);
  expect(screen.queryByRole('button', { name: 'Garment Type' })).toBeNull();
  // Product video has no Model step.
  expect(screen.queryByText('Model')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Gender' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Total models' })).toBeNull();
  fireEvent.changeText(
    screen.getByLabelText('Theme description'),
    'Outdoor studio scene',
  );
  expect(screen.getByLabelText('Theme description').props.maxLength).toBe(500);
  fireEvent.press(screen.getByRole('radio', { name: '30 seconds' }));
  fireEvent.press(
    screen.getByRole('button', { name: 'Add one garment reference image' }),
  );
  await screen.findByText('1 image');
  expect(launchImageLibrary).toHaveBeenCalledWith(
    expect.objectContaining({ selectionLimit: 1 }),
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Product image' }));
  expect(
    screen.getByRole('radio', { name: 'Premium quality' }).props
      .accessibilityState.checked,
  ).toBe(true);
  expect(screen.getByText('0 images')).toBeTruthy();
  fireEvent.press(screen.getByRole('radio', { name: 'Product video' }));
  expect(screen.getByText('1 image')).toBeTruthy();
  expect(screen.getByLabelText('With Audio').props.value).toBe(false);
  expect(screen.getByLabelText('Theme description').props.value).toBe(
    'Outdoor studio scene',
  );
  expect(
    screen.getByRole('radio', { name: '30 seconds' }).props.accessibilityState
      .checked,
  ).toBe(true);
  expect(navigation.navigate).not.toHaveBeenCalled();
}, 30000);

test('Studio marks required fields in red and a full body outfit has no secondary garment', () => {
  const screen = wrap(ProductStudioScreen);
  expect(screen.getByText('Garment Type *')).toBeTruthy();
  expect(
    require('react-native').StyleSheet.flatten(
      screen.getAllByText('Required')[0].props.style,
    ).color,
  ).toBe('#D92D20');
  choose(screen, 'Garment Type', 'Upper wear');
  fireEvent.press(
    screen.getByRole('checkbox', { name: 'Add secondary garment' }),
  );
  // Secondary garment, category, subtype, fitting and length, each unlocked
  // in turn like the web form.
  const secondaryBlock = within(screen.getByTestId('studio-secondary-garment'));
  expect(secondaryBlock.getByText('Secondary garment *')).toBeTruthy();
  expect(secondaryBlock.getByText('Category *')).toBeTruthy();
  ['Category', 'Subtype', 'Length'].forEach(name =>
    expect(secondaryBlock.getByRole('button', { name })).toBeDisabled(),
  );
  expect(secondaryBlock.getByRole('button', { name: 'Fitting' })).toBeEnabled();
  openDropdown(secondaryBlock, 'Secondary garment');
  expect(screen.queryByRole('radio', { name: 'Upper wear' })).toBeNull();
  fireEvent.press(screen.getByRole('radio', { name: 'Bottom wear' }));
  expect(
    secondaryBlock.getByRole('button', { name: 'Category' }),
  ).toBeEnabled();
  expect(secondaryBlock.getByRole('button', { name: 'Length' })).toBeEnabled();
  expect(
    secondaryBlock.getByRole('button', { name: 'Subtype' }),
  ).toBeDisabled();
  choose(screen, 'Garment Type', 'Full body outfit');
  const secondary = screen.getByRole('checkbox', {
    name: 'Add secondary garment',
  });
  expect(secondary).toBeDisabled();
  expect(secondary).not.toBeChecked();
  expect(screen.queryByTestId('studio-secondary-garment')).toBeNull();
  expect(screen.getByText('Not needed for a full body outfit.')).toBeTruthy();
  // Greyed out while it can't be used.
  expect(
    require('react-native').StyleSheet.flatten(secondary.props.style)
      .backgroundColor,
  ).toBe('#EEF0F4');
});

test('the screen scrolls to the highest field that has an error', () => {
  const {
    SafeAreaScreen,
  } = require('../../src/components/common/CommonComponents');
  const {
    useErrorAnchor,
  } = require('../../src/components/common/KeyboardScreenContext');
  // A stand-in for a native view that reports where it is on screen.
  function Field({ y, error }) {
    const anchor = useErrorAnchor(error);
    React.useEffect(() => {
      anchor({ measureInWindow: callback => callback(0, y, 300, 40) });
    }, [anchor, y]);
    return null;
  }
  const screenRef = React.createRef();
  const screen = render(
    <ThemeProvider>
      <SafeAreaScreen screenRef={screenRef}>
        <Field y={150} error={false} />
        <Field y={900} error />
        <Field y={500} error />
      </SafeAreaScreen>
    </ThemeProvider>,
  );
  const scroller = screen.UNSAFE_getByType(require('react-native').ScrollView);
  const scrollTo = jest.fn();
  scroller.instance.scrollTo = scrollTo;
  scroller.instance.getNativeScrollRef = () => ({
    measureInWindow: callback => callback(0, 100, 400, 700),
  });
  screenRef.current.revealFirstError();
  // 500 (field) - 100 (top of the scroll area) - 24 (breathing room).
  return waitFor(() =>
    expect(scrollTo).toHaveBeenCalledWith({ y: 376, animated: true }),
  );
});
