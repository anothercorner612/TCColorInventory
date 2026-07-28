// Minimal Square Customers API client — no SDK dependency, just fetch.
// Docs: https://developer.squareup.com/reference/square/customers-api/list-customers

const SQUARE_BASE = 'https://connect.squareup.com';

export type SquareCustomer = {
  id: string;
  given_name?: string;
  family_name?: string;
  company_name?: string;
  email_address?: string;
  phone_number?: string;
};

export async function fetchAllSquareCustomers(): Promise<SquareCustomer[]> {
  const token = process.env.SQUARE_ACCESS_TOKEN;
  if (!token) throw new Error('SQUARE_ACCESS_TOKEN is not set');

  const customers: SquareCustomer[] = [];
  let cursor: string | undefined = undefined;

  do {
    const url = new URL(`${SQUARE_BASE}/v2/customers`);
    url.searchParams.set('limit', '100');
    if (cursor) url.searchParams.set('cursor', cursor);

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${token}`,
        'Square-Version': '2025-01-23',
        'Content-Type': 'application/json',
      },
      cache: 'no-store',
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Square API error ${res.status}: ${body}`);
    }

    const data = await res.json();
    customers.push(...(data.customers || []));
    cursor = data.cursor;
  } while (cursor);

  return customers;
}

export function squareCustomerDisplayName(c: SquareCustomer): string {
  const name = [c.given_name, c.family_name].filter(Boolean).join(' ').trim();
  return name || c.company_name || c.email_address || c.phone_number || 'Unnamed customer';
}
