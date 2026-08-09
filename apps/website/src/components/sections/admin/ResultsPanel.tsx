/**
 * Importación de resultados desde CSV.
 *
 * El flujo es a propósito de dos pasos: subir → **ver qué se entendió** →
 * confirmar. Nadie debería descubrir que el archivo tenía la columna de tiempo
 * mal después de publicar el ranking; la vista previa muestra el dato ya
 * interpretado (tiempos en segundos, distancias en km, quién quedó sin
 * posición) para que el error salte antes de escribir.
 *
 * Importar **reemplaza** la división completa, no agrega: subir el archivo
 * corregido es la forma natural de arreglar un resultado, y hacerlo aditivo
 * dejaría duplicados a la primera corrección.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, Download, FileUp, Loader2, RefreshCw, Upload } from "lucide-react";
import type { RunluvEvent } from "@/data/events";
import { DbError } from "@/lib/db";
import {
  csvTemplate,
  deleteResults,
  formatDistance,
  formatTime,
  getResultEvents,
  importResults,
  modalityOf,
  parseResultsCsv,
  STATUS_LABEL,
  type ParsedCsv,
  type ResultEvent,
} from "@/lib/results";
import { cn } from "@/lib/utils";
import { ACCENT } from "@/lib/theme";
import { ConfirmDelete } from "./ConfirmDelete";

const select =
  "min-h-11 w-full border border-white/15 bg-white/[0.04] px-3 text-sm text-white outline-none transition-colors duration-150 hover:border-white/30 focus:border-rl-accent-ink";
const label = "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.18em] text-white/60";

export function ResultsPanel({ events }: { events: RunluvEvent[] }) {
  // Solo carreras: al pase de temporada no se le suben resultados.
  const races = events.filter((e) => e.categories.length > 0);

  const [eventId, setEventId] = useState(races[0]?.id ?? "");
  const [division, setDivision] = useState("");
  const [parsed, setParsed] = useState<ParsedCsv | null>(null);
  const [fileName, setFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [published, setPublished] = useState<ResultEvent[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const event = races.find((e) => e.id === eventId);
  const divisions = event?.categories ?? [];

  // Al cambiar de evento, la división anterior puede no existir en el nuevo.
  useEffect(() => {
    if (divisions.length > 0 && !divisions.includes(division)) {
      setDivision(divisions[0]);
      setParsed(null);
    }
  }, [divisions, division]);

  const loadPublished = useCallback(async () => {
    setPublished(await getResultEvents());
  }, []);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  const handleFile = async (file: File | undefined) => {
    if (!file || !division) return;
    const text = await file.text();
    setFileName(file.name);
    setParsed(parseResultsCsv(text, division));
  };

  const confirmImport = async () => {
    if (!parsed || !eventId || !division) return;
    setImporting(true);
    try {
      const count = await importResults(eventId, division, parsed.rows);
      toast.success(`${count} resultados publicados en ${division}`);
      setParsed(null);
      setFileName("");
      if (fileRef.current) fileRef.current.value = "";
      await loadPublished();
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "No se pudo importar.");
    } finally {
      setImporting(false);
    }
  };

  const removeDivision = async (targetEvent: string, targetDivision: string) => {
    try {
      await deleteResults(targetEvent, targetDivision);
      toast.success(`Resultados de ${targetDivision} eliminados`);
      await loadPublished();
    } catch (e) {
      toast.error(e instanceof DbError ? e.message : "No se pudo eliminar.");
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob(["﻿" + csvTemplate(division)], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `plantilla-${division.toLowerCase().replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const spec = division ? modalityOf(division) : null;
  const blocking = parsed?.issues.filter((i) => i.line === 1) ?? [];
  const warnings = parsed?.issues.filter((i) => i.line !== 1) ?? [];
  const canImport = parsed !== null && parsed.rows.length > 0 && blocking.length === 0;

  if (races.length === 0) {
    return (
      <p className="border border-white/10 p-10 text-center text-sm text-white/60">
        Primero crea un evento con categorías para poder subirle resultados.
      </p>
    );
  }

  return (
    <>
      {/* ── Selección ─────────────────────────────────────────────────── */}
      <div className="grid gap-4 border border-white/10 bg-white/[0.02] p-5 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="res-event">
            Evento
          </label>
          <select
            id="res-event"
            className={select}
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              setParsed(null);
            }}
          >
            {races.map((e) => (
              <option key={e.id} value={e.id} className="bg-rl-surface-canvas">
                {e.name} — {e.city}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="res-division">
            División
          </label>
          <select
            id="res-division"
            className={select}
            value={division}
            onChange={(e) => {
              setDivision(e.target.value);
              setParsed(null);
            }}
          >
            {divisions.map((d) => (
              <option key={d} value={d} className="bg-rl-surface-canvas">
                {d}
              </option>
            ))}
          </select>
        </div>

        {spec && (
          <p className="text-xs text-white/60 sm:col-span-2">
            En <strong className="text-white/70">{division}</strong> gana{" "}
            {spec.metric === "time"
              ? "el menor tiempo"
              : spec.metric === "laps"
                ? "quien complete más vueltas"
                : "quien acumule más distancia"}
            . Se leerá la columna{" "}
            <code className="text-rl-accent-ink">
              {spec.metric === "time" ? "tiempo" : spec.metric === "laps" ? "vueltas" : "distancia"}
            </code>
            ; si el archivo no trae posiciones, se calculan solas.
          </p>
        )}

        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => void handleFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={!division}
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-11 items-center gap-2 border border-rl-accent-ink bg-rl-accent px-4 text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40"
          >
            <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
            Elegir CSV
          </button>
          <button
            type="button"
            disabled={!division}
            onClick={downloadTemplate}
            className="inline-flex min-h-11 items-center gap-2 border border-white/20 px-4 text-xs font-bold uppercase tracking-widest text-white/70 transition-colors duration-150 hover:border-white/50 hover:text-white disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Plantilla
          </button>
          {fileName && <span className="self-center text-xs text-white/60">{fileName}</span>}
        </div>
      </div>

      {/* ── Vista previa ──────────────────────────────────────────────── */}
      {parsed && (
        <div className="mt-6">
          {blocking.length > 0 && (
            <div role="alert" className="mb-4 border border-rl-danger/40 bg-rl-danger/10 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-semibold text-rl-danger">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                No se puede importar
              </p>
              <ul className="ml-6 list-disc text-sm text-rl-danger">
                {blocking.map((i, n) => (
                  <li key={n}>{i.message}</li>
                ))}
              </ul>
            </div>
          )}

          {warnings.length > 0 && (
            <details className="mb-4 border border-rl-warning/40 bg-rl-warning/10 p-4">
              <summary className="cursor-pointer text-sm font-semibold text-rl-warning">
                {warnings.length} {warnings.length === 1 ? "advertencia" : "advertencias"} — se
                puede importar igual
              </summary>
              <ul className="ml-6 mt-2 list-disc text-sm text-rl-warning">
                {warnings.slice(0, 30).map((i, n) => (
                  <li key={n}>
                    Línea {i.line}: {i.message}
                  </li>
                ))}
                {warnings.length > 30 && <li>…y {warnings.length - 30} más.</li>}
              </ul>
            </details>
          )}

          {parsed.ignored.length > 0 && (
            <p className="mb-4 text-xs text-white/60">
              Columnas ignoradas: {parsed.ignored.join(", ")}.
            </p>
          )}

          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-white/60">
              {parsed.rows.length} {parsed.rows.length === 1 ? "resultado" : "resultados"} listos
              {parsed.rows.length > 20 && " (se muestran los primeros 20)"}
            </p>
            <button
              type="button"
              disabled={!canImport || importing}
              onClick={() => void confirmImport()}
              className="inline-flex min-h-12 items-center gap-2 border border-rl-accent-ink bg-rl-accent px-5 text-xs font-bold uppercase tracking-widest text-black disabled:opacity-40"
            >
              {importing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              {importing ? "Publicando…" : `Publicar en ${division}`}
            </button>
          </div>

          <p className="mb-3 text-xs text-white/60">
            Publicar reemplaza todos los resultados de {division} en este evento.
          </p>

          <div
            tabIndex={0}
            role="region"
            aria-label="Vista previa del CSV, tabla desplazable"
            className="overflow-x-auto border border-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rl-accent-ink"
          >
            <table className="w-full min-w-[720px] text-left text-sm">
              <caption className="sr-only">
                Vista previa de los primeros resultados interpretados del archivo, antes de
                publicarlos en {division}.
              </caption>
              <thead>
                <tr style={{ background: ACCENT }}>
                  {["Pos", "Dorsal", "Participante", "Cat.", spec?.column ?? "Marca", "Estado"].map(
                    (h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-4 py-3 text-[11px] font-bold uppercase tracking-widest text-black"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {parsed.rows.slice(0, 20).map((r, i) => (
                  <tr key={i} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-2.5 tabular-nums text-white/60">{r.rank ?? "—"}</td>
                    <td className="px-4 py-2.5 tabular-nums text-white/60">{r.bib ?? "—"}</td>
                    <td className="px-4 py-2.5 font-semibold text-white">
                      {r.team_name ?? [r.first_name, r.last_name].filter(Boolean).join(" ") ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-white/60">{r.category ?? "—"}</td>
                    <td className="px-4 py-2.5 tabular-nums text-white/70">
                      {spec?.metric === "time"
                        ? formatTime(r.total_seconds)
                        : spec?.metric === "laps"
                          ? (r.laps ?? "—")
                          : formatDistance(r.distance_m)}
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          "text-xs",
                          r.status === "finished" ? "text-white/60" : "text-rl-warning",
                        )}
                      >
                        {STATUS_LABEL[r.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Ya publicado ──────────────────────────────────────────────── */}
      <div className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-widest text-white/60">
            Resultados publicados
          </h3>
          <button
            type="button"
            onClick={() => void loadPublished()}
            className="inline-flex min-h-11 items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/60 transition-colors duration-150 hover:text-white"
          >
            <RefreshCw className="h-3 w-3" />
            Actualizar
          </button>
        </div>

        {published.length === 0 ? (
          <p className="border border-white/10 p-8 text-center text-sm text-white/60">
            Todavía no hay resultados publicados.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {published.map((e) => (
              <div key={e.eventId} className="border border-white/10 bg-white/[0.02] p-4">
                <p className="mb-2 font-semibold text-white">
                  {e.eventName} <span className="text-xs font-normal text-white/60">{e.city}</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {e.divisions.map((d) => (
                    <span
                      key={d.division}
                      className="inline-flex items-center gap-2 border border-white/15 px-3 py-1 text-xs text-white/70"
                    >
                      {d.division}
                      <span className="tabular-nums text-white/60">{d.entries}</span>
                      <ConfirmDelete
                        label={`Eliminar resultados de ${d.division} en ${e.eventName}`}
                        question={`¿Borrar los ${d.entries} resultados de ${d.division}?`}
                        className="border-0"
                        onConfirm={() => void removeDivision(e.eventId, d.division)}
                      />
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
