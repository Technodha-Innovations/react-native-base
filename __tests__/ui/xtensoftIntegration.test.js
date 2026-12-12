// created by Lakshit Desai
import React from 'react';
import {
  act,
  fireEvent,
  render,
  waitFor,
  within,
} from '@testing-library/react-native';
import { Linking } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';
import { xtensoftApi } from '../../src/services/xtensoftApi';
import { planningApi } from '../../src/services/planningApi';
import WorkspaceAlertHost from '../../src/components/workspace/WorkspaceAlertHost';
import ContentLibraryScreen from '../../src/screens/ContentLibraryScreen';
import WalletScreen from '../../src/screens/WalletScreen';
import BrandKitConfigurationScreen from '../../src/screens/BrandKitConfigurationScreen';
import ProfileSecurityProfileScreen from '../../src/screens/ProfileSecurityProfileScreen';
import ProductStudioScreen from '../../src/screens/ProductStudioScreen';
import StudioGenerationCard from '../../src/components/workspace/StudioGenerationCard';
import PlanPostScreen from '../../src/screens/PlanPostScreen';
import PlanMonthScreen from '../../src/screens/PlanMonthScreen';
import DashboardScreen from '../../src/screens/DashboardScreen';
import NotificationScreen from '../../src/screens/NotificationScreen';
import { preferences } from '../../src/core/storage/nativeStorage';
import { openDropdown } from './helpers/dropdown';
jest.mock('@react-native-community/datetimepicker', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('../../src/services/xtensoftApi', () => {
  const actual = jest.requireActual('../../src/services/xtensoftApi');
  return {
    ...actual,
    xtensoftApi: Object.fromEntries(
      [
        'me',
        'updateProfile',
        'wallet',
        'subscription',
        'notifyWalletOwner',
        'unread',
        'content',
        'overview',
        'queueSummary',
        'creditUsage',
        'transactions',
        'brandKit',
        'brandKitImage',
        'watermark',
        'designNumber',
        'outroAnimations',
        'request',
        'saveBrandKit',
        'saveWatermark',
        'saveDesignNumber',
        'studioOptions',
        'themes',
        'relations',
        'planVideo',
        'taxonomy',
        'creditCosts',
        'generate',
        'job',
        'sessions',
        'notifications',
        'markRead',
        'readAll',
      ].map(name => [name, jest.fn()]),
    ),
  };
});
jest.mock('../../src/services/planningApi', () => {
  const actual = jest.requireActual('../../src/services/planningApi');
  return {
    ...actual,
    planningApi: {
      ...actual.planningApi,
      orders: jest.fn(),
      pendingCount: jest.fn(),
      quota: jest.fn(),
      cost: jest.fn(),
      analysePhoto: jest.fn(),
      createWithPhoto: jest.fn(),
      studioImages: jest.fn(),
      studioPhotoForUpload: jest.fn(),
      uploadMonthPhoto: jest.fn(),
      previewMonth: jest.fn(),
      applyMonth: jest.fn(),
    },
  };
});
let user;
const original = {
  auth: config.features.auth,
  base: config.network.apiBaseUrl,
  flag: config.flags.xtensoftApi,
};
const wrap = Component =>
  render(
    <ThemeProvider>
      <Component
        navigation={{
          navigate: jest.fn(),
          reset: jest.fn(),
          setParams: jest.fn(),
        }}
      />
      <StudioGenerationCard navigation={{ navigate: jest.fn() }} />
      <WorkspaceAlertHost />
    </ThemeProvider>,
  );

beforeEach(async () => {
  jest.clearAllMocks();
  config.features.auth = true;
  config.flags.xtensoftApi = true;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  user = {
    id: 'api-test-user',
    first_name: 'API',
    last_name: 'User',
    email: 'api@example.test',
    role: 'member',
  };
  await act(async () =>
    session.login({
      accessToken: 'test-access',
      refreshToken: null,
      refreshMode: 'cookie',
      expiresAt: Date.now() + 3600000,
      user,
      roles: ['member'],
    }),
  );
  xtensoftApi.me.mockImplementation(async () => user);
  planningApi.pendingCount.mockResolvedValue({ count: 0 });
  xtensoftApi.updateProfile.mockImplementation(async body => {
    user = { ...user, ...body };
    return user;
  });
  xtensoftApi.wallet.mockResolvedValue({ balance: 123 });
  xtensoftApi.subscription.mockResolvedValue({
    subscription: null,
    usage: { credits: { balance: 123, plan: 123, pack: 0 } },
  });
  planningApi.orders.mockResolvedValue({
    orders: [],
    pagination: { page: 1, page_size: 10, total_items: 0 },
  });
  xtensoftApi.overview.mockResolvedValue({});
  xtensoftApi.queueSummary.mockResolvedValue({});
  xtensoftApi.creditUsage.mockResolvedValue([]);
  xtensoftApi.unread.mockResolvedValue({ unread_count: 2 });
  xtensoftApi.transactions.mockResolvedValue({
    items: [
      {
        id: 'txn',
        type: 'purchase',
        reason: 'API credit purchase',
        amount: 50,
        balance_after: 123,
        created_at: '2026-10-20T12:00:00Z',
      },
    ],
    total: 1,
  });
  xtensoftApi.brandKit.mockResolvedValue({
    configured: true,
    logo_position: 'top_right',
    logo_size_ratio: 0.16,
  });
  xtensoftApi.brandKitImage.mockResolvedValue('data:image/png;base64,TEST');
  xtensoftApi.watermark.mockResolvedValue({ position: 'center', opacity: 0.5 });
  xtensoftApi.designNumber.mockResolvedValue({
    position: 'bottom_right',
    size_ratio: 0.028,
  });
  xtensoftApi.request.mockResolvedValue({ exists: false });
  xtensoftApi.outroAnimations.mockResolvedValue({
    options: [
      { key: 'fade', label: 'Fade' },
      { key: 'slide', label: 'Slide' },
    ],
  });
  xtensoftApi.saveBrandKit.mockResolvedValue({});
  xtensoftApi.sessions.mockResolvedValue([]);
  xtensoftApi.studioOptions.mockResolvedValue({
    segment: ['women', 'men'],
    ethnicity: ['Indian'],
    hair: ['Black straight'],
    poses: ['Standing'],
    backgrounds: ['Studio white'],
    fittings: ['Regular Fit'],
    shoes: ['Heels'],
    accessories: ['Watch'],
  });
  xtensoftApi.taxonomy.mockResolvedValue({
    options: [{ key: 'tops', label: 'Tops' }],
  });
  xtensoftApi.themes.mockResolvedValue([
    { key: 'wedding', label: 'Wedding celebration' },
  ]);
  xtensoftApi.relations.mockResolvedValue([
    { key: 'friends', label: 'Friends' },
  ]);
  xtensoftApi.planVideo.mockResolvedValue({
    prompt_mode: 'multi',
    image_prompt: 'Model wearing the supplied garment',
    negative_prompt: 'No changed print',
    base_video_prompt: 'Gentle movement',
    shot_prompts: ['Front view', 'Walking', 'Fabric details'],
  });
  xtensoftApi.creditCosts.mockResolvedValue([
    { key: 'image_generation', credits: 40 },
    { key: 'image_generation_premium', credits: 60 },
    { key: 'video_generation', credits: 500 },
    { key: 'video_regeneration', credits: 150 },
  ]);
  xtensoftApi.generate.mockResolvedValue({ job_id: 'job-1' });
  xtensoftApi.job.mockResolvedValue({ id: 'job-1', status: 'completed' });
  xtensoftApi.content.mockImplementation(async params => {
    const items = [
      {
        run_id: 'photo',
        product_name: 'API product photo',
        post_type: 'image',
        approval_status: 'pending',
        created_at: new Date().toISOString(),
        images: ['/api/runs/photo/artifacts/preview.jpg'],
      },
      {
        run_id: 'video',
        product_name: 'API product video',
        post_type: 'video',
        approval_status: 'generating',
        created_at: new Date().toISOString(),
      },
    ].filter(
      item =>
        (!params.type || item.post_type === params.type) &&
        (!params.status ||
          (params.status === 'processing'
            ? item.approval_status === 'generating'
            : item.approval_status === params.status)) &&
        (!params.search || item.product_name.includes(params.search)),
    );
    return { items, pagination: { total_items: items.length } };
  });
});
afterEach(async () => {
  await act(async () => session.logout());
  config.features.auth = original.auth;
  config.flags.xtensoftApi = original.flag;
  config.network.apiBaseUrl = original.base;
});

test.each([
  ['Library', ContentLibraryScreen],
  ['Dashboard', DashboardScreen],
])(
  '%s plays video cards inline and opens Review only from their details',
  async (_, Component) => {
    xtensoftApi.content.mockResolvedValue({
      items: [
        {
          run_id: 'clip',
          product_name: 'API product video',
          post_type: 'reel',
          approval_status: 'pending',
          video: '/api/clip.mp4?token=signed',
          images: [],
        },
      ],
      pagination: { total_items: 1 },
    });
    const navigation = { navigate: jest.fn(), reset: jest.fn() };
    const screen = render(
      <ThemeProvider>
        <Component navigation={navigation} />
      </ThemeProvider>,
    );
    fireEvent.press(
      await screen.findByRole('button', { name: 'Play API product video' }),
    );
    expect(
      screen.getByTestId('inline-video-API product video').props.paused,
    ).toBe(false);
    expect(
      screen.getByTestId('inline-video-API product video').props.source,
    ).toMatchObject({
      uri: 'https://api.xtensoft.test/api/clip.mp4?token=signed',
      headers: { Authorization: 'Bearer test-access' },
    });
    expect(navigation.navigate).not.toHaveBeenCalled();
    fireEvent.press(
      screen.getByRole('button', { name: 'Review API product video' }),
    );
    expect(navigation.navigate).toHaveBeenCalledWith(
      'ReviewOutput',
      { runId: 'clip' },
      { pop: true },
    );
  },
  15000,
);

test('Dashboard delete keeps its slide after cancellation or failure and removes it only after API success', async () => {
  xtensoftApi.content.mockResolvedValue({
    items: [
      {
        run_id: 'photo',
        product_name: 'Carousel garment',
        post_type: 'image',
        approval_status: 'pending',
        images: ['/api/photo.jpg'],
      },
    ],
  });
  const screen = wrap(DashboardScreen);
  await screen.findByText('Carousel garment');
  fireEvent.press(
    screen.getByRole('button', { name: 'Delete Carousel garment' }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Cancel' }));
  expect(xtensoftApi.request).not.toHaveBeenCalled();
  xtensoftApi.request.mockRejectedValueOnce(new Error('Cannot remove content'));
  fireEvent.press(
    screen.getByRole('button', { name: 'Delete Carousel garment' }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  await screen.findByText('Cannot remove content');
  expect(screen.getByText('Carousel garment')).toBeTruthy();
  fireEvent.press(screen.getByRole('button', { name: 'OK' }));
  xtensoftApi.request.mockResolvedValueOnce({ deleted: true });
  fireEvent.press(
    screen.getByRole('button', { name: 'Delete Carousel garment' }),
  );
  fireEvent.press(screen.getByRole('button', { name: 'Remove' }));
  expect(await screen.findByText('No recent content.')).toBeTruthy();
  expect(xtensoftApi.request).toHaveBeenLastCalledWith(
    '05_content_runs_review_screen.delete_run',
    { path: { run_id: 'photo' } },
  );
});

test('Library sends filter parameters and renders server results without reference fixtures', async () => {
  const screen = wrap(ContentLibraryScreen);
  await screen.findByText('API product photo');
  expect(screen.getByLabelText('API product photo').props.source).toMatchObject(
    {
      uri: 'https://api.xtensoft.test/api/runs/photo/artifacts/preview.jpg',
      headers: { Authorization: 'Bearer test-access' },
    },
  );
  expect(screen.queryByText('women Kurti')).toBeNull();
  openDropdown(screen, 'Type filter: All Types');
  fireEvent.press(screen.getByRole('radio', { name: 'Video' }));
  await waitFor(() =>
    expect(screen.queryByText('API product photo')).toBeNull(),
  );
  expect(await screen.findByText('API product video')).toBeTruthy();
  openDropdown(screen, 'Status filter: All Statuses');
  fireEvent.press(screen.getByRole('radio', { name: 'Processing' }));
  openDropdown(screen, 'Date filter: All Time');
  fireEvent.press(screen.getByRole('radio', { name: 'Last 7 Days' }));
  await waitFor(() =>
    expect(xtensoftApi.content).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'video',
        status: 'processing',
        range: 'week',
      }),
      expect.anything(),
    ),
  );
  expect(await screen.findByText('API product video')).toBeTruthy();
}, 30000);

test('video uses API themes, requires scenario review and submits only the edited approved plan', async () => {
  launchImageLibrary.mockResolvedValue({
    assets: [
      {
        uri: 'file:///video-reference.jpg',
        fileName: 'reference.jpg',
        type: 'image/jpeg',
        fileSize: 100 * 1024,
        base64: 'encoded-reference',
      },
    ],
  });
  const screen = wrap(ProductStudioScreen);
  fireEvent.press(screen.getByRole('radio', { name: 'Product video' }));
  await waitFor(() => expect(xtensoftApi.studioOptions).toHaveBeenCalled());
  expect(screen.queryByRole('button', { name: 'Gender' })).toBeNull();
  fireEvent.changeText(
    screen.getByLabelText('Theme description'),
    'Wedding celebration',
  );
  fireEvent.press(
    screen.getByRole('button', { name: 'Add one garment reference image' }),
  );
  await screen.findByText('1 image');
  fireEvent.press(
    screen.getByRole('button', { name: 'Review video scenario' }),
  );
  await screen.findByLabelText('Shot 1 prompt');
  expect(xtensoftApi.generate).not.toHaveBeenCalled();
  expect(xtensoftApi.planVideo).toHaveBeenCalledWith(
    expect.objectContaining({
      regenerate_count: 0,
      photoshoot: expect.objectContaining({
        post_type: 'video',
        quality_tier: 'basic',
        theme_custom: 'Wedding celebration',
      }),
    }),
  );
  expect(xtensoftApi.planVideo.mock.calls[0][0]).not.toHaveProperty(
    'idempotency_key',
  );
  expect(xtensoftApi.planVideo.mock.calls[0][0].photoshoot).not.toHaveProperty(
    'segment',
  );
  fireEvent(screen.getByLabelText('With Audio'), 'valueChange', false);
  expect(screen.queryByLabelText('Shot 1 prompt')).toBeNull();
  fireEvent.press(
    screen.getByRole('button', { name: 'Review video scenario' }),
  );
  await screen.findByLabelText('Shot 1 prompt');
  fireEvent.changeText(
    screen.getByLabelText('Shot 1 prompt'),
    'Slow close-up of the exact print',
  );
  fireEvent.press(
    screen.getByRole('button', { name: 'Confirm & generate video' }),
  );
  expect(xtensoftApi.generate).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Generate' }));
  await waitFor(() => expect(xtensoftApi.generate).toHaveBeenCalledTimes(1));
  expect(xtensoftApi.generate).toHaveBeenCalledWith(
    expect.objectContaining({
      idempotency_key: expect.stringMatching(/^mobile-/),
      photoshoot: expect.objectContaining({
        post_type: 'video',
        video: { duration_seconds: 15, generate_audio: false },
        theme_custom: 'Wedding celebration',
      }),
      approved_video_plan: expect.objectContaining({
        prompt_mode: 'multi',
        shot_prompts: [
          'Slow close-up of the exact print',
          'Walking',
          'Fabric details',
        ],
      }),
    }),
  );
  expect(await screen.findByText('Video completed')).toBeTruthy();
}, 30000);
test('Wallet and header share the authenticated balance and show server transactions', async () => {
  const browser = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  xtensoftApi.subscription.mockResolvedValue({
    subscription: {
      plan: { name: 'Pro' },
      status: 'active',
      period_start: '2026-11-05',
      period_end: '2026-12-05',
    },
    can_purchase: true,
    usage: {
      month_label: 'November 2026',
      posts: { used: 20, limit: 20 },
      carousels: { used: 9, limit: 10 },
      reels: { used: 10, limit: 10 },
      seats: { used: 3, limit: 3 },
      credits: { balance: 123, plan: 123, pack: 0 },
    },
  });
  xtensoftApi.transactions.mockImplementation(async params => ({
    transactions: Array.from(
      {
        length:
          params.transaction_type === 'grant'
            ? 1
            : Math.min(
                params.page_size,
                28 - (params.page - 1) * params.page_size,
              ),
      },
      (_, index) => ({
        id: String(params.page) + '-' + index,
        type: params.transaction_type || 'usage',
        description:
          params.transaction_type === 'grant'
            ? 'Plan grant from API'
            : params.page === 2
              ? 'Older API transaction ' + index
              : 'API credit purchase ' + index,
        amount: params.transaction_type === 'grant' ? 100 : -50,
        balance_after: 123,
        created_at: '2026-11-28T07:04:00Z',
      }),
    ),
    pagination: {
      page: params.page,
      page_size: params.page_size,
      total_items: params.transaction_type === 'grant' ? 1 : 28,
    },
  }));
  planningApi.orders.mockImplementation(async params => ({
    orders:
      params.status === 'failed'
        ? []
        : [
            {
              id: 'order-1',
              plan_name_snapshot: 'Pro plan order',
              amount_inr: 999,
              credits_purchased: 1000,
              status: 'paid',
              created_at: '2026-11-28T07:04:00Z',
            },
          ],
    pagination: {
      page: params.page,
      page_size: params.page_size,
      total_items: params.status === 'failed' ? 0 : 1,
    },
  }));
  const screen = wrap(WalletScreen);
  await screen.findByRole('button', { name: 'Credit balance, 123 credits' });
  expect(await screen.findByText('API credit purchase 0')).toBeTruthy();
  expect(await screen.findByText('Pro')).toBeTruthy();
  expect(screen.getByText('Active')).toBeTruthy();
  expect(screen.getByText('05-11-2026')).toBeTruthy();
  expect(screen.getByText('05-12-2026')).toBeTruthy();
  expect(screen.getByText('123 plan · 0 pack')).toBeTruthy();
  expect(screen.getByTestId('wallet-usage-posts')).toHaveTextContent(
    /20\s*of 20 used\s*Limit reached/,
  );
  expect(screen.getByTestId('wallet-usage-carousels')).toHaveTextContent(
    /9\s*of 10 used\s*1 remaining/,
  );
  expect(screen.getByTestId('wallet-usage-reels')).toHaveTextContent(
    /10\s*of 10 used\s*Limit reached/,
  );
  expect(screen.getByTestId('wallet-usage-seats')).toHaveTextContent(
    /3\s*of 3 used\s*Limit reached/,
  );
  expect(screen.queryByText('Not Found')).toBeNull();
  expect(xtensoftApi.subscription).toHaveBeenCalledWith(expect.anything());
  const tx = within(screen.getByTestId('wallet-transactions'));
  expect(tx.getByText('Showing 1–10 of 28')).toBeTruthy();
  fireEvent.press(tx.getByRole('button', { name: 'Next' }));
  await screen.findByText('Older API transaction 0');
  expect(xtensoftApi.transactions).toHaveBeenLastCalledWith(
    { page: 2, page_size: 10 },
    expect.anything(),
  );
  openDropdown(screen, 'Type filter: all');
  fireEvent.press(screen.getByRole('radio', { name: 'Plan credits' }));
  await screen.findByText('Plan grant from API');
  expect(xtensoftApi.transactions).toHaveBeenLastCalledWith(
    { page: 1, page_size: 10, transaction_type: 'grant' },
    expect.anything(),
  );
  expect(tx.getByText('Showing 1–1 of 1')).toBeTruthy();
  fireEvent.press(
    screen.getByRole('button', { name: 'Clear transaction filters' }),
  );
  await screen.findByText('API credit purchase 0');
  expect(xtensoftApi.transactions).toHaveBeenLastCalledWith(
    { page: 1, page_size: 10 },
    expect.anything(),
  );
  openDropdown(tx, 'Rows per page filter: 10');
  fireEvent.press(screen.getByRole('radio', { name: '25' }));
  await waitFor(() => expect(tx.getByText('Showing 1–25 of 28')).toBeTruthy());
  expect(xtensoftApi.transactions).toHaveBeenLastCalledWith(
    { page: 1, page_size: 25 },
    expect.anything(),
  );
  const purchases = within(screen.getByTestId('wallet-orders'));
  expect(purchases.getByText('Pro plan order')).toBeTruthy();
  expect(purchases.getByText('Amount: ₹999')).toBeTruthy();
  expect(purchases.getByText('Credits: 1,000')).toBeTruthy();
  openDropdown(screen, 'Status filter: all');
  fireEvent.press(screen.getByRole('radio', { name: 'Failed' }));
  await screen.findByText('No matching orders');
  expect(planningApi.orders).toHaveBeenLastCalledWith(
    { page: 1, page_size: 10, status: 'failed' },
    expect.anything(),
  );
  fireEvent.press(
    screen.getByRole('button', { name: 'Add credits or change plan' }),
  );
  await waitFor(() =>
    expect(browser).toHaveBeenCalledWith(
      'https://api.xtensoft.test/app/billing/plans',
    ),
  );
  expect(screen.queryByText('developer verify')).toBeNull();
  expect(
    await screen.findByRole('button', { name: 'Notifications, 2 unread' }),
  ).toBeTruthy();
  browser.mockRestore();
}, 30000);
test('Brand Kit saves backend field names and percentage ratios', async () => {
  const screen = wrap(BrandKitConfigurationScreen);
  expect(
    (await screen.findByLabelText('Brand logo')).props.source,
  ).toMatchObject({
    uri: 'data:image/png;base64,TEST',
  });
  expect(xtensoftApi.brandKitImage).toHaveBeenCalledWith(
    'logo',
    expect.anything(),
  );
  fireEvent.press(screen.getByRole('radio', { name: 'Top left' }));
  await screen.findByRole('button', { name: 'Outro animation' });
  openDropdown(screen, 'Outro animation');
  fireEvent.press(await screen.findByRole('radio', { name: 'Slide' }));
  fireEvent.press(screen.getByRole('button', { name: 'Save logo' }));
  await waitFor(() =>
    expect(xtensoftApi.saveBrandKit).toHaveBeenCalledWith(
      expect.objectContaining({
        logo_position: 'top_left',
        logo_size_ratio: 0.16,
        logo_outro: {
          duration_seconds: 3,
          background: 'solid',
          animation: 'slide',
        },
      }),
    ),
  );
  expect(await screen.findByText('Brand settings saved')).toBeTruthy();
});
test('profile updates names through the API while email remains provider-managed', async () => {
  const screen = wrap(ProfileSecurityProfileScreen);
  await waitFor(() => expect(xtensoftApi.me).toHaveBeenCalled());
  expect(screen.getByLabelText('Email address').props.editable).toBe(false);
  fireEvent.changeText(screen.getByLabelText('Full name'), 'Updated Person');
  fireEvent.press(screen.getByRole('button', { name: 'Save profile' }));
  await waitFor(() =>
    expect(xtensoftApi.updateProfile).toHaveBeenCalledWith({
      first_name: 'Updated',
      last_name: 'Person',
    }),
  );
  expect(await screen.findByText('Profile updated.')).toBeTruthy();
  expect(session.snapshot().user.first_name).toBe('Updated');
});
test('Studio and Calendar planning use server assets and submit the selected references', async () => {
  launchImageLibrary.mockResolvedValue({
    assets: [
      {
        uri: 'file:///garment.jpg',
        fileName: 'garment.jpg',
        type: 'image/jpeg',
        fileSize: 1000,
        base64: 'image-data',
      },
    ],
  });
  const screen = wrap(ProductStudioScreen);
  await waitFor(() => expect(xtensoftApi.studioOptions).toHaveBeenCalled());
  openDropdown(screen, 'Segment / gender');
  fireEvent.press(await screen.findByRole('radio', { name: 'women' }));
  openDropdown(screen, 'Garment Type');
  fireEvent.press(screen.getByRole('radio', { name: 'Upper wear' }));
  openDropdown(screen, 'Category');
  fireEvent.press(await screen.findByRole('radio', { name: 'Tops' }));
  openDropdown(screen, 'Background');
  fireEvent.press(await screen.findByRole('radio', { name: 'Studio white' }));
  fireEvent.press(
    screen.getByRole('button', { name: 'Add garment reference images' }),
  );
  await screen.findByText('1 image');
  fireEvent.press(screen.getByRole('button', { name: 'Generate Photoshoot' }));
  expect(xtensoftApi.generate).not.toHaveBeenCalled();
  fireEvent.press(screen.getByRole('button', { name: 'Generate' }));
  await waitFor(() => expect(xtensoftApi.generate).toHaveBeenCalledTimes(1));
  expect(xtensoftApi.generate).toHaveBeenCalledWith(
    expect.objectContaining({
      idempotency_key: expect.stringMatching(/^mobile-/),
      photoshoot: expect.objectContaining({
        segment: 'women',
        garment: expect.objectContaining({
          primary: 'upper',
          garment_type: 'tops',
        }),
      }),
    }),
  );
  expect(await screen.findByText('Photoshoot completed')).toBeTruthy();
  await waitFor(() => expect(screen.getByText('0 images')).toBeTruthy());
  screen.unmount();

  planningApi.quota.mockResolvedValue({ remaining: { carousel: 3, reel: 1 } });
  planningApi.cost.mockResolvedValue({ plan_included: true });
  planningApi.analysePhoto.mockResolvedValue({
    facts: {
      product_category: 'clothing',
      product_type: 'Embroidered kurta',
      garment_name: 'Embroidered kurta',
      fabric: 'Cotton',
      color: 'Black',
      detail_level: 'fine_detail',
      model_gender: 'female',
    },
  });
  planningApi.createWithPhoto.mockResolvedValue({
    slot_id: 'slot-new',
    version: 1,
  });
  xtensoftApi.studioOptions.mockResolvedValue({
    backgrounds: [{ key: 'garden', label: 'API sunlit garden' }],
    ethnicity: [{ key: 'look', label: 'API model look' }],
    hair: ['API hair style'],
    poses: ['API natural pose'],
  });
  const PlannedPost = props => (
    <PlanPostScreen
      {...props}
      route={{
        params: {
          date: new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10),
        },
      }}
    />
  );
  const plan = wrap(PlannedPost);
  expect(
    plan.getByRole('button', { name: 'Create & schedule post' }),
  ).toBeDisabled();
  // Some galleries return no MIME type; the file name still identifies a JPEG.
  launchImageLibrary.mockResolvedValueOnce({
    assets: [
      {
        uri: 'content://media/external/images/1000000252',
        fileName: '1000000252.JPG',
        fileSize: 2000,
      },
    ],
  });
  fireEvent.press(plan.getByRole('button', { name: 'Add photo' }));
  // Adding a photo only shows it; details are reviewed on request.
  expect(await plan.findByText('Image ready for detail review')).toBeTruthy();
  expect(plan.getByText('1000000252.JPG')).toBeTruthy();
  expect(plan.getByText('0.0 MB · JPEG')).toBeTruthy();
  expect(planningApi.analysePhoto).not.toHaveBeenCalled();
  fireEvent.press(plan.getByRole('button', { name: 'Review image details' }));
  await waitFor(() =>
    expect(planningApi.analysePhoto).toHaveBeenCalledWith(
      expect.objectContaining({
        uri: 'content://media/external/images/1000000252',
        type: 'image/jpeg',
      }),
    ),
  );
  await waitFor(() =>
    expect(plan.getByLabelText('Product type *').props.value).toBe(
      'Embroidered kurta',
    ),
  );
  expect(plan.getByLabelText('Material / fabric (optional)').props.value).toBe(
    'Cotton',
  );
  expect(plan.getByLabelText('Colour (optional)').props.value).toBe('Black');
  await waitFor(() =>
    expect(xtensoftApi.studioOptions).toHaveBeenLastCalledWith(
      'women',
      expect.anything(),
    ),
  );
  fireEvent.changeText(plan.getByLabelText('SKU (optional)'), 'KURTA-104');
  fireEvent.changeText(plan.getByLabelText('Product type *'), 'Reviewed kurta');
  for (const [field, value] of [
    ['Scene *', 'API sunlit garden'],
    ['Ethnicity / look (optional)', 'API model look'],
    ['Hair (optional)', 'API hair style'],
    ['Pose (optional)', 'API natural pose'],
    ['Preferred background (optional)', 'API sunlit garden'],
  ]) {
    openDropdown(
      plan,
      new RegExp(
        '^' + field.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' filter:',
      ),
    );
    fireEvent.press(await plan.findByRole('radio', { name: value }));
  }
  openDropdown(plan, /^Creative direction \(optional\) filter:/);
  fireEvent.changeText(
    plan.getByLabelText('Search creative direction (optional) options'),
    'Customer campaign direction',
  );
  fireEvent.press(
    plan.getByRole('button', { name: 'Use Customer campaign direction' }),
  );
  openDropdown(plan, 'Model age range * filter: Adult 25-34');
  fireEvent.press(plan.getByRole('radio', { name: 'Teen 13-17' }));
  fireEvent.press(plan.getByRole('radio', { name: 'Reel' }));
  expect(plan.queryByText('Model-wearing image direction')).toBeNull();
  expect(plan.queryByRole('button', { name: /^Model gender/ })).toBeNull();
  fireEvent.press(plan.getByRole('radio', { name: 'Carousel' }));
  expect(plan.getByText('Model-wearing image direction')).toBeTruthy();
  expect(
    plan.getByRole('button', { name: 'Model age range * filter: Teen 13-17' }),
  ).toBeTruthy();
  fireEvent.press(plan.getByRole('radio', { name: 'Reel' }));
  expect(await plan.findByText(/No wallet credits are required/)).toBeTruthy();
  fireEvent.press(
    plan.getByRole('checkbox', {
      name: 'The selected image clearly shows the garment *',
    }),
  );
  expect(
    plan.getByRole('button', { name: 'Create & schedule post' }),
  ).toBeDisabled();
  fireEvent.press(
    plan.getByRole('checkbox', {
      name: 'I have the right to use this image, including any person shown *',
    }),
  );
  fireEvent.press(plan.getByRole('button', { name: 'Create & schedule post' }));
  expect(planningApi.createWithPhoto).not.toHaveBeenCalled();
  fireEvent.press(
    within(plan.getByTestId('workspace-alert')).getByRole('button', {
      name: 'Cancel',
    }),
  );
  expect(plan.getByLabelText('Product type *').props.value).toBe(
    'Reviewed kurta',
  );
  fireEvent.press(plan.getByRole('button', { name: 'Create & schedule post' }));
  fireEvent.press(
    within(plan.getByTestId('workspace-alert')).getByRole('button', {
      name: 'Create post',
    }),
  );
  await waitFor(() =>
    expect(planningApi.createWithPhoto).toHaveBeenCalledTimes(1),
  );
  await waitFor(() =>
    expect(plan.getByLabelText('Product type *').props.value).toBe(''),
  );
  expect(planningApi.createWithPhoto).toHaveBeenCalledWith(
    expect.objectContaining({
      uri: 'content://media/external/images/1000000252',
      type: 'image/jpeg',
    }),
    expect.objectContaining({
      product_category: 'clothing',
      product_type: 'Reviewed kurta',
      garment_name: 'Reviewed kurta',
      sku: 'KURTA-104',
      fabric: 'Cotton',
      color: 'Black',
      detail_level: 'fine_detail',
      creative_direction: 'Customer campaign direction',
      preferred_background: 'API sunlit garden',
      post_format: 'reel',
      aspect_ratio: '9:16',
      reel_seconds: 16,
      audio_enabled: true,
      rights_confirmed: true,
      garment_visible: true,
      version: 1,
    }),
    expect.stringMatching(/^calendar-with-photo-/),
  );
  expect(
    Object.keys(planningApi.createWithPhoto.mock.calls[0][1]).filter(field =>
      field.startsWith('model_'),
    ),
  ).toEqual([]);
  plan.unmount();
  planningApi.studioImages.mockImplementation(async params =>
    params.page === 1
      ? {
          items: [
            {
              run_id: 'library-a',
              product_name: 'Content Library kurta',
              thumbnail: '/api/runs/library-a/image.jpg?token=photo%2Fone',
            },
            {
              run_id: 'library-b',
              product_name: 'Content Library shirt',
              thumbnail: { url: '/api/runs/library-b/image.jpg' },
            },
            {
              run_id: 'library-no-thumb',
              product_name: 'Photo without preview',
              thumbnail: null,
            },
            {
              product_name: 'Unavailable source',
              thumbnail: '/api/missing-reference.jpg',
            },
          ],
          page_size: 4,
          has_more: true,
        }
      : {
          items: [
            {
              run_id: 'library-c',
              product_name: 'Content Library dress',
              thumbnail: '/api/runs/library-c/image.jpg',
            },
          ],
          page: 2,
          page_size: 4,
          has_more: false,
        },
  );
  planningApi.previewMonth.mockResolvedValue({
    rows: [{ status: 'ready', scheduled_at: '2026-12-10T19:00:00+05:30' }],
  });
  planningApi.applyMonth.mockResolvedValue({ rows: [{ status: 'scheduled' }] });
  const month = wrap(PlanMonthScreen);
  // Remaining allowance is shown as highlighted counts.
  expect(await month.findByLabelText('Carousel: 3 remaining')).toBeTruthy();
  expect(month.getByLabelText('Reel: 1 remaining')).toBeTruthy();
  expect(
    month.getByRole('button', { name: /^Month: [A-Z][a-z]+ \d{4}$/ }),
  ).toBeTruthy();
  fireEvent.press(month.getByRole('button', { name: 'From Product Studio' }));
  await month.findByRole('checkbox', { name: 'Select Content Library kurta' });
  expect(month.getByLabelText('Content Library kurta').props.source.uri).toBe(
    'https://api.xtensoft.test/api/runs/library-a/image.jpg?token=photo%2Fone',
  );
  expect(
    month.getByRole('checkbox', { name: 'Select Content Library shirt' }),
  ).toBeEnabled();
  expect(
    month.getByRole('checkbox', { name: 'Select Photo without preview' }),
  ).toBeEnabled();
  expect(
    month.getByRole('checkbox', { name: 'Select Unavailable source' }),
  ).toBeDisabled();
  expect(month.getByRole('button', { name: 'Add photos' })).toBeDisabled();
  // Several photos can be ticked; ticking again clears one.
  fireEvent.press(
    month.getByRole('checkbox', { name: 'Select Content Library kurta' }),
  );
  fireEvent.press(
    month.getByRole('checkbox', { name: 'Select Content Library shirt' }),
  );
  expect(
    month.getByRole('checkbox', { name: 'Select Content Library shirt' }),
  ).toBeChecked();
  expect(month.getByText(/^2 selected/)).toBeTruthy();
  fireEvent.press(
    month.getByRole('checkbox', { name: 'Select Content Library shirt' }),
  );
  fireEvent.press(month.getByRole('button', { name: 'Add 1 photo' }));
  expect(month.getByText('1 posts selected')).toBeTruthy();
  expect(month.getByLabelText('Carousel: 1 selected')).toBeTruthy();
  expect(month.queryByText(/Replace conflicting slots/)).toBeNull();
  expect(month.queryByTestId('month-add-photo-options')).toBeNull();
  fireEvent.press(month.getByRole('radio', { name: 'Reel' }));
  expect(month.getByRole('radio', { name: 'Reel' })).toBeChecked();
  fireEvent.press(month.getByRole('radio', { name: 'Both' }));
  expect(month.getByRole('radio', { name: 'Both' })).toBeChecked();
  fireEvent.press(month.getByRole('radio', { name: 'Carousel' }));
  expect(
    month.getByLabelText('Month plan garment photo').props.source.uri,
  ).toBe(
    'https://api.xtensoft.test/api/runs/library-a/image.jpg?token=photo%2Fone',
  );
  fireEvent.press(
    month.getByRole('checkbox', {
      name: 'Every selected image clearly shows the garment *',
    }),
  );
  fireEvent.press(
    month.getByRole('checkbox', {
      name: 'I have the right to use every selected image, including any person shown *',
    }),
  );
  fireEvent.press(month.getByRole('button', { name: 'Add photo' }));
  expect(month.getByTestId('month-add-photo-options')).toBeTruthy();
  fireEvent.press(month.getByRole('button', { name: 'From Product Studio' }));
  await waitFor(() =>
    expect(month.getByRole('button', { name: 'Next' })).toBeEnabled(),
  );
  fireEvent.press(month.getByRole('button', { name: 'Next' }));
  fireEvent.press(
    await month.findByRole('checkbox', {
      name: 'Select Content Library dress',
    }),
  );
  fireEvent.press(month.getByRole('button', { name: 'Add 1 photo' }));
  expect(month.getByText('2 posts selected')).toBeTruthy();
  expect(month.queryByTestId('month-add-photo-options')).toBeNull();
  expect(
    month.getByRole('checkbox', {
      name: 'Every selected image clearly shows the garment *',
    }).props.accessibilityState.checked,
  ).toBe(false);
  expect(planningApi.studioImages).toHaveBeenLastCalledWith(
    { page: 2, page_size: 20 },
    expect.anything(),
  );
  expect(planningApi.studioPhotoForUpload).not.toHaveBeenCalled();
  expect(planningApi.uploadMonthPhoto).not.toHaveBeenCalled();
  fireEvent.press(
    month.getByRole('checkbox', {
      name: 'Every selected image clearly shows the garment *',
    }),
  );
  fireEvent.press(
    month.getByRole('checkbox', {
      name: 'I have the right to use every selected image, including any person shown *',
    }),
  );
  fireEvent.press(month.getByRole('button', { name: 'Next: review schedule' }));
  await waitFor(() =>
    expect(planningApi.previewMonth).toHaveBeenCalledWith(
      expect.objectContaining({
        photos: [
          { source: 'studio', studio_run_id: 'library-a', format: 'carousel' },
          { source: 'studio', studio_run_id: 'library-c', format: 'carousel' },
        ],
      }),
    ),
  );
  expect(planningApi.uploadMonthPhoto).not.toHaveBeenCalled();
  fireEvent.press(
    await month.findByRole('button', { name: 'Confirm & create schedule' }),
  );
  fireEvent.press(
    within(month.getByTestId('workspace-alert')).getByRole('button', {
      name: 'Create schedule',
    }),
  );
  await waitFor(() => expect(month.getByText('0 posts selected')).toBeTruthy());
  expect(planningApi.applyMonth).toHaveBeenCalledWith(
    expect.objectContaining({
      photos: [
        { source: 'studio', studio_run_id: 'library-a', format: 'carousel' },
        { source: 'studio', studio_run_id: 'library-c', format: 'carousel' },
      ],
    }),
    expect.stringMatching(/^smart-plan-/),
  );
  expect(
    month.getByRole('checkbox', {
      name: 'Every selected image clearly shows the garment *',
    }),
  ).not.toBeChecked();
}, 60000);

test('Plan a post starts 72 hours ahead even when opened from today', () => {
  const {
    minimumPostDate,
  } = require('../../src/features/planning/planPostModel');
  const label = date =>
    date.toLocaleDateString('en-GB', { timeZone: 'Asia/Kolkata' });
  const today = new Date().toISOString().slice(0, 10);
  const later = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
  const fromToday = wrap(props => (
    <PlanPostScreen {...props} route={{ params: { date: today } }} />
  ));
  expect(
    fromToday.getByRole('button', { name: label(minimumPostDate()) }),
  ).toBeTruthy();
  expect(fromToday.queryByText(/at least 72 hours/i)).toBeTruthy();
  // Fixed format details: the size is shown as the selected option.
  const spec = within(fromToday.getByTestId('plan-post-format-spec'));
  expect(spec.getByText('Carousel format')).toBeTruthy();
  expect(spec.getByRole('radio', { name: '1:1 Square' })).toBeChecked();
  fireEvent.press(fromToday.getByRole('radio', { name: 'Reel' }));
  expect(spec.getByText('Reel format')).toBeTruthy();
  expect(spec.getByRole('radio', { name: '9:16 Portrait' })).toBeChecked();
  fromToday.unmount();
  // A Calendar day that is already far enough ahead is kept.
  const fromLater = wrap(props => (
    <PlanPostScreen {...props} route={{ params: { date: later } }} />
  ));
  expect(
    fromLater.getByRole('button', {
      name: label(new Date(later + 'T12:00:00+05:30')),
    }),
  ).toBeTruthy();
});

test('Plan this month fills carousels first, then reels, and locks used-up formats', async () => {
  planningApi.quota.mockResolvedValue({ remaining: { carousel: 2, reel: 1 } });
  const photo = index => ({
    uri: `file:///photo-${index}.jpg`,
    fileName: `photo-${index}.jpg`,
    type: 'image/jpeg',
    fileSize: 1000,
  });
  launchImageLibrary.mockResolvedValueOnce({
    assets: [photo(1), photo(2), photo(3), photo(4)],
  });
  const month = wrap(PlanMonthScreen);
  expect(await month.findByLabelText('Carousel: 2 remaining')).toBeTruthy();
  fireEvent.press(month.getByRole('button', { name: 'Upload photos' }));
  await waitFor(() => expect(month.getByText('3 posts selected')).toBeTruthy());
  expect(launchImageLibrary).toHaveBeenLastCalledWith(
    expect.objectContaining({ selectionLimit: 3 }),
  );
  // Photos 1–2 use the carousel allowance, photo 3 moves to reel and photo 4
  // has no allowance left.
  expect(month.getByLabelText('Carousel: 2 selected')).toBeTruthy();
  expect(month.getByLabelText('Reel: 1 selected')).toBeTruthy();
  expect(month.getByText(/photo was not added/)).toBeTruthy();
  expect(month.getByLabelText('Carousel: 0 remaining')).toBeTruthy();
  expect(month.getByLabelText('Reel: 0 remaining')).toBeTruthy();
  const first = within(month.getByTestId(/^month-photo-upload:\d+:0$/));
  expect(first.getByRole('radio', { name: 'Carousel' })).toBeChecked();
  expect(first.getByRole('radio', { name: 'Reel' })).toBeDisabled();
  expect(first.getByRole('radio', { name: 'Both' })).toBeDisabled();
  const third = within(month.getByTestId(/^month-photo-upload:\d+:2$/));
  expect(third.getByRole('radio', { name: 'Reel' })).toBeChecked();
  expect(third.getByRole('radio', { name: 'Carousel' })).toBeDisabled();
  // Removing a carousel photo frees that allowance again.
  fireEvent.press(first.getByRole('button', { name: 'Remove photo' }));
  expect(month.getByLabelText('Carousel: 1 remaining')).toBeTruthy();
  expect(third.getByRole('radio', { name: 'Carousel' })).toBeEnabled();
  fireEvent.press(month.getByRole('button', { name: 'Add photo' }));
  expect(month.getByText(/You can add 1 more photo/)).toBeTruthy();
});

test('Notifications show read and unread items and can be cleared', async () => {
  xtensoftApi.notifications.mockResolvedValue({
    items: [
      {
        id: 'n1',
        title: 'New sign-in detected',
        message: 'Someone just signed in.',
        created_at: '2026-12-04T09:17:13Z',
        is_read: false,
      },
      {
        id: 'n2',
        title: 'Post approved',
        message: 'Your post was approved.',
        created_at: '2026-12-03T09:00:00Z',
        is_read: true,
      },
    ],
  });
  xtensoftApi.markRead.mockResolvedValue({});
  xtensoftApi.readAll.mockResolvedValue({});
  const page = wrap(NotificationScreen);
  expect(
    await page.findByRole('button', {
      name: 'Open unread notification: New sign-in detected',
    }),
  ).toBeTruthy();
  expect(
    page.getByRole('button', { name: 'Open read notification: Post approved' }),
  ).toBeTruthy();
  expect(page.getByText('1 unread · 2 total')).toBeTruthy();
  expect(
    within(page.getByTestId('notification-n1')).getByText('NEW'),
  ).toBeTruthy();
  expect(
    within(page.getByTestId('notification-n2')).queryByText('NEW'),
  ).toBeNull();
  expect(page.getByText(/4 Dec 2026, 2:47 pm/i)).toBeTruthy();
  // Clearing one hides it, marks it read and remembers it on this device.
  fireEvent.press(
    page.getByRole('button', {
      name: 'Clear notification: New sign-in detected',
    }),
  );
  await waitFor(() => expect(page.queryByTestId('notification-n1')).toBeNull());
  expect(xtensoftApi.markRead).toHaveBeenCalledWith('n1');
  expect(preferences.save).toHaveBeenCalledWith(
    expect.stringMatching(/^notifications-cleared:/),
    expect.objectContaining({ ids: ['n1'] }),
  );
  expect(page.getByText('All caught up · 1 total')).toBeTruthy();
  expect(
    page.getByRole('button', { name: 'Mark all notifications read' }),
  ).toBeDisabled();
  // Clear all asks first, then empties the list.
  fireEvent.press(
    page.getByRole('button', { name: 'Clear all notifications' }),
  );
  fireEvent.press(
    within(page.getByTestId('workspace-alert')).getByRole('button', {
      name: 'Clear all',
    }),
  );
  expect(await page.findByText('You’re all caught up')).toBeTruthy();
  expect(xtensoftApi.readAll).not.toHaveBeenCalled();
});
