import { PrismaClient } from '@prisma/client';

let prismaInstance = null;

/**
 * Return the shared PrismaClient singleton for the server process.
 */
export function getPrismaClient() {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient();
  }
  return prismaInstance;
}
