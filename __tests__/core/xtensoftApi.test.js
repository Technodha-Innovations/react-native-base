// created by Lakshit Desai
import { createXtensoftApi, mediaSource } from '../../src/services/xtensoftApi';
import {
  createXtensoftAuth,
  normalizeXtensoftSession,
} from '../../src/services/xtensoftAuth';
import { studioRequest } from '../../src/services/xtensoftModels';
import { createSession } from '../../src/core/auth/createSession';
import { studioDefaults } from '../../src/features/productStudio/studioModel';
import { xtensoftEndpoints } from '../../src/services/xtensoftEndpoints';
import { libraryItem } from '../../src/services/xtensoftModels';
import {
  studioSelection,
  studioSources,
} from '../../src/features/planning/studioSources';
import {
  directionSuggestions,
  modelAgeGroup,
  planPostAnalysis,
  planPostDefaults,
  planPostErrors,
  planPostPayload,
} from '../../src/features/planning/planPostModel';
import {
  walletCount,
  walletPage,
  walletUsageMetrics,
} from '../../src/features/wallet/walletModel';
import {
  approvedVideoPlan,
  videoPlanDraft,
} from '../../src/features/productStudio/videoPlan';

jest.mock('../../src/services/runtime', () => ({
  api: {},
  session: { peekToken: () => 'test-access' },
}));

const client = () =>
  Object.fromEntries(
    ['get', 'post', 'put', 'patch', 'delete'].map(method => [
      method,
      jest.fn(),
    ]),
  );

test('review mutations encode run IDs and never automatically retry credit-consuming requests', async () => {
  const transport = client();
  const api = createXtensoftApi(transport);
  const body = { changes: 'Change pose', slide_numbers: [2] };
  await api.regenerate('run/id', body);
  expect(transport.post).toHaveBeenLastCalledWith(
    '/runs/run%2Fid/approval',
    body,
    { retries: 0, timeout: 120000 },
  );
  await api.upscale('run/id', 'large');
  expect(transport.post).toHaveBeenLastCalledWith(
    '/studio/runs/run%2Fid/upscale',
    { tier: 'large', force: false },
    { retries: 0, timeout: 120000 },
  );
  await api.upscale('video', '4k_60fps', true);
  expect(transport.post).toHaveBeenLastCalledWith(
    '/studio/runs/video/upscale-video',
    { tier: '4k_60fps', force: false },
    { retries: 0, timeout: 120000 },
  );
});
test('snake-case token responses support the server refresh cookie without a fake refresh token', async () => {
  const response = {
    access_token: 'access',
    expires_in: 3600,
    user: { id: 'user', role: 'member' },
  };
  const normalized = normalizeXtensoftSession(response, 1000);
  expect(normalized).toMatchObject({
    accessToken: 'access',
    refreshToken: null,
    refreshMode: 'cookie',
    expiresAt: 3601000,
    roles: ['member'],
  });
  const storage = { save: jest.fn(), clear: jest.fn(), read: jest.fn() };
  const session = createSession({
    storage,
    refresh: jest.fn(async () => ({ ...normalized, accessToken: 'next' })),
  });
  await session.login(normalized);
  await session.refresh();
  expect(session.peekToken()).toBe('next');
  const transport = client();
  transport.post.mockResolvedValue(response);
  await createXtensoftAuth(transport).refresh(null);
  expect(transport.post).toHaveBeenCalledWith(
    '/auth/refresh',
    undefined,
    expect.objectContaining({
      withCredentials: true,
      public: true,
      retries: 0,
    }),
  );
  expect(() => normalizeXtensoftSession({ access_token: 'broken' })).toThrow(
    /expiry/,
  );
});

