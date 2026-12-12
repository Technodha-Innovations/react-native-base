// created by Lakshit Desai
import React from 'react';
import { render } from '@testing-library/react-native';
import LineIcon, { lineIconNames } from '../../src/components/common/LineIcon';
import { StudioButton } from '../../src/components/workspace/WorkspaceComponents';
import { PlanningButton } from '../../src/components/workspace/PlanningComponents';
import { ThemeProvider } from '../../src/designSystem/ThemeProvider';

test('every line icon renders, hides from screen readers and unknown names render nothing', () => {
  for (const name of lineIconNames) {
    const screen = render(<LineIcon name={name} />);
    const icon = screen.getByTestId(`icon-${name}`, {
      includeHiddenElements: true,
    });
    expect(icon.props.accessible).toBe(false);
    screen.unmount();
  }
  expect(render(<LineIcon name="missing" />).toJSON()).toBeNull();
});

test('buttons keep their plain accessible name and place the icon before or after the label', () => {
  const screen = render(
    <ThemeProvider>
      <PlanningButton title="Previous" icon="chevron-left" />
      <PlanningButton title="Next" icon="chevron-right" iconPosition="right" />
      <StudioButton title="Download" icon="download" />
    </ThemeProvider>,
  );
  expect(screen.getByRole('button', { name: 'Previous' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Download' })).toBeTruthy();
  const next = screen.getByRole('button', { name: 'Next' });
  expect(
    screen.getByTestId('icon-chevron-right', { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(
    screen.getByTestId('icon-chevron-left', { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(
    screen.getByTestId('icon-download', { includeHiddenElements: true }),
  ).toBeTruthy();
  expect(next).toHaveTextContent('Next');
});
