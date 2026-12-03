import { MantineProvider } from '@mantine/core';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { AddItemScreen } from './AddItemScreen';

const { createItem, uploadPhoto, navigate } = vi.hoisted(() => ({
  createItem: vi.fn(),
  uploadPhoto: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('@tanstack/react-router', () => ({ useNavigate: () => navigate }));

vi.mock('../api/queries', () => ({
  useCreateItem: () => ({ mutateAsync: createItem }),
  useUploadPhoto: () => ({ mutateAsync: uploadPhoto }),
  useLocations: () => ({ data: [] }),
  useLabels: () => ({ data: [] }),
  useCreateLocation: () => ({}),
  useCreateLabel: () => ({}),
}));

it('retries only failed photos against the original item', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );
  const needsFontStub = !document.fonts;
  if (needsFontStub) {
    Object.defineProperty(document, 'fonts', { configurable: true, value: new EventTarget() });
  }
  const container = document.body.appendChild(document.createElement('div'));
  const root = createRoot(container);
  createItem.mockResolvedValue({ id: 'item-1' });
  uploadPhoto
    .mockResolvedValueOnce({})
    .mockRejectedValueOnce(new Error('Photo upload unavailable'))
    .mockResolvedValueOnce({});

  function button(label: string) {
    const match = Array.from(container.querySelectorAll('button')).find((element) =>
      element.textContent?.trim().startsWith(label)
    );
    if (!match) throw new Error(`Button not found: ${label}`);
    return match;
  }

  try {
    await act(async () => {
      root.render(
        <MantineProvider env="test">
          <AddItemScreen />
        </MantineProvider>
      );
    });

    const name = container.querySelector<HTMLInputElement>('input[required]')!;
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    const pickerClick = vi.fn();
    input.addEventListener('click', pickerClick);
    button('Add photos').click();
    expect(pickerClick).toHaveBeenCalledOnce();

    const browsed = new File(['image'], 'browsed.png', { type: 'image/png' });
    const dropped = new File(['image'], 'dropped.webp', { type: 'image/webp' });
    await act(async () => {
      const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
      setValue?.call(name, 'Test item');
      name.dispatchEvent(new Event('input', { bubbles: true }));

      Object.defineProperty(input, 'files', { value: [browsed] });
      input.dispatchEvent(new Event('change', { bubbles: true }));

      const drop = new Event('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(drop, 'dataTransfer', { value: { files: [dropped] } });
      button('Add photos').dispatchEvent(drop);
    });

    expect(container.textContent).toContain('browsed.png');
    expect(container.textContent).toContain('dropped.webp');
    expect(uploadPhoto).not.toHaveBeenCalled();
    await act(async () => button('Save item').click());

    expect(createItem).toHaveBeenCalledOnce();
    expect(uploadPhoto.mock.calls).toEqual([
      [{ itemId: 'item-1', file: browsed }],
      [{ itemId: 'item-1', file: dropped }],
    ]);
    expect(container.textContent).toContain('dropped.webp: Photo upload unavailable');
    expect(navigate).not.toHaveBeenCalled();

    await act(async () => button('Retry photo uploads').click());

    expect(createItem).toHaveBeenCalledOnce();
    expect(uploadPhoto).toHaveBeenCalledTimes(3);
    expect(uploadPhoto).toHaveBeenLastCalledWith({ itemId: 'item-1', file: dropped });
    expect(navigate).toHaveBeenCalledWith({ to: '/items/$itemId', params: { itemId: 'item-1' } });
  } finally {
    await act(async () => root.unmount());
    container.remove();
    if (needsFontStub) Reflect.deleteProperty(document, 'fonts');
    vi.unstubAllGlobals();
  }
});
