// created by Lakshit Desai
import { fireEvent } from '@testing-library/react-native';

export function openDropdown(screen, name) {
  const button = screen.getByRole('button', { name });
  let native = button;
  while (native && typeof native.instance?.measureInWindow !== 'function')
    native = native.parent;
  if (!native)
    throw new Error('The dropdown trigger has no measurable native view.');
  native.instance.measureInWindow.mockImplementation(callback =>
    callback(16, 170, 120, 46),
  );
  fireEvent.press(button);
}
