import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

export interface ScrapedTrend {
  tiktokId: string;
  author: string;
  description: string;
  url: string;
  screenshotPath: string; 
  fullPath: string;       
}

export async function scrapeTikTokTrends(hashtag: string = "viral", count: number = 3): Promise<ScrapedTrend[]> {
  const data: ScrapedTrend[] = [];
  const searchUrl = `https://www.tiktok.com/tag/${hashtag}`;

  console.log(`🕵️ [Scraper] Iniciando escaneo de #${hashtag}...`);

  const browser = await chromium.launch({ 
    headless: false, // Se abrirá el navegador para que veas el proceso
    args: [
      '--start-maximized',
      '--disable-blink-features=AutomationControlled', // 🛡️ TRUCO ANTI-BOT
      '--no-sandbox'
    ] 
  });
  
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36" // User agent real de Chrome
  });

  const page = await context.newPage();

  // Exponer propiedades para engañar a detecciones simples
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', {
      get: () => undefined,
    });
  });

  try {
    // 1. Ir al Grid
    console.log("   -> Navegando a TikTok...");
    await page.goto(searchUrl, { timeout: 60000, waitUntil: 'domcontentloaded' });
    
    // Espera un poco para que cargue el contenido dinámico (React hydration)
    await page.waitForTimeout(3000);

    // 2. Intentar encontrar selectores (Grid de hashtag)
    // Probamos varios selectores porque TikTok los cambia
    const possibleSelectors = [
      'div[data-e2e="challenge-item"] a', 
      'div[data-e2e="search_top_item"] a',
      'div[class*="DivItemContainer"] a' // Selector genérico por si cambian el data-e2e
    ];
    
    let videoLinks: string[] = [];
    
    for (const selector of possibleSelectors) {
      if (videoLinks.length > 0) break;
      videoLinks = await page.evaluate((sel) => {
        const els = document.querySelectorAll(sel);
        const found: string[] = [];
        els.forEach((el) => {
          const href = el.getAttribute('href');
          // Filtrar que sea un link de video válido
          if (href && href.includes('/video/') && !found.includes(href)) {
            found.push(href);
          }
        });
        return found;
      }, selector);
    }
    
    // Limitar cantidad
    videoLinks = videoLinks.slice(0, count);
    console.log(`🔗 Links encontrados: ${videoLinks.length}`);

    // Crear carpeta pública
    const publicDir = path.join(process.cwd(), 'public', 'screenshots');
    if (!fs.existsSync(publicDir)) {
      fs.mkdirSync(publicDir, { recursive: true });
    }

    // 3. Entrar a cada video
    for (const url of videoLinks) {
      try {
        console.log(`   -> Procesando video: ${url}`);
        await page.goto(url, { timeout: 45000, waitUntil: 'domcontentloaded' });

        // Esperar panel de descripción (donde están los datos)
        try {
          await page.waitForSelector('div[data-e2e="browse-video-desc"]', { timeout: 8000 });
        } catch {
          console.log("      (Panel de descripción tardó en cargar, continuando...)");
        }

        const videoId = url.split('/').pop()?.split('?')[0] || `vid_${Date.now()}`;
        const fileName = `${videoId}.jpg`;
        const filePath = path.join(publicDir, fileName);

        // Intentar tomar foto solo del panel de datos, sino de toda la pantalla
        const infoPanel = await page.$('div[data-e2e="browse-video-desc"]');
        if (infoPanel) {
          await infoPanel.screenshot({ path: filePath });
        } else {
          await page.screenshot({ path: filePath });
        }

        // Extraer texto básico
        let description = "Pendiente de IA";
        let author = "Desconocido";

        try {
          // Intentar leer descripción del DOM si es posible
          const descEl = await page.$('h1[data-e2e="browse-video-desc"]');
          if (descEl) description = (await descEl.innerText()).substring(0, 100);

          const authorEl = await page.$('span[data-e2e="browse-username"]');
          if (authorEl) author = await authorEl.innerText();
        } catch (e) {}

        data.push({
          tiktokId: videoId,
          author: author,
          description: description,
          url: url,
          screenshotPath: `/screenshots/${fileName}`,
          fullPath: filePath
        });

        // Pausa humana aleatoria
        await page.waitForTimeout(2000 + Math.random() * 2000);

      } catch (e) {
        console.error(`❌ Falló video ${url}`);
      }
    }

  } catch (e) {
    console.error("❌ Error CRÍTICO del scraper:", e);
  } finally {
    await browser.close();
  }

  return data;
}