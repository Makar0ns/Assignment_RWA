import { beforeEach, expect, test } from '@jest/globals';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import UpdateProduct from '@/app/updateProduct/page';

const products = [
  { id: 'one', name: 'Laptop A', description: 'First', price: '100' },
  { id: 'two', name: 'Laptop B', description: 'Second', price: '200' },
];
const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
beforeEach(() => {
  fetchMock.mockReset().mockImplementation(async () => ({ json: async () => products }) as Response);
  global.fetch = fetchMock;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

async function row(index = 1) {
  await screen.findByDisplayValue('Laptop A');
  return within(screen.getAllByRole('row')[index]);
}

test('loads products into editable rows', async () => {
  render(<UpdateProduct />);
  expect(screen.getByRole('heading', { name: 'Update Products Page' })).toBeVisible();
  await screen.findByDisplayValue('Laptop A');
  expect(screen.getAllByRole('row')).toHaveLength(3);
  expect(screen.getByDisplayValue('Second')).toBeVisible();
  expect(fetchMock).toHaveBeenCalledWith('/api/getAllProducts');
});

test('renders an empty table when there are no products', async () => {
  fetchMock.mockResolvedValueOnce({ json: async () => [] } as unknown as Response);
  render(<UpdateProduct />);
  await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
  expect(screen.getAllByRole('row')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Update' })).not.toBeInTheDocument();
});

test('submits changes to all fields and refreshes the product list', async () => {
  render(<UpdateProduct />);
  const first = await row();
  const inputs = first.getAllByRole('textbox');
  ['Changed', 'New description', '123.45'].forEach((value, index) => {
    fireEvent.change(inputs[index], { target: { value } });
  });
  fireEvent.click(first.getByRole('button', { name: 'Update' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/updateProduct?id=one&name=Changed&description=New description&price=123.45', { method: 'PUT' },
  ));
  await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => url === '/api/getAllProducts')).toHaveLength(2));
});

test('uses original values when no field has been edited', async () => {
  render(<UpdateProduct />);
  const first = await row();
  fireEvent.click(first.getByRole('button', { name: 'Update' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/updateProduct?id=one&name=Laptop A&description=First&price=100', { method: 'PUT' },
  ));
});

test('characterises the existing fallback when fields are cleared', async () => {
  render(<UpdateProduct />);
  const first = await row();
  for (const input of first.getAllByRole('textbox')) fireEvent.change(input, { target: { value: '' } });
  fireEvent.click(first.getByRole('button', { name: 'Update' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith(
    '/api/updateProduct?id=one&name=Laptop A&description=First&price=100', { method: 'PUT' },
  ));
});

test('deletes only the chosen product and reloads the table', async () => {
  render(<UpdateProduct />);
  const second = await row(2);
  fireEvent.click(second.getByRole('button', { name: 'Delete' }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/deleteProduct?id=two', { method: 'DELETE' }));
  await waitFor(() => expect(fetchMock.mock.calls.filter(([url]) => url === '/api/getAllProducts')).toHaveLength(2));
});

test.failing('KNOWN DEFECT: editing one row must not change another row submission', async () => {
  render(<UpdateProduct />);
  const first = await row();
  fireEvent.change(first.getAllByRole('textbox')[0], { target: { value: 'Edited A' } });
  const second = await row(2);
  fireEvent.click(second.getByRole('button', { name: 'Update' }));
  const call = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT');
  expect(new URL(String(call?.[0]), 'http://localhost').searchParams.get('name')).toBe('Laptop B');
});

test.failing('KNOWN DEFECT: special characters survive an update request', async () => {
  render(<UpdateProduct />);
  const first = await row();
  fireEvent.change(first.getAllByRole('textbox')[1], { target: { value: 'A&B #1' } });
  fireEvent.click(first.getByRole('button', { name: 'Update' }));
  const call = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT');
  expect(new URL(String(call?.[0]), 'http://localhost').searchParams.get('description')).toBe('A&B #1');
});
