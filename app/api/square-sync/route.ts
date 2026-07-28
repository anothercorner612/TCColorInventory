import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { fetchAllSquareCustomers, squareCustomerDisplayName } from '@/lib/square';

// Triggered by Vercel Cron (see vercel.json) or manually via:
//   curl -H "Authorization: Bearer $CRON_SECRET" https://<your-app>/api/square-sync
export async function GET(req: NextRequest) {
  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const customers = await fetchAllSquareCustomers();
    let created = 0;
    let updated = 0;

    for (const c of customers) {
      const name = squareCustomerDisplayName(c);
      const existing = await prisma.client.findUnique({ where: { squareCustomerId: c.id } });

      if (existing) {
        await prisma.client.update({
          where: { squareCustomerId: c.id },
          data: { name, phone: c.phone_number, email: c.email_address },
        });
        updated++;
      } else {
        await prisma.client.create({
          data: {
            squareCustomerId: c.id,
            name,
            phone: c.phone_number,
            email: c.email_address,
          },
        });
        created++;
      }
    }

    return NextResponse.json({ ok: true, totalFromSquare: customers.length, created, updated });
  } catch (err: any) {
    console.error('Square sync failed', err);
    return NextResponse.json({ error: err.message || 'Sync failed' }, { status: 500 });
  }
}
