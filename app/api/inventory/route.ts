import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const products = await prisma.product.findMany({ orderBy: [{ brand: 'asc' }, { shade: 'asc' }] });
  return NextResponse.json(products);
}

export async function POST(req: Request) {
  const body = await req.json();
  const { brand, line, shade, unit, color, stock, threshold } = body;

  if (!brand || !shade || !unit) {
    return NextResponse.json({ error: 'brand, shade, and unit are required' }, { status: 400 });
  }

  const product = await prisma.product.create({
    data: {
      brand,
      line: line || null,
      shade,
      unit,
      color: color || '#B5613F',
      stock: Number(stock) || 0,
      fullStock: Number(stock) || 0,
      threshold: Number(threshold) || 0,
    },
  });

  return NextResponse.json(product, { status: 201 });
}
