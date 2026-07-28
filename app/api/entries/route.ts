import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Creates a color-formula entry and atomically deducts the products used from inventory.
export async function POST(req: Request) {
  const body = await req.json();
  const { clientId, stylist, date, notes, products } = body as {
    clientId: string;
    stylist: string;
    date: string;
    notes?: string;
    products: { productId: string; amount: number }[];
  };

  if (!clientId || !stylist || !date || !products?.length) {
    return NextResponse.json({ error: 'clientId, stylist, date, and at least one product are required' }, { status: 400 });
  }

  try {
    const entry = await prisma.$transaction(async (tx) => {
      const created = await tx.colorEntry.create({
        data: { clientId, stylist, date: new Date(date), notes: notes || null },
      });

      for (const p of products) {
        const product = await tx.product.findUnique({ where: { id: p.productId } });
        if (!product) throw new Error(`Product ${p.productId} not found`);

        await tx.colorEntryProduct.create({
          data: {
            colorEntryId: created.id,
            productId: product.id,
            amount: Number(p.amount),
            label: [product.brand, product.line, product.shade].filter(Boolean).join(' '),
            unit: product.unit,
          },
        });

        await tx.product.update({
          where: { id: product.id },
          data: { stock: Math.max(0, product.stock - Number(p.amount)) },
        });
      }

      return created;
    });

    return NextResponse.json(entry, { status: 201 });
  } catch (err: any) {
    console.error('Failed to save entry', err);
    return NextResponse.json({ error: err.message || 'Failed to save entry' }, { status: 500 });
  }
}
