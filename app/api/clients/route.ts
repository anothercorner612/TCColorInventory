import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const clients = await prisma.client.findMany({
    orderBy: { name: 'asc' },
    include: {
      entries: {
        orderBy: { date: 'desc' },
        take: 1,
        select: { date: true },
      },
    },
  });

  const shaped = clients.map((c) => ({
    id: c.id,
    name: c.name,
    lastColorDate: c.entries[0]?.date ?? null,
  }));

  return NextResponse.json(shaped);
}
