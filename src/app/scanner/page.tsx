import { prisma } from '@/lib/prisma';
import { scanAndSaveTrends } from '@/actions/scan-trends';

export default async function ScannerPage() {
  // Obtenemos los datos directo de la DB (Server Component)
  const trends = await prisma.trend.findMany({
    orderBy: { scrapedAt: 'desc' }
  });

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">📡 Trend Scanner</h1>
          <p className="text-slate-500">Ingesta de datos virales desde TikTok</p>
        </div>
      </div>

      {/* Formulario de Control */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <form action={scanAndSaveTrends} className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-sm font-medium text-slate-700 mb-1">Nicho / Hashtag</label>
            <input 
              name="niche"
              type="text" 
              placeholder="Ej: marketing, excel, gatos..." 
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <div className="w-32">
            <label className="block text-sm font-medium text-slate-700 mb-1">Cantidad</label>
            <input 
              name="count"
              type="number" 
              defaultValue="3"
              min="1"
              max="10"
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
          <button 
            type="submit"
            className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition-colors"
          >
            🚀 Escanear
          </button>
        </form>
      </div>

      {/* Grid de Resultados */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {trends.map((trend) => (
          <div key={trend.id} className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
            {/* Imagen del Screenshot */}
            <div className="relative aspect-[9/16] bg-slate-100">
              {trend.screenshotPath ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img 
                  src={trend.screenshotPath} 
                  alt={trend.description}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="flex items-center justify-center h-full text-slate-400">Sin imagen</div>
              )}
            </div>
            
            {/* Info */}
            <div className="p-4">
              <div className="flex justify-between items-start mb-2">
                <span className="font-bold text-slate-800">@{trend.author}</span>
                <span className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-600">
                  {new Date(trend.scrapedAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-sm text-slate-600 line-clamp-2 mb-4">{trend.description}</p>
              
              <a 
                href={trend.tiktokId.startsWith('http') ? trend.tiktokId : `https://www.tiktok.com/@${trend.author}/video/${trend.tiktokId}`}
                target="_blank"
                className="text-blue-600 text-sm font-medium hover:underline"
              >
                Ver en TikTok →
              </a>
            </div>
          </div>
        ))}
        
        {trends.length === 0 && (
          <div className="col-span-full text-center py-12 text-slate-400">
            No hay tendencias guardadas. ¡Usa el escáner arriba!
          </div>
        )}
      </div>
    </div>
  );
}