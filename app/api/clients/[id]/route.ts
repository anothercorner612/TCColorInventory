import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const client = await prisma.client.findUnique({ where: { id: params.id } });
  if (!client) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const entries = await prisma.colorEntry.findMany({
    where: { clientId: params.id },
    orderBy: { date: 'desc' },
    include: { products: true },
  });

  return NextResponse.json({ client, entries });
}