test('video planning and generation use the deployed contract and exclude hidden image settings', async () => {
  const form = {
    ...studioDefaults,
    postType: 'video',
    gender: 'women',
    category: 'saree',
    models: '2',
    relation: 'friends',
    theme: 'wedding',
    videoAudio: false,
    quality: 'Premium',
    watermark: true,
    secondary: true,
  };
  const images = [
    { type: 'image/jpeg', base64: 'encoded-reference', fileName: 'saree.jpg' },
  ];
  const payload = studioRequest(form, images, undefined, { knownTheme: true });
  expect(payload).not.toHaveProperty('idempotency_key');
  expect(payload.photoshoot).toEqual({
    post_type: 'video',
    segment: 'women',
    quality_tier: 'basic',
    garment: {},
    model: { total_models: 1 },
    video: { duration_seconds: 15, generate_audio: false },
    logo: { enabled: false },
    theme_custom: 'wedding',
  });
  const transport = client();
  await createXtensoftApi(transport).planVideo({
    ...payload,
    regenerate_count: 0,
  });
  expect(transport.post).toHaveBeenCalledWith(
    '/studio/plan-video',
    { ...payload, regenerate_count: 0 },
    { retries: 0, timeout: 120000 },
  );
  const approvedPlan = approvedVideoPlan(
    videoPlanDraft({
      prompt_mode: 'multi',
      image_prompt: 'Model wearing the reference garment',
      shot_prompts: ['Front view', 'Walking', 'Detail'],
    }),
  );
  expect(
    studioRequest(form, images, 'mobile-video-test', {
      knownTheme: true,
      approvedPlan,
    }),
  ).toMatchObject({
    idempotency_key: 'mobile-video-test',
    approved_video_plan: {
      prompt_mode: 'multi',
      shot_prompts: ['Front view', 'Walking', 'Detail'],
    },
  });
  expect(
    studioRequest(
      { ...form, theme: 'My custom scene', models: '1' },
      images,
      'mobile-custom-test',
    ).photoshoot,
  ).toMatchObject({
    theme_custom: 'My custom scene',
    model: { total_models: 1 },
  });
  // Without a Model step a video sends no segment; the image decides.
  const noModel = studioRequest(
    { ...form, gender: '', models: '1' },
    images,
  ).photoshoot;
  expect(noModel).not.toHaveProperty('segment');
  expect(noModel.model).toEqual({ total_models: 1 });
});

test('video review supports edited continuous prompts and rejects incomplete scenarios', () => {
  const draft = videoPlanDraft({
    prompt_mode: 'single',
    video_prompt: 'Original complete video prompt',
    scenario_prompts: ['opening', 'middle', 'ending'],
  });
  expect(
    approvedVideoPlan({ ...draft, video_prompt: 'Edited camera and movement' }),
  ).toMatchObject({
    prompt_mode: 'single',
    video_prompt: 'Edited camera and movement',
  });
  expect(() =>
    videoPlanDraft({
      status: 'needs_input',
      clarifying_questions: ['Describe the theme.'],
    }),
  ).toThrow('Describe the theme.');
  expect(() =>
    videoPlanDraft({
      prompt_mode: 'multi',
      shot_prompts: ['Only a shot, missing image prompt'],
    }),
  ).toThrow(/scenario is incomplete/);
  expect(() => approvedVideoPlan({ ...draft, video_prompt: ' ' })).toThrow(
    /video prompt/,
  );
});

