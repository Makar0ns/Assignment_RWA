import { beforeEach, describe, expect, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AddProduct from '@/app/addProduct/page';

const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue({ ok: true, status: 201 } as Response);
  global.fetch = fetchMock;
  // The current page starts controlled inputs as undefined; keep expected React
  // warnings out of test output. Regression cases below document real defects.
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

async function fill(name = 'Laptop', description = 'Portable', price = '899.99') {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/laptop name/i), name);
  await user.type(screen.getByLabelText(/laptop description/i), description);
  await user.type(screen.getByLabelText(/laptop price/i), price);
}

describe('add product page', () => {
  test('exists and exposes three labelled fields and a submit control', () => {
    render(<AddProduct />);
    expect(screen.getByRole('heading', { name: 'Add Product Page' })).toBeVisible();
    expect(screen.getAllByRole('textbox')).toHaveLength(3);
    expect(screen.getByLabelText(/laptop name/i)).toBeVisible();
    expect(screen.getByLabelText(/laptop description/i)).toBeVisible();
    expect(screen.getByLabelText(/laptop price/i)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Submit' })).toBeEnabled();
  });

  test('accepts data into every field', async () => {
    render(<AddProduct />);
    await fill();
    expect(screen.getByLabelText(/laptop name/i)).toHaveValue('Laptop');
    expect(screen.getByLabelText(/laptop description/i)).toHaveValue('Portable');
    expect(screen.getByLabelText(/laptop price/i)).toHaveValue('899.99');
  });

  test('submits the data and clears the fields after the request', async () => {
    const { container } = render(<AddProduct />);
    await fill();
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
      '/api/addProduct?name=Laptop&description=Portable&price=899.99', { method: 'POST' },
    ));
    await waitFor(() => {
      for (const input of screen.getAllByRole('textbox')) expect(input).toHaveValue('');
    });
  });

  test.each(['A', 'x'.repeat(5000), '123456', '*?%_', 'Éire 💻 中文', 'A&B #1 + 50% / ? =', '<script>alert(1)</script>'])
  ('stores text variant %# in the inputs without executing HTML', (value) => {
    const { container } = render(<AddProduct />);
    for (const input of screen.getAllByRole('textbox')) {
      fireEvent.change(input, { target: { value } });
      expect(input).toHaveValue(value);
    }
    expect(container.querySelector('script')).toBeNull();
  });

  test.failing('KNOWN DEFECT: prevents native form navigation', async () => {
    const { container } = render(<AddProduct />);
    await fill();
    const event = new Event('submit', { bubbles: true, cancelable: true });
    fireEvent(container.querySelector('form')!, event);
    expect(event.defaultPrevented).toBe(true);
  });

  test.failing('KNOWN DEFECT: URL-encodes delimiters so text survives submission', async () => {
    const { container } = render(<AddProduct />);
    const name = 'A&B #1 + 50%';
    fireEvent.change(screen.getByLabelText(/laptop name/i), { target: { value: name } });
    fireEvent.change(screen.getByLabelText(/laptop description/i), { target: { value: 'Portable' } });
    fireEvent.change(screen.getByLabelText(/laptop price/i), { target: { value: '99' } });
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const url = new URL(String(fetchMock.mock.calls[0][0]), 'http://localhost');
    expect(url.searchParams.get('name')).toBe(name);
    expect(url.searchParams.get('price')).toBe('99');
  });

  test.failing('KNOWN DEFECT: empty fields prevent submission', () => {
    const { container } = render(<AddProduct />);
    fireEvent.submit(container.querySelector('form')!);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.failing.each(['free', '-10'])('KNOWN DEFECT: invalid price %j prevents submission', async (price) => {
    const { container } = render(<AddProduct />);
    await fill('Laptop', 'Portable', price);
    fireEvent.submit(container.querySelector('form')!);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test.failing('KNOWN DEFECT: an HTTP error keeps entered data and displays an error', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 } as Response);
    const { container } = render(<AddProduct />);
    await fill();
    fireEvent.submit(container.querySelector('form')!);
    await waitFor(() => expect(screen.getByRole('alert')).toBeVisible());
    expect(screen.getByLabelText(/laptop name/i)).toHaveValue('Laptop');
  });
});
