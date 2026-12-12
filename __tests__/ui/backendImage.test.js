// created by Lakshit Desai
import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import BackendImage from '../../src/components/workspace/BackendImage';
import config from '../../src/config/runtimeConfig';
import { session } from '../../src/services/runtime';

test('remote image errors offer retry and a reused cell resets loading for its new image', async () => {
  const original = config.network.apiBaseUrl;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  try {
    const screen = render(
      <BackendImage
        source="/api/runs/1/artifacts/photo.jpg"
        label="Product photo"
        style={{ width: 200, height: 150 }}
      />,
    );
    expect(screen.getByLabelText('Product photo').props.source.uri).toBe(
      'https://api.xtensoft.test/api/runs/1/artifacts/photo.jpg',
    );
    fireEvent(screen.getByLabelText('Product photo'), 'error', {
      nativeEvent: { error: '404' },
    });
    expect(screen.getByText('Image could not load')).toBeTruthy();
    await act(async () =>
      fireEvent.press(
        screen.getByRole('button', { name: 'Retry Product photo' }),
        { stopPropagation: jest.fn() },
      ),
    );
    fireEvent(screen.getByLabelText('Product photo'), 'load');
    expect(screen.queryByLabelText('Loading Product photo')).toBeNull();
    screen.rerender(
      <BackendImage
        source="/api/runs/2/artifacts/photo.jpg"
        label="Product photo"
      />,
    );
    expect(screen.getByLabelText('Loading Product photo')).toBeTruthy();
    expect(screen.getByLabelText('Product photo').props.source.uri).toContain(
      '/runs/2/',
    );
    screen.rerender(<BackendImage source={null} />);
    expect(screen.getByText('Preview not available')).toBeTruthy();
  } finally {
    config.network.apiBaseUrl = original;
  }
});

test('protected image retries use the renewed bearer without sending it to external image hosts', async () => {
  const original = config.network.apiBaseUrl;
  config.network.apiBaseUrl = 'https://api.xtensoft.test/api';
  const peek = jest.spyOn(session, 'peekToken').mockReturnValue('old-access');
  const refresh = jest
    .spyOn(session, 'getToken')
    .mockImplementation(async () => {
      peek.mockReturnValue('renewed-access');
      return 'renewed-access';
    });
  try {
    const screen = render(
      <BackendImage source="/api/settings/brand-kit/logo" label="Logo" />,
    );
    expect(
      screen.getByLabelText('Logo').props.source.headers.Authorization,
    ).toBe('Bearer old-access');
    fireEvent(screen.getByLabelText('Logo'), 'error', {});
    await act(async () =>
      fireEvent.press(screen.getByRole('button', { name: 'Retry Logo' }), {
        stopPropagation: jest.fn(),
      }),
    );
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(
      screen.getByLabelText('Logo').props.source.headers.Authorization,
    ).toBe('Bearer renewed-access');
    screen.rerender(
      <BackendImage
        source="https://cdn.example.test/photo.jpg?token=signed-image"
        label="External photo"
      />,
    );
    expect(screen.getByLabelText('External photo').props.source).toEqual({
      uri: 'https://cdn.example.test/photo.jpg?token=signed-image',
    });
  } finally {
    peek.mockRestore();
    refresh.mockRestore();
    config.network.apiBaseUrl = original;
  }
});
