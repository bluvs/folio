import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Code2, Copy, Eye, Paperclip } from 'lucide-react';
import { compileSite, compileSiteAssets } from '../engine/compileSite';
import { useBuilderStore } from '../store/useBuilderStore';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';
export type CanvasMode = 'preview' | 'code';
type CodeTab = 'html' | 'css' | 'js';

export interface ReplayRequest {
  sectionId: string;
  nonce: number;
}

interface PreviewCanvasProps {
  viewport: ViewportMode;
  canvasMode: CanvasMode;
  onCanvasModeChange: (mode: CanvasMode) => void;
  replayRequest: ReplayRequest | null;
}

const VIEWPORT_WIDTH: Record<ViewportMode, string> = {
  desktop: '100%',
  tablet: '768px',
  mobile: '390px',
};

const COMPILE_DEBOUNCE_MS = 180;

function formatBytes(str: string): string {
  const bytes = new Blob([str]).size;
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function PreviewCanvas({
  viewport,
  canvasMode,
  onCanvasModeChange,
  replayRequest,
}: PreviewCanvasProps) {
  const project = useBuilderStore((s) => s.project);
  const selectedSectionId = useBuilderStore((s) => s.selectedSectionId);
  const selectSection = useBuilderStore((s) => s.selectSection);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const selectedRef = useRef<string | null>(selectedSectionId);
  const scrollYRef = useRef<number>(0);
  const copyTimerRef = useRef<number | null>(null);
  selectedRef.current = selectedSectionId;

  const [codeTab, setCodeTab] = useState<CodeTab>('html');
  const [copied, setCopied] = useState(false);

  const [compiledHtml, setCompiledHtml] = useState<string>(() =>
    compileSite(project, { editorMode: true, selectedSectionId }),
  );

  // Lazy-compile multi-file assets ONLY when in Code view to save CPU/RAM
  const codeAssets = useMemo(() => {
    if (canvasMode !== 'code') return null;
    return compileSiteAssets(project);
  }, [canvasMode, project]);

  const activeCode = useMemo(() => {
    if (!codeAssets) return '';
    if (codeTab === 'css') return codeAssets.css;
    if (codeTab === 'js') return codeAssets.js;
    return codeAssets.html;
  }, [codeAssets, codeTab]);

  // Clear copy timer on unmount or tab switch
  useEffect(() => {
    setCopied(false);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = null;
    }
  }, [codeTab, canvasMode]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Debounce srcDoc recompilation on project edits so typing stays silky smooth
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setCompiledHtml(
        compileSite(project, {
          editorMode: true,
          selectedSectionId: selectedRef.current,
        }),
      );
    }, COMPILE_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [project]);

  // Sync selected section outline instantly via postMessage without reloading iframe
  useEffect(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: 'FOLIO_SET_SELECTED', id: selectedSectionId }, '*');
  }, [selectedSectionId]);

  // Forward replay animation triggers from InspectorPanel into the sandboxed iframe
  useEffect(() => {
    if (!replayRequest) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { type: 'FOLIO_REPLAY_ANIMATION', id: replayRequest.sectionId },
      '*',
    );
  }, [replayRequest]);

  // Listen for FOLIO_SELECT_SECTION and FOLIO_SCROLL_SYNC messages from the sandboxed iframe
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data: unknown = event.data;
      if (!data || typeof data !== 'object') return;
      const payload = data as { type?: unknown; id?: unknown; y?: unknown };
      if (payload.type === 'FOLIO_SELECT_SECTION' && typeof payload.id === 'string') {
        selectSection(payload.id);
      } else if (
        payload.type === 'FOLIO_SCROLL_SYNC' &&
        typeof payload.y === 'number' &&
        Number.isFinite(payload.y)
      ) {
        scrollYRef.current = Math.max(0, payload.y);
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [selectSection]);

  const handleIframeLoad = () => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: 'FOLIO_SET_SELECTED', id: selectedRef.current }, '*');
    if (scrollYRef.current > 0) {
      win.postMessage({ type: 'FOLIO_RESTORE_SCROLL', y: scrollYRef.current }, '*');
    }
  };

  const handleCopyCode = async () => {
    if (!activeCode) return;
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopied(false);
      }, 1500);
    } catch {
      // Clipboard API may be blocked in insecure contexts
    }
  };

  const extraAssetsCount =
    (codeAssets?.assetFiles.length ?? 0) + (codeAssets?.faviconFile ? 1 : 0);

  return (
    <main className="canvas-dot-backdrop flex flex-1 flex-col items-center overflow-hidden p-4 sm:p-6">
      {/* Canvas top bar: Preview | Code toggle */}
      <div className="mb-2.5 flex w-full max-w-5xl items-center justify-between gap-2">
        <div
          className="inline-flex items-center gap-0.5 rounded-full border border-[#e3e3e3] bg-white p-0.5 shadow-2xs"
          role="group"
          aria-label="Canvas mode"
        >
          <button
            type="button"
            onClick={() => onCanvasModeChange('preview')}
            aria-pressed={canvasMode === 'preview'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              canvasMode === 'preview'
                ? 'bg-[#d3e3fd] text-[#0842a0]'
                : 'text-[#444746] hover:text-[#1f1f1f]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => onCanvasModeChange('code')}
            aria-pressed={canvasMode === 'code'}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
              canvasMode === 'code'
                ? 'bg-[#d3e3fd] text-[#0842a0]'
                : 'text-[#444746] hover:text-[#1f1f1f]'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code
          </button>
        </div>

        <span className="rounded-full border border-[#e3e3e3] bg-white px-3 py-1 text-xs font-medium text-[#444746]">
          {canvasMode === 'preview'
            ? `${viewport} (${VIEWPORT_WIDTH[viewport]})`
            : 'Compiled Output'}
        </span>
      </div>

      {canvasMode === 'preview' ? (
        <div
          className="preview-frame-shell min-h-0 flex-1 overflow-hidden rounded-2xl border border-[#e3e3e3] bg-white shadow-sm transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
          style={{
            width: VIEWPORT_WIDTH[viewport],
            maxWidth: '100%',
          }}
        >
          <iframe
            ref={iframeRef}
            title="Site Preview"
            sandbox="allow-scripts"
            srcDoc={compiledHtml}
            onLoad={handleIframeLoad}
            className="block h-full w-full border-0 bg-white"
          />
        </div>
      ) : (
        <div className="preview-frame-shell flex min-h-0 w-full max-w-5xl flex-1 flex-col overflow-hidden rounded-2xl border border-[#e3e3e3] bg-[#f8f9fa] shadow-sm">
          {/* File tabs & copy button */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3e3e3] bg-white px-3 py-2">
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'html', label: 'index.html', text: codeAssets?.html ?? '' },
                  { id: 'css', label: 'styles.css', text: codeAssets?.css ?? '' },
                  { id: 'js', label: 'motion.js', text: codeAssets?.js ?? '' },
                ] as const
              ).map((tab) => {
                const active = codeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCodeTab(tab.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs transition-colors ${
                      active
                        ? 'bg-[#d3e3fd] font-medium text-[#0842a0]'
                        : 'text-[#444746] hover:bg-[#f0f4f9] hover:text-[#1f1f1f]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[10px] opacity-75">
                      {formatBytes(tab.text)}
                    </span>
                  </button>
                );
              })}

              {extraAssetsCount > 0 && (
                <span
                  title="Binary assets bundled inside ZIP export"
                  className="ml-1 inline-flex items-center gap-1 rounded-full bg-[#f0f4f9] px-2.5 py-1 text-[10px] font-medium text-[#444746]"
                >
                  <Paperclip className="h-3 w-3" />
                  +{extraAssetsCount} in ZIP
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                copied
                  ? 'bg-emerald-600 text-white'
                  : 'border border-[#e3e3e3] bg-[#f8f9fa] text-[#1f1f1f] hover:bg-[#f0f4f9]'
              }`}
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>

          {/* Escaped plain-text code surface */}
          <div className="min-h-0 flex-1 overflow-auto bg-[#f8f9fa] p-4 dark-code-surface">
            <pre className="m-0 font-mono text-xs leading-relaxed text-[#1f1f1f] whitespace-pre">
              <code>{activeCode}</code>
            </pre>
          </div>
        </div>
      )}
    </main>
  );
}
