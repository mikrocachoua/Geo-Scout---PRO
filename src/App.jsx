import React, { useState } from 'react';
import {
  Search, MapPin, Plus, X, TrendingUp, ThumbsUp, ThumbsDown,
  Sparkles, Award, Compass, Download, Building2, Star,
  AlertCircle, CheckCircle2, Layers, BarChart3, ArrowUpRight, Loader2
} from 'lucide-react';

const PRESET_SECTORS = [
  'Restaurante de Mariscos',
  'Gimnasio / Centro Fitness',
  'Cafetería de Especialidad',
  'Clínica Dental / Estética',
  'Hotel Boutique',
  'Inmobiliaria'
];

export default function App() {
  const [businessType, setBusinessType] = useState('Restaurante de Mariscos');
  const [city, setCity] = useState('Cancún, Q. Roo');
  const [zipInput, setZipInput] = useState('');
  const [zipCodes, setZipCodes] = useState(['77500', '77503', '77533']);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedZipFilter, setSelectedZipFilter] = useState('ALL');
  const [reportData, setReportData] = useState(null);

  const handleAddZip = (e) => {
    e.preventDefault();
    const cleaned = zipInput.trim();
    if (cleaned && !zipCodes.includes(cleaned)) {
      setZipCodes([...zipCodes, cleaned]);
      setZipInput('');
    }
  };

  const handleRemoveZip = (zipToRemove) => {
    setZipCodes(zipCodes.filter((z) => z !== zipToRemove));
  };

  const handleRunAnalysis = async (e) => {
    e.preventDefault();
    if (!businessType.trim() || zipCodes.length === 0) return;

    setIsLoading(true);
    setErrorMsg('');
    setSelectedZipFilter('ALL');

    try {
      const response = await fetch('/api/scouting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessType, city, zipCodes })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Error al consultar el servidor');
      }
      setReportData(data);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo conectar con las APIs. Verifica tus variables de entorno en Vercel.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!reportData) return;
    const rows = [
      ['Tipo de Reporte', 'Categoría / Negocio', 'Detalle / CP', 'Métrica / Rating', 'Observación'],
      ...(reportData.positives || []).map((p) => ['Top Positivo', p.topic, `${p.mentions} menciones`, 'Positivo', p.quote]),
      ...(reportData.negatives || []).map((n) => ['Top Negativo', n.topic, `${n.mentions} menciones`, n.severity, n.quote]),
      ...(reportData.extraServices || []).map((s) => ['Servicio Extra', s.service, `Demanda ${s.demand}`, s.impact, 'Oportunidad Upsell']),
      ...(reportData.top15 || []).map((t) => [`Top #${t.rank}`, t.name, `CP ${t.zip}`, `${t.rating} (${t.reviews} res.)`, t.strength])
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `GeoScout_${businessType.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredTop15 = reportData?.top15
    ? selectedZipFilter === 'ALL'
      ? reportData.top15
      : reportData.top15.filter((item) => String(item.zip) === String(selectedZipFilter))
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans">
      {/* Header Corporativo */}
      <header className="bg-slate-950 text-white border-b border-slate-800 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <Compass className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-lg">GeoScout</span>
                <span className="text-[10px] font-semibold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded">
                  Pro Live
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">Inteligencia de Mercado & Scouting Geográfico</p>
            </div>
          </div>

          {reportData && (
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium px-3.5 py-2 rounded-lg border border-slate-700 transition"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              Exportar CSV
            </button>
          )}
        </div>
      </header>

      {/* Panel de Configuración Multi-CP */}
      <section className="bg-white border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <form onSubmit={handleRunAnalysis} className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-end">
            <div className="lg:col-span-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                1. Giro o Tipo de Negocio
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={businessType}
                  onChange={(e) => setBusinessType(e.target.value)}
                  placeholder="Ej. Gimnasio, Cafetería, Mariscos..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                  required
                />
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {PRESET_SECTORS.slice(0, 4).map((sector) => (
                  <button
                    type="button"
                    key={sector}
                    onClick={() => setBusinessType(sector)}
                    className={`text-[11px] px-2 py-0.5 rounded border transition ${
                      businessType === sector
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {sector}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                2. Ciudad / Mercado
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Ej. Cancún, CDMX, Monterrey..."
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 outline-none"
                />
              </div>
            </div>

            <div className="lg:col-span-3">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                3. Códigos Postales (Multi-Zona)
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={zipInput}
                  onChange={(e) => setZipInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddZip(e)}
                  placeholder="Agregar CP..."
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddZip}
                  className="px-3 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg transition"
                  title="Añadir Código Postal"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2 min-h-[24px]">
                {zipCodes.map((zip) => (
                  <span
                    key={zip}
                    className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold px-2 py-0.5 rounded-md"
                  >
                    CP {zip}
                    <button type="button" onClick={() => handleRemoveZip(zip)} className="hover:text-emerald-950">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2">
              <button
                type="submit"
                disabled={isLoading || zipCodes.length === 0}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-semibold text-sm rounded-lg shadow-sm flex items-center justify-center gap-2 transition"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Analizando...
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    Ejecutar Scouting
                  </>
                )}
              </button>
            </div>
          </form>

          {errorMsg && (
            <div className="mt-4 p-3.5 bg-rose-50 border border-rose-200 rounded-lg flex items-center gap-2.5 text-sm text-rose-800">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </section>

      {/* Contenido Principal */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!reportData && !isLoading && (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center max-w-2xl mx-auto shadow-sm">
            <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <BarChart3 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Listo para iniciar el Scouting de Mercado</h2>
            <p className="text-sm text-slate-600 mb-6">
              Define el giro comercial, agrega uno o varios códigos postales y presiona <strong>Ejecutar Scouting</strong> para extraer reseñas reales de Google Maps y sintetizar oportunidades comerciales con IA.
            </p>
            <div className="grid grid-cols-3 gap-3 text-left text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div><strong className="text-slate-800 block">Top 10 Positivo/Negativo</strong>Patrones reales de clientes</div>
              <div><strong className="text-slate-800 block">Servicios Extra</strong>Amenidades y upsells pedidos</div>
              <div><strong className="text-slate-800 block">Top 15 Ranking</strong>Líderes por código postal</div>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center max-w-xl mx-auto shadow-sm">
            <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-bold text-slate-900">Extrayendo y analizando reseñas reales...</h3>
            <p className="text-sm text-slate-500 mt-1">
              Consultando Google Maps en {zipCodes.length} código(s) postal(es) y procesando patrones con Gemini AI. Esto puede tardar entre 15 y 30 segundos.
            </p>
          </div>
        )}

        {reportData && !isLoading && (
          <div className="space-y-8">
            {/* KPIs Superiores */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 uppercase">Reseñas Analizadas</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{reportData.summary?.totalReviewsAnalyzed || 0}</p>
                <p className="text-xs text-emerald-600 mt-1 font-medium">En {zipCodes.length} códigos postales</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 uppercase">Calificación Promedio</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-2xl font-bold text-slate-900">{reportData.summary?.avgRating || 'N/A'}</p>
                  <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
                </div>
                <p className="text-xs text-slate-500 mt-1">Benchmark de la zona</p>
              </div>
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <p className="text-xs font-semibold text-slate-500 uppercase">Competidores Evaluados</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{reportData.summary?.businessesCount || 0}</p>
                <p className="text-xs text-slate-500 mt-1">Negocios activos detectados</p>
              </div>
              <div className="bg-slate-900 text-white p-5 rounded-xl shadow-sm">
                <p className="text-xs font-semibold text-emerald-400 uppercase">Mayor Oportunidad</p>
                <p className="text-base font-bold mt-1 leading-snug">{reportData.summary?.topOpportunity}</p>
                <p className="text-xs text-slate-400 mt-1">Brecha detectada en reseñas</p>
              </div>
            </div>

            {/* Diagnóstico de Fuentes */}
            {reportData.sourceRecommendation && (
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className={`p-3 rounded-xl shrink-0 ${reportData.sourceRecommendation.useTripAdvisor ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
                    <Layers className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-bold text-slate-900">Estrategia de Fuentes de Reseñas</h3>
                      <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${
                        reportData.sourceRecommendation.useTripAdvisor
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}>
                        {reportData.sourceRecommendation.useTripAdvisor ? '✓ Recomendado incluir TripAdvisor' : '✕ TripAdvisor No Prioritario'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1">{reportData.sourceRecommendation.reason}</p>
                  </div>
                </div>
                <div className="shrink-0">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block mb-1.5">Fuentes Complementarias</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(reportData.sourceRecommendation.secondarySources || []).map((src, i) => (
                      <span key={i} className="text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md border border-slate-200">
                        {src}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Top 10 Positivos y Top 10 Negativos */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Positivos */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="bg-emerald-50/70 border-b border-emerald-100 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ThumbsUp className="w-5 h-5 text-emerald-600" />
                    <h3 className="font-bold text-slate-900">Top 10 Elogios Más Repetidos</h3>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full">Fortalezas Zona</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {(reportData.positives || []).map((item, idx) => (
                    <div key={idx} className="p-4 hover:bg-slate-50 transition">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm text-slate-900">
                          <span className="text-emerald-600 font-bold mr-2">#{idx + 1}</span>
                          {item.topic}
                        </span>
                        <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                          ~{item.mentions} menciones
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 italic">"{item.quote}"</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Negativos */}
              <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
                <div className="bg-rose-50/70 border-b border-rose-100 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ThumbsDown className="w-5 h-5 text-rose-600" />
                    <h3 className="font-bold text-slate-900">Top 10 Quejas y Fricciones</h3>
                  </div>
                  <span className="text-xs font-semibold text-rose-700 bg-rose-100 px-2.5 py-0.5 rounded-full">Puntos de Dolor</span>
                </div>
                <div className="divide-y divide-slate-100">
                  {(reportData.negatives || []).map((item, idx) => (
                    <div key={idx} className="p-4 hover:bg-slate-50 transition">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-sm text-slate-900">
                          <span className="text-rose-600 font-bold mr-2">#{idx + 1}</span>
                          {item.topic}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                            item.severity === 'Alta' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {item.severity}
                          </span>
                          <span className="text-xs text-slate-500">~{item.mentions}</span>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 italic">"{item.quote}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Servicios Extras Solicitados */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <div>
                  <h3 className="font-bold text-slate-900">Servicios Extras y Amenidades Solicitadas en Reseñas</h3>
                  <p className="text-xs text-slate-500">Oportunidades directas de diferenciación y aumento de ticket promedio</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(reportData.extraServices || []).map((srv, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/40 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-700 bg-indigo-100 px-2 py-0.5 rounded">
                          Demanda {srv.demand}
                        </span>
                        <ArrowUpRight className="w-4 h-4 text-indigo-500" />
                      </div>
                      <h4 className="font-bold text-slate-900 text-sm">{srv.service}</h4>
                    </div>
                    <p className="text-xs text-slate-600 mt-3 pt-2 border-t border-indigo-100/80 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {srv.impact}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Top 15 Competidores Mejor Ranqueados */}
            <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                  <Award className="w-5 h-5 text-amber-500" />
                  <div>
                    <h3 className="font-bold text-slate-900">Top 15 Competidores Mejor Ranqueados</h3>
                    <p className="text-xs text-slate-500">Líderes actuales en los códigos postales seleccionados</p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setSelectedZipFilter('ALL')}
                    className={`text-xs font-medium px-3 py-1.5 rounded-lg transition ${
                      selectedZipFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Todos ({reportData.top15?.length || 0})
                  </button>
                  {zipCodes.map((z) => (
                    <button
                      key={z}
                      onClick={() => setSelectedZipFilter(z)}
                      className={`text-xs font-medium px-3 py-1.5 rounded-lg transition ${
                        selectedZipFilter === z ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      CP {z}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-6">Rank</th>
                      <th className="py-3 px-4">Negocio</th>
                      <th className="py-3 px-4">Código Postal</th>
                      <th className="py-3 px-4">Calificación</th>
                      <th className="py-3 px-4">Reseñas</th>
                      <th className="py-3 px-6">Ventaja Competitiva Detectada</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredTop15.map((biz, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-6 font-bold text-slate-900">#{biz.rank || idx + 1}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{biz.name}</td>
                        <td className="py-3.5 px-4">
                          <span className="bg-slate-100 text-slate-700 text-xs font-medium px-2 py-0.5 rounded">
                            CP {biz.zip}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1 font-bold text-slate-900">
                            {biz.rating}
                            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">{biz.reviews}</td>
                        <td className="py-3.5 px-6 text-slate-600 text-xs">{biz.strength}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

