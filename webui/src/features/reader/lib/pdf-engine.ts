/**
 * Loads pdf.js in the browser. The legacy build is used so that phones a few
 * versions behind can still open documents.
 */
import type { PDFDocumentLoadingTask } from "pdfjs-dist";

export type PdfJs = typeof import("pdfjs-dist");

const ASSETS = "/api/reader/pdfjs";
let engine: Promise<PdfJs> | null = null;

export function loadPdfJs(): Promise<PdfJs> {
  engine ??= (import("pdfjs-dist/legacy/build/pdf.mjs") as Promise<PdfJs>).then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = `${ASSETS}/worker`;
    return pdfjs;
  });
  return engine;
}

/** Small, so that reaching one page does not drag in its neighbours. */
const CHUNK = 64 * 1024;

async function fetchRange(url: string, begin: number, end: number, signal: AbortSignal): Promise<Uint8Array> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { headers: { Range: `bytes=${begin}-${end - 1}` }, signal });
      if (response.status !== 206) throw new Error(`Expected part of the file, got ${response.status}.`);
      return new Uint8Array(await response.arrayBuffer());
    } catch (error) {
      if (signal.aborted || attempt === 3) throw error;
      await new Promise((done) => setTimeout(done, attempt * 1000));
    }
  }
}

/**
 * Opens a PDF of a known size, fetching only the parts needed for the pages being
 * read. The requests are made here because pdf.js only asks for parts when the
 * server sends Content-Length for the whole file, which Next.js and some proxies drop.
 */
export async function openPdf(
  url: string,
  length: number,
  onFail: (error: unknown) => void,
): Promise<{ pdfjs: PdfJs; task: PDFDocumentLoadingTask }> {
  const pdfjs = await loadPdfJs();
  const stop = new AbortController();
  class Parts extends pdfjs.PDFDataRangeTransport {
    requestDataRange(begin: number, end: number) {
      fetchRange(url, begin, end, stop.signal).then(
        (chunk) => this.onDataRange(begin, chunk),
        (error: unknown) => !stop.signal.aborted && onFail(error),
      );
    }
    abort() {
      stop.abort();
    }
  }
  const task = pdfjs.getDocument({
    range: new Parts(length, null),
    rangeChunkSize: CHUNK,
    disableStream: true,
    disableAutoFetch: true,
    cMapUrl: `${ASSETS}/cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${ASSETS}/standard_fonts/`,
    wasmUrl: `${ASSETS}/wasm/`,
    iccUrl: `${ASSETS}/iccs/`,
  });
  return { pdfjs, task };
}
