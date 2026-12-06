import { DocumentPage } from '@/types/mindtrace';

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB

export async function extractPdfPages(file: File): Promise<{
  pageCount: number;
  pages: DocumentPage[];
}> {
  if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
    throw new Error('Only text-based PDF (.pdf) files are supported.');
  }

  if (file.size === 0) {
    throw new Error('The uploaded PDF file is empty.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 20 MB limit.');
  }

  // Dynamic import ensures PDF.js only loads on the client
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  let pdf;
  try {
    pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  } catch {
    throw new Error('Could not parse PDF. The file may be corrupted or password-protected.');
  }

  const pages: DocumentPage[] = [];
  let totalCharacters = 0;

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items
      .map((item) => ('str' in item ? item.str : ''))
      .filter(Boolean);
    const pageText = strings.join(' ').replace(/\s+/g, ' ').trim();
    totalCharacters += pageText.length;
    pages.push({ pageNumber: i, text: pageText });
  }

  if (totalCharacters < 30) {
    throw new Error(
      'No readable text layer found. Scanned or image-only PDFs are not supported in this MVP (Optical Character Recognition is not enabled).'
    );
  }

  return {
    pageCount: pdf.numPages,
    pages,
  };
}

/**
 * Selects bounded context chunks relevant to a query or topic
 * to avoid sending entire large PDFs unnecessarily.
 */
export function buildBoundedContext(
  pages: DocumentPage[],
  focusQuery?: string,
  maxChars = 14000
): string {
  if (!pages.length) return '';

  let orderedPages = [...pages];
  if (focusQuery && focusQuery.trim().length > 2) {
    const terms = focusQuery
      .toLowerCase()
      .split(/\W+/)
      .filter((t) => t.length > 2);

    orderedPages.sort((a, b) => {
      const scoreA = terms.reduce(
        (acc, t) => acc + (a.text.toLowerCase().includes(t) ? 1 : 0),
        0
      );
      const scoreB = terms.reduce(
        (acc, t) => acc + (b.text.toLowerCase().includes(t) ? 1 : 0),
        0
      );
      return scoreB - scoreA;
    });
  }

  const selected: DocumentPage[] = [];
  let currentLength = 0;

  for (const p of orderedPages) {
    if (!p.text) continue;
    const entry = `[Page ${p.pageNumber}]\n${p.text}\n\n`;
    if (currentLength + entry.length > maxChars) {
      if (selected.length === 0) {
        selected.push({
          pageNumber: p.pageNumber,
          text: p.text.slice(0, maxChars),
        });
      }
      break;
    }
    selected.push(p);
    currentLength += entry.length;
  }

  // Re-sort selected pages chronologically by page number
  selected.sort((a, b) => a.pageNumber - b.pageNumber);
  return selected.map((p) => `[Page ${p.pageNumber}]\n${p.text}`).join('\n\n');
}