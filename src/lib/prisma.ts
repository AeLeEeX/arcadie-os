import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import Database from 'better-sqlite3';
import path from 'path';

// Evita múltiples instancias en desarrollo
const globalForPrisma = global as unknown as { prisma: PrismaClient };

// Definimos la función que crea la conexión
const createPrismaClient = () => {
  // En Prisma 7, para SQLite, necesitamos apuntar explícitamente al archivo
  const dbPath = path.join(process.cwd(), 'dev.db');
  
  // 1. Iniciamos el driver de SQLite
  const sqlite = new Database(dbPath);
  
  // 2. Creamos el adaptador de Prisma
  const adapter = new PrismaBetterSqlite3({ 
    fs: sqlite,
    // Opcional: si quisieras usar la URL del .env sería:
    // url: process.env.DATABASE_URL 
  });

  // 3. Pasamos el adaptador al cliente (¡Esto es lo que exige Prisma 7!)
  return new PrismaClient({ adapter });
};

// Singleton para Next.js
export const prisma = globalForPrisma.prisma || createPrismaClient();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;