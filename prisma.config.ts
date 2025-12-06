import { defineConfig } from '@prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    // Solo definimos la URL aquí. El provider ("sqlite") se queda en schema.prisma
    url: 'file:./dev.db', 
  },
});