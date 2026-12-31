import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SortableHeader } from './components';

describe('SortableHeader', () => {
  it('does not advertise or dispatch sorting for unsupported columns', () => {
    const onSort = vi.fn();
    render(
      <table>
        <thead>
          <tr>
            <SortableHeader
              col="order_type"
              activeCol="occurred_at"
              dir="desc"
              onSort={onSort}
              supportedCols={['occurred_at', 'symbol']}
            >
              Type
            </SortableHeader>
          </tr>
        </thead>
      </table>,
    );

    const header = screen.getByTestId('sort-header-order_type');
    fireEvent.click(header);
    expect(onSort).not.toHaveBeenCalled();
    expect(header).not.toHaveAttribute('aria-sort');
    expect(header.querySelector('svg')).toBeNull();
  });
});
