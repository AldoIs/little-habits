import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '@/app/AppContext';
import {
  buildMetricEvolutionSeries,
  calculateHabitCompliance,
  type AnalyticsGranularity,
  type ComplianceSummary,
  type MetricSeries,
} from '@/application/analytics/analyticsService';
import { addDays, toLocalDate } from '@/domain/shared/date';

export const AnalyticsScreen: React.FC = () => {
  const { habits, repo, settings } = useApp();
  const today = toLocalDate();
  const isMidnight = settings.theme === 'midnight';
  const axisColor = isMidnight ? '#CBD5E1' : '#2D2424';
  const gridColor = isMidnight ? 'rgba(148, 163, 184, 0.25)' : '#E5E7EB';
  const lineStroke = isMidnight ? '#38BDF8' : '#2D2424';
  const barFill = isMidnight ? '#6366F1' : '#B9E4CF';
  const barFillAlt = isMidnight ? '#38BDF8' : '#BFD8F5';
  const barStroke = isMidnight ? '#E2E8F0' : '#2D2424';
  const refColor = isMidnight ? '#FBBF24' : '#D98A5F';
  const tooltipStyle = isMidnight
    ? { backgroundColor: '#0F172A', borderColor: '#6366F1', color: '#F8FAFC', borderRadius: 8 }
    : undefined;

  const [selectedHabitId, setSelectedHabitId] = useState<string>('all');
  const [granularity, setGranularity] = useState<AnalyticsGranularity>('daily');
  const [fromDate, setFromDate] = useState<string>(addDays(today, -13));
  const [toDate, setToDate] = useState<string>(today);
  const [chartType, setChartType] = useState<'line' | 'bar'>('line');

  const [complianceMap, setComplianceMap] = useState<Map<string, ComplianceSummary>>(new Map());
  const [metricSeriesList, setMetricSeriesList] = useState<MetricSeries[]>([]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const compMap = new Map<string, ComplianceSummary>();
      const seriesOut: MetricSeries[] = [];

      const spanDays = Math.max(
        1,
        Math.round(
          (new Date(toDate).getTime() - new Date(fromDate).getTime()) / 86_400_000
        ) + 1
      );
      const prevFrom = addDays(fromDate, -spanDays);
      const prevTo = addDays(fromDate, -1);

      for (const h of habits) {
        const [entries, prevEntries] = await Promise.all([
          repo.listEntriesByHabit(h.habit.id, fromDate, toDate),
          repo.listEntriesByHabit(h.habit.id, prevFrom, prevTo),
        ]);
        const summary = calculateHabitCompliance({
          habit: h.habit,
          schedule: h.schedule,
          entries,
          from: fromDate,
          to: toDate,
          today,
          previousEntries: prevEntries,
          previousFrom: prevFrom,
          previousTo: prevTo,
        });
        compMap.set(h.habit.id, summary);

        if (selectedHabitId === h.habit.id && h.metrics.length > 0) {
          const mvs = await repo.listMetricValuesByHabit(h.habit.id, fromDate, toDate);
          for (const metric of h.metrics) {
            seriesOut.push(
              buildMetricEvolutionSeries({
                metric,
                values: mvs,
                from: fromDate,
                to: toDate,
                granularity,
              })
            );
          }
        }
      }

      if (mounted) {
        setComplianceMap(compMap);
        setMetricSeriesList(seriesOut);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [fromDate, granularity, habits, repo, selectedHabitId, toDate, today]);

  const selectedHabit = habits.find((h) => h.habit.id === selectedHabitId);
  const selectedCompliance = selectedHabit ? complianceMap.get(selectedHabit.habit.id) : null;

  const overallComplianceData = habits.map((h) => {
    const c = complianceMap.get(h.habit.id);
    return {
      name: h.habit.name.slice(0, 12),
      cumplimiento: c?.completionRate ?? 0,
      racha: c?.bestStreak ?? 0,
    };
  });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold">Estadísticas y Progreso</h1>

      {/* Filters */}
      <div className="pixel-card p-3 bg-[#FFFDF8] space-y-2.5">
        <div>
          <label className="block text-xs font-bold uppercase mb-1">Vista</label>
          <select
            value={selectedHabitId}
            onChange={(e) => setSelectedHabitId(e.target.value)}
            className="w-full px-2 py-2 border-2 border-[#2D2424] rounded-lg bg-white text-sm"
          >
            <option value="all">Resumen general de cumplimiento</option>
            {habits.map((h) => (
              <option key={h.habit.id} value={h.habit.id}>
                {h.habit.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Desde</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2 py-1.5 border-2 border-[#2D2424] rounded-lg bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold uppercase mb-1">Hasta</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2 py-1.5 border-2 border-[#2D2424] rounded-lg bg-white text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['daily', 'weekly', 'monthly'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGranularity(g)}
              className={`pixel-btn px-2.5 py-1 text-xs ${
                granularity === g ? 'bg-[#F9D99A]' : 'bg-white'
              }`}
            >
              {g === 'daily' ? 'Diario' : g === 'weekly' ? 'Semanal' : 'Mensual'}
            </button>
          ))}
          {selectedHabitId !== 'all' && (
            <button
              type="button"
              onClick={() => setChartType((c) => (c === 'line' ? 'bar' : 'line'))}
              className="pixel-btn px-2.5 py-1 text-xs bg-[#BFD8F5] ml-auto"
            >
              Gráfica: {chartType === 'line' ? 'Línea' : 'Barras'}
            </button>
          )}
        </div>
      </div>

      {/* Dimension A: Overall Compliance */}
      {selectedHabitId === 'all' && (
        <div className="pixel-card p-4 bg-[#FFFDF8] space-y-3">
          <h2 className="text-sm font-extrabold">Cumplimiento por hábito (%)</h2>
          <p className="text-xs text-[#5C4D4D]">
            Calculado únicamente sobre oportunidades programadas (días de descanso excluidos).
          </p>
          {overallComplianceData.length === 0 ? (
            <p className="text-xs text-[#5C4D4D]">Sin hábitos para analizar aún.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={overallComplianceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisColor }} stroke={axisColor} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisColor }} stroke={axisColor} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="cumplimiento" fill={barFill} stroke={barStroke} strokeWidth={1.5} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Individual Habit Compliance Panel */}
      {selectedHabit && selectedCompliance && (
        <div className="pixel-card p-4 bg-[#FFFDF8] space-y-3">
          <h2 className="text-sm font-extrabold">
            Cumplimiento: {selectedHabit.habit.name}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2 rounded-lg border border-[#2D2424] bg-[#B9E4CF]">
              <p className="text-lg font-extrabold">{selectedCompliance.completionRate}%</p>
              <p className="text-[11px]">Cumplimiento</p>
            </div>
            <div className="p-2 rounded-lg border border-[#2D2424] bg-[#F9D99A]">
              <p className="text-lg font-extrabold">{selectedCompliance.currentStreak}</p>
              <p className="text-[11px]">Racha actual</p>
            </div>
            <div className="p-2 rounded-lg border border-[#2D2424] bg-[#BFD8F5]">
              <p className="text-lg font-extrabold">{selectedCompliance.bestStreak}</p>
              <p className="text-[11px]">Mejor racha</p>
            </div>
            <div className="p-2 rounded-lg border border-[#2D2424] bg-[#F6C8D7]">
              <p className="text-lg font-extrabold">
                {selectedCompliance.trendDelta >= 0 ? '+' : ''}
                {selectedCompliance.trendDelta}%
              </p>
              <p className="text-[11px]">Tendencia</p>
            </div>
          </div>
          <p className="text-xs text-[#5C4D4D]">
            Completados: {selectedCompliance.completedCount} · Parciales:{' '}
            {selectedCompliance.partialCount} · Incumplidos: {selectedCompliance.missedCount} ·
            Descansos: {selectedCompliance.restCount}
          </p>
        </div>
      )}

      {/* Dimension B: Independent Measurement Evolution (never mixing incompatible units) */}
      {selectedHabit &&
        metricSeriesList.map((series) => (
          <div key={series.metric.id} className="pixel-card p-4 bg-[#FFFDF8] space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">
                Evolución: {series.metric.name} ({series.metric.unit || 'u.'})
              </h3>
              <span className="text-xs font-semibold text-[#5C4D4D]">
                Promedio: {series.overallAverage} {series.metric.unit}
              </span>
            </div>

            {series.points.length === 0 ? (
              <p className="text-xs text-[#5C4D4D]">
                Sin mediciones registradas en este rango.
              </p>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'line' ? (
                    <LineChart data={series.points}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} stroke={axisColor} />
                      <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={axisColor} />
                      <Tooltip contentStyle={tooltipStyle} />
                      {series.metric.targetValue !== undefined && (
                        <ReferenceLine
                          y={series.metric.targetValue}
                          stroke={refColor}
                          strokeDasharray="4 4"
                          label={{ value: 'Meta', fontSize: 10, fill: refColor }}
                        />
                      )}
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke={lineStroke}
                        strokeWidth={2.5}
                        dot={{
                          fill: isMidnight ? '#A78BFA' : '#F6C8D7',
                          stroke: isMidnight ? '#F8FAFC' : '#2D2424',
                          r: 4,
                        }}
                      />
                    </LineChart>
                  ) : (
                    <BarChart data={series.points}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} stroke={axisColor} />
                      <YAxis tick={{ fontSize: 11, fill: axisColor }} stroke={axisColor} />
                      <Tooltip contentStyle={tooltipStyle} />
                      {series.metric.targetValue !== undefined && (
                        <ReferenceLine
                          y={series.metric.targetValue}
                          stroke={refColor}
                          strokeDasharray="4 4"
                          label={{ value: 'Meta', fontSize: 10, fill: refColor }}
                        />
                      )}
                      <Bar dataKey="value" fill={barFillAlt} stroke={barStroke} strokeWidth={1.5} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </div>
        ))}
    </div>
  );
};
