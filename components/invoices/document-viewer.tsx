"use client";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus, Maximize, FileText, ChevronDown, Move } from "lucide-react";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { invoiceFields, boxToPixels } from "@/lib/invoices/boxes";
import type { Invoice } from "@/lib/invoices/schema";
type Source = { src?: string; html?: string; width: number; height: number; name: string };
export function DocumentViewer({
  source,
  invoice,
  active,
  onActive,
  pulse,
}: {
  source: Source;
  invoice: Invoice | null;
  active: string | null;
  onActive: (key: string | null) => void;
  pulse: number;
}) {
  const [zoom, setZoom] = useState(1);
  const [width, setWidth] = useState(0);
  const [open, setOpen] = useState(true);
  const area = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  useEffect(() => {
    const node = area.current;
    if (!node) return;
    const observer = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, [open]);
  const fields = invoice ? invoiceFields(invoice).filter((f) => f.field.box_2d) : [];
  const renderWidth = Math.max(0, width - 32) * zoom;
  const selected = fields.find((f) => f.key === active);
  return (
    <div className="min-w-0 border-b lg:border-r lg:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5">
        <button
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="document-canvas"
          className="flex min-h-11 items-center gap-2 text-sm font-medium"
        >
          <FileText className="size-4 text-muted-foreground" />
          Document
          <ChevronDown className={`size-4 lg:hidden ${open ? "rotate-180" : ""}`} />
        </button>
        <div className="flex items-center gap-0.5" role="group" aria-label="Document zoom">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom out"
            disabled={zoom <= 0.5}
            onClick={() => setZoom((v) => Math.max(0.5, v - 0.25))}
          >
            <Minus />
          </Button>
          <Button
            variant="ghost"
            className="px-2 font-mono text-xs"
            aria-label="Zoom to 100 percent of original document"
            onClick={() => setZoom(source.width / Math.max(1, width - 32))}
          >
            100%
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Zoom in"
            disabled={zoom >= 4}
            onClick={() => setZoom((v) => Math.min(4, v + 0.25))}
          >
            <Plus />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Fit document" onClick={() => setZoom(1)}>
            <Maximize />
          </Button>
        </div>
      </div>
      {open && (
        <>
          <div className="flex min-h-10 items-center gap-2 px-4 text-xs text-muted-foreground">
            <Move className="size-3 shrink-0" />
            <span>
              {selected
                ? `${selected.label} · ${selected.field.confidence} confidence`
                : "Point to a box to find its field. Zoom to pan."}
            </span>
          </div>
          <div
            id="document-canvas"
            ref={area}
            tabIndex={0}
            aria-label={`${source.name}. Scroll to pan the zoomed document.`}
            className="document-canvas h-[440px] overflow-auto bg-background p-4 sm:h-[600px] lg:h-[860px]"
            onPointerDown={(e) => {
              if (zoom <= 1 || (e.target as Element).closest('[role="button"]')) return;
              drag.current = {
                x: e.clientX,
                y: e.clientY,
                left: e.currentTarget.scrollLeft,
                top: e.currentTarget.scrollTop,
              };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (drag.current) {
                e.currentTarget.scrollLeft = drag.current.left + drag.current.x - e.clientX;
                e.currentTarget.scrollTop = drag.current.top + drag.current.y - e.clientY;
              }
            }}
            onPointerUp={() => {
              drag.current = null;
            }}
            onPointerCancel={() => {
              drag.current = null;
            }}
          >
            <div
              className="document-paper relative mx-auto shrink-0 overflow-hidden"
              style={{
                width: renderWidth || "100%",
                aspectRatio: `${source.width}/${source.height}`,
              }}
            >
              {source.src ? (
                <Image
                  src={source.src}
                  alt={`${source.name}, original invoice`}
                  width={source.width}
                  height={source.height}
                  unoptimized
                  className="block size-full"
                  draggable={false}
                />
              ) : source.html && width > 0 ? (
                <iframe
                  title={`${source.name}, original fictional document`}
                  src={source.html}
                  tabIndex={-1}
                  aria-hidden="true"
                  sandbox="allow-same-origin"
                  className="pointer-events-none absolute top-0 left-0 origin-top-left border-0"
                  style={{
                    width: source.width,
                    height: source.height,
                    transform: `scale(${renderWidth / source.width})`,
                  }}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-card p-8 text-center text-sm text-muted-foreground">
                  Choose a document to see it here.
                </div>
              )}
              {fields.length > 0 && (
                <svg
                  key={pulse}
                  className="field-overlay absolute inset-0 size-full"
                  viewBox="0 0 1000 1000"
                  preserveAspectRatio="none"
                  aria-label="Extracted field locations"
                >
                  {fields.map(({ key, label, field }) => {
                    const box = boxToPixels(field.box_2d!, 1000, 1000);
                    return (
                      <g
                        key={key}
                        id={`box-${key}`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Edit ${label}: ${field.value}`}
                        aria-pressed={active === key}
                        onMouseEnter={() => onActive(key)}
                        onMouseLeave={() => onActive(null)}
                        onFocus={() => onActive(key)}
                        onBlur={() => onActive(null)}
                        onClick={() => document.getElementById(`field-${key}`)?.focus()}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            document.getElementById(`field-${key}`)?.focus();
                          }
                        }}
                        className={active === key ? "box-active" : ""}
                      >
                        <rect
                          x={box.x}
                          y={box.y}
                          width={box.width}
                          height={box.height}
                          rx="5"
                          vectorEffect="non-scaling-stroke"
                        />
                        <rect
                          x={Math.max(0, box.x - 2)}
                          y={Math.max(0, box.y - 2)}
                          width={Math.max(
                            box.width + 4,
                            renderWidth > 0 ? 44000 / renderWidth : 44,
                          )}
                          height={Math.max(
                            box.height + 4,
                            renderWidth > 0 ? 44000 / renderWidth : 44,
                          )}
                          className="box-hit"
                        />
                      </g>
                    );
                  })}
                </svg>
              )}
              {selected && (
                <span
                  className="pointer-events-none absolute z-10 max-w-[90%] truncate rounded bg-brand px-2 py-1 text-[10px] font-medium text-brand-foreground"
                  style={{
                    top: `${Math.max(0, selected.field.box_2d![0] / 10 - 4)}%`,
                    left: `${Math.min(65, selected.field.box_2d![1] / 10)}%`,
                  }}
                >
                  {selected.label}
                </span>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
