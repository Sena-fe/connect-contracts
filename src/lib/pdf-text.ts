/** Browser-only: reads the text layer of a PDF (first 50 pages). Scanned PDFs without text return "". */
export async function pdfText(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist");
  const worker = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = worker;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages: string[] = [];
  for (let n = 1; n <= Math.min(doc.numPages, 50); n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    let line = "";
    for (const item of content.items) if ("str" in item) line += item.str + (item.hasEOL ? "\n" : " ");
    pages.push(line);
  }
  return pages.join("\n").replace(/[ \t]+/g, " ").trim();
}
