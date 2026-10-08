import { Prisma } from '@prisma/client';

export function toDecimal(value: number | string): Prisma.Decimal {
  return new Prisma.Decimal(value);
}

export function toNumber(decimal: Prisma.Decimal | null | undefined): number {
  if (!decimal) return 0;
  return decimal.toNumber();
}