test('image paths resolve before the native URL constructor and never duplicate the API prefix', () => {
  const NativeURL = global.URL;
  const construct = jest
    .spyOn(global, 'URL')
    .mockImplementation(function (value, base) {
      // RN concatenates a relative path to the base, unlike Node/browser URL.
      return new NativeURL(
        base ? `${base.replace(/\/$/, '')}/${value.replace(/^\//, '')}` : value,
      );
    });
  try {
    const expected =
      'http://200.141.8.36:8001/api/runs/run-1/artifacts/photo.jpg';
    for (const path of [
      '/api/runs/run-1/artifacts/photo.jpg',
      'api/runs/run-1/artifacts/photo.jpg',
      'runs/run-1/artifacts/photo.jpg',
    ])
      expect(mediaSource(path)).toEqual({
        uri: expected,
        headers: { Authorization: 'Bearer test-access' },
      });
    expect(
      mediaSource({ url: '/api/runs/run-1/artifacts/photo.jpg' }).uri,
    ).toBe(expected);
    expect(mediaSource('//cdn.example.test/photo.jpg')).not.toHaveProperty(
      'headers',
    );
    expect(mediaSource('https://untrusted.test/photo.jpg')).not.toHaveProperty(
      'headers',
    );
    expect(
      mediaSource('https://user:pass@untrusted.test/photo.jpg'),
    ).toBeNull();
    expect(mediaSource('data:image/png;base64,aW1hZ2U=')).toEqual({
      uri: 'data:image/png;base64,aW1hZ2U=',
    });
    expect(mediaSource('javascript:alert(1)')).toBeNull();
    expect(mediaSource(null)).toBeNull();
    const item = libraryItem({
      run_id: 'run-1',
      product_name: 'Shirt',
      post_type: 'image',
      approval_status: 'pending',
      images: ['/api/runs/run-1/artifacts/photo.jpg'],
    });
    expect(item).toMatchObject({
      id: 'run-1',
      title: 'Shirt',
      status: 'Completed',
    });
    expect(mediaSource(item.preview).uri).toBe(expected);
  } finally {
    construct.mockRestore();
  }
});
test('a missing single-call options endpoint falls back to taxonomy but auth errors stay visible', async () => {
  const transport = client();
  transport.get.mockImplementation(async path => {
    if (path === '/studio/options')
      throw Object.assign(new Error('missing'), { status: 404 });
    return ['server value'];
  });
  const api = createXtensoftApi(transport);
  expect((await api.studioOptions('women')).ethnicity).toEqual([
    'server value',
  ]);
  await api.studioOptions('men');
  expect(
    transport.get.mock.calls.filter(([path]) => path === '/studio/options'),
  ).toHaveLength(1);
  const unauthorized = client();
  unauthorized.get.mockRejectedValue(
    Object.assign(new Error('sign in'), { status: 401 }),
  );
  await expect(
    createXtensoftApi(unauthorized).studioOptions('women'),
  ).rejects.toThrow('sign in');
  expect(unauthorized.get).toHaveBeenCalledTimes(1);
});
test('generation sends the strict deployed photoshoot contract with an idempotency key', () => {
  const payload = studioRequest(
    {
      ...studioDefaults,
      gender: 'women',
      garmentType: 'Upper wear',
      category: 'Tops',
      subtype: 'T-shirt',
      age: '28',
      models: '2',
      requirements: 'Keep the print',
      logo: true,
    },
    [{ type: 'image/jpeg', base64: 'encoded-image', fileName: 'garment.jpg' }],
    'mobile-test-job',
  );
  expect(payload).toMatchObject({
    idempotency_key: 'mobile-test-job',
    images: [
      {
        filename: 'garment.jpg',
        data_url: 'data:image/jpeg;base64,encoded-image',
      },
    ],
    photoshoot: {
      post_type: 'image',
      segment: 'women',
      quality_tier: 'basic',
      garment: {
        primary: 'upper',
        garment_type: 'Tops',
        garment_box_details: 'Keep the print',
      },
      model: { total_models: 2, age: 28 },
      logo: { enabled: true },
    },
  });
  expect(payload).not.toHaveProperty('owner_user_id');
  expect(payload.photoshoot).not.toHaveProperty('slide_count');
  const now = Date.parse('2026-11-28T08:00:00Z');
  const schedule = new Date(now + 4 * 86400000);
  const form = {
    ...planPostDefaults,
    ...planPostAnalysis({
      facts: {
        product_category: 'kidswear',
        product_type: 'Cotton kurta',
        fabric: 'Cotton',
        color: 'Blue',
        recommended_model_age_group: 'child',
      },
    }),
  };
  expect(form).toMatchObject({
    product_category: 'kidswear',
    product_type: 'Cotton kurta',
    model_age_detail: 'Child 6-9',
  });
  expect(
    planPostPayload(
      form,
      schedule,
      'carousel',
      true,
      { rights: true, visible: true },
      now,
    ),
  ).toMatchObject({
    scheduled_at: '2026-12-02T13:30:00+05:30',
    product_category: 'kidswear',
    product_type: 'Cotton kurta',
    model_age_group: 'child',
    model_scene: 'studio',
    model_scene_detail: 'Clean studio',
    post_format: 'carousel',
    aspect_ratio: '1:1',
    carousel_slide_count: 3,
    audio_enabled: false,
    price_currency: 'INR',
    rate_slabs: [],
    show_rate_in_caption: false,
  });
  expect(modelAgeGroup('Teen 13-17')).toBe('child');
  const noModel = {
    ...form,
    model_gender: '',
    model_framing: '',
    model_scene_detail: '',
    model_age_detail: '',
  };
  expect(planPostErrors(noModel, schedule, now)).toHaveProperty('model_gender');
  expect(planPostErrors(noModel, schedule, now, 'reel')).toEqual({});
  const reel = planPostPayload(
    noModel,
    schedule,
    'reel',
    true,
    { rights: true, visible: true },
    now,
  );
  expect(reel).toMatchObject({
    post_format: 'reel',
    aspect_ratio: '9:16',
    audio_enabled: true,
  });
  expect(Object.keys(reel).filter(field => field.startsWith('model_'))).toEqual(
    [],
  );
  expect(modelAgeGroup('Adult 18-24')).toBe('adult');
  expect(
    planPostErrors(form, new Date(now + 71 * 3600000), now),
  ).toHaveProperty('schedule');
  expect(
    planPostErrors({ ...form, product_type: '' }, schedule, now),
  ).toHaveProperty('product_type');
  expect(
    directionSuggestions(
      [{ key: 'opaque-id', label: 'Server look' }],
      [],
      true,
    ),
  ).toContainEqual({ value: 'Server look', label: 'Server look' });
  expect(() =>
    studioRequest(
      { ...studioDefaults, gender: 'women' },
      [{ uri: 'file://missing-base64' }],
      'retry-key',
    ),
  ).toThrow(/Re-select/);
});
test('collection requests encode identifiers and keep credentials out of the endpoint catalog', async () => {
  const transport = client();
  const api = createXtensoftApi(transport);
  const controller = new AbortController();
  await api.subscription(controller.signal);
  expect(transport.get).toHaveBeenCalledWith('/billing/subscription', {
    params: undefined,
    signal: controller.signal,
  });
  await api.transactions(
    { page: 2, page_size: 25, transaction_type: 'grant' },
    controller.signal,
  );
  expect(transport.get).toHaveBeenLastCalledWith(
    '/billing/wallet/transactions',
    {
      params: { page: 2, page_size: 25, transaction_type: 'grant' },
      signal: controller.signal,
    },
  );
  await api.notifyWalletOwner();
  expect(transport.post).toHaveBeenLastCalledWith(
    '/billing/notify-owner',
    {},
    { retries: 0 },
  );
  expect(
    walletPage(
      {
        transactions: [{ id: 'row' }],
        pagination: { page: 2, page_size: 25, total_items: 28 },
      },
      2,
      25,
    ),
  ).toMatchObject({ page: 2, pageSize: 25, total: 28 });
  const metrics = walletUsageMetrics({
    posts: { used: 0, limit: 0 },
    seats: { used: 3, limit: null },
  });
  expect(metrics[0]).toMatchObject({
    used: 0,
    limit: 0,
    guidance: 'Limit reached',
  });
  expect(metrics[1]).toMatchObject({
    used: 3,
    limit: null,
    guidance: 'No monthly limit',
  });
  expect(walletUsageMetrics()[0]).toMatchObject({
    used: null,
    limit: null,
    guidance: 'No usage data',
  });
  expect(walletCount(null)).toBe('—');
  expect(walletCount(0)).toBe('0');
  api.request('01_authentication.revoke_session', {
    path: { session_id: 'id/with space' },
  });
  expect(transport.delete).toHaveBeenCalledWith(
    '/auth/sessions/id%2Fwith%20space',
    expect.any(Object),
  );
  expect(() => api.request('01_authentication.revoke_session')).toThrow(
    /Missing/,
  );
  expect(() => api.request('unknown')).toThrow(/Unknown/);
  expect(Object.keys(xtensoftEndpoints)).toHaveLength(223);
  expect(JSON.stringify(xtensoftEndpoints)).not.toMatch(
    /Admin@|gmail\.com|Bearer /,
  );
  const external = mediaSource('https://example.com/image.jpg');
  const sources = studioSources(
    {
      items: [
        {
          run_id: 'studio-a',
          product_name: 'Library photo',
          thumbnail: { url: '/api/photo.jpg?token=a%2Fb' },
        },
        { run_id: 'studio-b', product_name: 'No preview' },
        { product_name: 'Missing reference' },
      ],
      has_more: false,
    },
    1,
    20,
  );
  expect(sources).toMatchObject({ total: 3, hasMore: false });
  expect(sources.items[0]).toMatchObject({
    runId: 'studio-a',
    uri: '/api/photo.jpg?token=a%2Fb',
  });
  expect(studioSelection(sources.items[0], 'selected')).toMatchObject({
    uri: '/api/photo.jpg?token=a%2Fb',
    selection: { source: 'studio', studio_run_id: 'studio-a' },
    format: 'carousel',
  });
  expect(
    studioSelection(sources.items[1], 'no-preview').selection.studio_run_id,
  ).toBe('studio-b');
  expect(() => studioSelection(sources.items[2], 'missing')).toThrow(
    /Studio reference/,
  );
  expect(studioSources({ items: [], has_more: true }, 1, 20)).toMatchObject({
    hasMore: true,
    total: null,
  });
  expect(external).not.toHaveProperty('headers');
  expect(mediaSource('/api/settings/brand-kit/logo')).toHaveProperty(
    'headers.Authorization',
    'Bearer test-access',
  );
});

test('a secondary garment sends its subtype, length and fitting', () => {
  const payload = studioRequest(
    {
      ...studioDefaults,
      garmentType: 'Upper wear',
      category: 'kurta',
      gender: 'women',
      secondary: true,
      secondaryType: 'Bottom wear',
      secondaryCategory: 'palazzo',
      secondarySubtype: 'Casual',
      secondaryFitting: 'Relaxed fit',
      secondaryLength: 'Ankle length',
    },
    [{ type: 'image/jpeg', base64: 'encoded', fileName: 'kurta.jpg' }],
  );
  expect(payload.photoshoot.secondary_garment).toEqual({
    enabled: true,
    primary: 'bottom',
    garment_type: 'palazzo',
    subtype: 'Casual',
    length: 'Ankle length',
    fitting: 'Relaxed fit',
  });
});
