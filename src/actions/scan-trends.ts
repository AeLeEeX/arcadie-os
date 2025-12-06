'use server'; // Esto marca que esta función corre SOLO en el servidor

import { scrapeTikTokTrends } from '@/lib/scraper/tiktok';
import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

export async function scanAndSaveTrends(formData: FormData) {
  // 1. Extraer datos del formulario
  const niche = formData.get('niche') as string || 'viral';
  const count = parseInt(formData.get('count') as string || '3');

  console.log(`🚀 [Action] Iniciando escaneo para: ${niche}`);

  try {
    // 2. Ejecutar el Scraper (Llama a tu función de Playwright)
    const videos = await scrapeTikTokTrends(niche, count);

    if (videos.length === 0) {
      return { success: false, message: "No se encontraron videos." };
    }

    // 3. Guardar en Base de Datos (Prisma)
    let savedCount = 0;
    
    for (const video of videos) {
      // Usamos upsert: Si existe actualiza, si no crea.
      await prisma.trend.upsert({
        where: { tiktokId: video.tiktokId },
        update: {
          // Si ya existe, actualizamos datos por si cambiaron
          playCount: 0, // Por ahora 0 hasta que la IA lo lea
          description: video.description,
        },
        create: {
          tiktokId: video.tiktokId,
          author: video.author,
          description: video.description || "Pendiente",
          url: video.url,
          screenshotPath: video.screenshotPath,
          playCount: 0
        }
      });
      savedCount++;
    }

    // 4. Revalidar la caché (Para que la tabla en pantalla se actualice sola)
    revalidatePath('/scanner');

    return { 
      success: true, 
      message: `✅ Éxito: ${savedCount} tendencias procesadas.` 
    };

  } catch (error) {
    console.error("❌ Error en Server Action:", error);
    return { success: false, message: "Hubo un error interno en el servidor." };
  }
}