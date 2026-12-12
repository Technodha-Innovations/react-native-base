// created by Lakshit Desai
import React from 'react';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import ProductStudioScreen from '../../src/screens/ProductStudioScreen';
import StudioGenerationCard from '../../src/components/workspace/StudioGenerationCard';
import StudioGenerationMonitor from '../../src/components/workspace/StudioGenerationMonitor';
import WorkspaceAlertHost from '../../src/components/workspace/WorkspaceAlertHost';
import { launchImageLibrary } from 'react-native-image-picker';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';
import { xtensoftApi } from '../../src/services/xtensoftApi';
import { openDropdown } from './helpers/dropdown';

jest.mock('../../src/services/xtensoftApi', () => {
  const actual = jest.requireActual('../../src/services/xtensoftApi');
  return {
    ...actual,
    xtensoftApi: Object.fromEntries(
      [
        'me',
        'wallet',
        'unread',
        'studioOptions',
        'taxonomy',
        'themes',
        'creditCosts',
        'generate',
        'job',
      ].map(name => [name, jest.fn()]),
    ),
  };
});
jest.mock('../../src/services/planningApi', () => ({
  planningApi: { pendingCount: async () => ({ count: 0 }) },
}));
const original = {
  auth: config.features.auth,
  flag: config.flags.xtensoftApi,
  base: config.network.apiBaseUrl,
};
let status, statusError, navigation;
beforeEach(async () => {
  jest.clearAllMocks();
  config.features.auth = true;
  config.flags.xtensoftApi = true;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  await act(async () =>
    session.login({
      accessToken: 'lifecycle-test',
      refreshToken: null,
      refreshMode: 'cookie',
      expiresAt: Date.now() + 3600000,
      user: { id: 'studio-lifecycle', first_name: 'Test' },
      roles: ['member'],
    }),
  );
  status = 'queued';
  navigation = { navigate: jest.fn() };
  statusError = false;
  xtensoftApi.me.mockResolvedValue({
    id: 'studio-lifecycle',
    first_name: 'Test',
  });
  xtensoftApi.wallet.mockResolvedValue({ balance: 500 });
  xtensoftApi.unread.mockResolvedValue({ unread_count: 0 });
  xtensoftApi.studioOptions.mockResolvedValue({
    segment: ['women'],
    backgrounds: ['Studio white'],
  });
  xtensoftApi.taxonomy.mockResolvedValue({
    options: [{ key: 'tops', label: 'Tops' }],
  });
  xtensoftApi.themes.mockResolvedValue([]);
  xtensoftApi.creditCosts.mockResolvedValue([
    { key: 'image_generation', credits: 40 },
  ]);
  xtensoftApi.generate.mockResolvedValue({ job_id: 'job-lifecycle' });
  xtensoftApi.job.mockImplementation(async () => {
    if (statusError) throw new Error('Network request failed');
    return {
      id: 'job-lifecycle',
      status,
      credit_status: status === 'completed' ? 'settled' : 'pending',
    };
  });
  launchImageLibrary.mockResolvedValue({
    assets: [
      {
        uri: 'file:///garment.jpg',
        fileName: 'garment.jpg',
        type: 'image/jpeg',
        base64: 'encoded',
        fileSize: 1000,
      },
    ],
  });
});
afterEach(async () => {
  jest.useRealTimers();
  await act(async () => session.logout());
  config.features.auth = original.auth;
  config.flags.xtensoftApi = original.flag;
  config.network.apiBaseUrl = original.base;
});
async function choose(screen, label, option) {
  openDropdown(screen, label);
  fireEvent.press(await screen.findByRole('radio', { name: option }));
}
async function readyStudio() {
  const screen = render(
    <ThemeProvider>
      <ProductStudioScreen navigation={navigation} />
      <StudioGenerationMonitor />
      <StudioGenerationCard navigation={navigation} />
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Product video' }));
  fireEvent.changeText(
    screen.getByLabelText('Theme description'),
    'Old video draft',
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Product image' }));
  await waitFor(() => expect(xtensoftApi.studioOptions).toHaveBeenCalled());
  await choose(screen, 'Segment / gender', 'women');
  await choose(screen, 'Garment Type', 'Upper wear');
  await choose(screen, 'Category', 'Tops');
  await choose(screen, 'Background', 'Studio white');
  fireEvent.press(
    screen.getByRole('button', { name: 'Add garment reference images' }),
  );
  await screen.findByText('1 image');
  return screen;
}
async function advance(ms) {
  await act(async () => {
    await jest.advanceTimersByTimeAsync(ms);
  });
}
async function submit(screen) {
  fireEvent.press(screen.getByRole('button', { name: 'Generate Photoshoot' }));
  fireEvent.press(screen.getByRole('button', { name: 'Generate' }));
  await advance(100);
}
test('accepted photoshoots open the library, free the Studio form and keep polling in the background', async () => {
  const screen = await readyStudio();
  jest.useFakeTimers();
  await submit(screen);
  expect(navigation.navigate).toHaveBeenCalledWith(
    'ContentLibrary',
    undefined,
    { pop: true },
  );
  // The form is ready for the next post while this one generates.
  expect(screen.getByText('0 images')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Category' })).toBeEnabled();
  expect(screen.getByRole('checkbox', { name: 'Add logo' })).toBeEnabled();
  expect(screen.getByLabelText('Generating photoshoot')).toBeTruthy();
  statusError = true;
  await advance(3000);
  expect(screen.getByText(/Retrying status automatically/)).toBeTruthy();
  statusError = false;
  status = 'running';
  await advance(10000);
  expect(
    screen.getByText(/running · Generating in the background/),
  ).toBeTruthy();
  jest.setSystemTime(Date.now() + 6 * 60000);
  await advance(3000);
  expect(screen.getByLabelText('Generating photoshoot')).toBeTruthy();
  status = 'completed';
  await advance(3000);
  await waitFor(() =>
    expect(screen.getByText('Photoshoot completed')).toBeTruthy(),
  );
  expect(screen.queryByLabelText('Generating photoshoot')).toBeNull();
  fireEvent.press(screen.getByRole('radio', { name: 'Product video' }));
  expect(screen.getByLabelText('Theme description').props.value).toBe('');
  expect(xtensoftApi.generate).toHaveBeenCalledTimes(1);
}, 30000);

test('landscape is Premium-only, age range is a hint and design labels expose an input plus three radio positions', async () => {
  const screen = await readyStudio();
  openDropdown(screen, 'Aspect ratio');
  expect(screen.queryByRole('radio', { name: /Landscape/ })).toBeNull();
  fireEvent.press(
    screen.getByRole('radio', { name: 'Portrait – 2:3 (916 × 1374 px)' }),
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Premium quality' }));
  await choose(screen, 'Aspect ratio', 'Landscape – 3:2 (1374 × 916 px)');
  fireEvent.press(screen.getByRole('radio', { name: 'Standard quality' }));
  expect(
    screen.getByRole('button', { name: 'Aspect ratio' }).props
      .accessibilityHint,
  ).toBe('Portrait – 2:3 (916 × 1374 px)');
  expect(screen.getByLabelText('Model age').props.placeholder).toBe('1–99');
  expect(screen.getByLabelText('Model age').props.value).toBe('');
  fireEvent.press(screen.getByRole('checkbox', { name: 'Add design number' }));
  fireEvent.changeText(screen.getByLabelText('Design number'), 'DN-104');
  fireEvent.press(screen.getByRole('radio', { name: 'Bottom center' }));
  expect(screen.getByRole('radio', { name: 'Bottom center' })).toBeChecked();
  expect(screen.getByRole('radio', { name: 'Bottom left' })).not.toBeChecked();
  expect(screen.getByRole('radio', { name: 'Bottom right' })).not.toBeChecked();
  jest.useFakeTimers();
  await submit(screen);
  expect(
    xtensoftApi.generate.mock.calls[0][0].photoshoot.design_number,
  ).toEqual({
    enabled: true,
    text: 'DN-104',
    position: 'bottom_center',
  });
  expect(screen.queryByLabelText('Design number')).toBeNull();
}, 30000);
test.each(['failed', 'canceled'])(
  '%s jobs stop the loader and let the user restore the form to correct or retry',
  async terminal => {
    const screen = await readyStudio();
    jest.useFakeTimers();
    await submit(screen);
    expect(screen.getByText('0 images')).toBeTruthy();
    status = terminal;
    await advance(3000);
    expect(screen.getByText('Photoshoot failed')).toBeTruthy();
    expect(screen.queryByLabelText('Generating photoshoot')).toBeNull();
    fireEvent.press(
      screen.getByRole('button', { name: 'Edit and retry in Studio' }),
    );
    await advance(100);
    expect(screen.getByText('1 image')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Category' }).props.accessibilityHint,
    ).toBe('tops');
    expect(
      screen.getByRole('button', { name: 'Generate Photoshoot' }),
    ).toBeEnabled();
    const calls = xtensoftApi.job.mock.calls.length;
    await advance(30000);
    expect(xtensoftApi.job).toHaveBeenCalledTimes(calls);
    expect(xtensoftApi.generate).toHaveBeenCalledTimes(1);
  },
  30000,
);
test('an unaccepted submit keeps the photo and reuses its request key only when the user retries', async () => {
  const screen = await readyStudio();
  xtensoftApi.generate.mockRejectedValueOnce(new Error('Service unavailable'));
  jest.useFakeTimers();
  await submit(screen);
  expect(screen.getByText('Service unavailable')).toBeTruthy();
  expect(screen.getByText('1 image')).toBeTruthy();
  expect(xtensoftApi.job).not.toHaveBeenCalled();
  await advance(30000);
  expect(xtensoftApi.generate).toHaveBeenCalledTimes(1);
  fireEvent.press(screen.getByRole('button', { name: 'OK' }));
  await submit(screen);
  expect(xtensoftApi.generate.mock.calls[1][0].idempotency_key).toBe(
    xtensoftApi.generate.mock.calls[0][0].idempotency_key,
  );
  status = 'completed';
  await advance(3000);
  expect(screen.getByText('0 images')).toBeTruthy();
}, 30000);

test('choosing the segment after the category keeps the category, so Generate needs no second entry', async () => {
  const screen = render(
    <ThemeProvider>
      <ProductStudioScreen navigation={navigation} />
      <StudioGenerationMonitor />
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );
  await waitFor(() => expect(xtensoftApi.studioOptions).toHaveBeenCalled());
  // Page order: Garment (step 3) before Model (step 4).
  await choose(screen, 'Garment Type', 'Upper wear');
  await choose(screen, 'Category', 'Tops');
  await choose(screen, 'Segment / gender', 'women');
  expect(
    screen.getByRole('button', { name: 'Category' }).props.accessibilityHint,
  ).toBe('tops');
  await choose(screen, 'Background', 'Studio white');
  fireEvent.press(
    screen.getByRole('button', { name: 'Add garment reference images' }),
  );
  await screen.findByText('1 image');
  jest.useFakeTimers();
  await submit(screen);
  expect(screen.queryByText('Complete your photoshoot')).toBeNull();
  expect(xtensoftApi.generate).toHaveBeenCalledTimes(1);
  expect(
    xtensoftApi.generate.mock.calls[0][0].photoshoot.garment.garment_type,
  ).toBe('tops');
}, 30000);
