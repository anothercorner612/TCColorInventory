import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const { amount } = await req.json();
  if (!amount || Number(amount) <= 0) {
    return NextResponse.json({ error: 'amount must be a positive number' }, { status: 400 });
  }

  const product = await prisma.product.findUnique({ where: { id: params.id } });
  if (!product) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const newStock = product.stock + Number(amount);
  const updated = await prisma.product.update({
    where: { id: params.id },
    data: {
      stock: newStock,
      fullStock: newStock > product.fullStock ? newStock : product.fullStock,
    },
  });

  return NextResponse.json(updated);
}
