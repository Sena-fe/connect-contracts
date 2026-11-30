/** Read the main text layer of a DOCX in the browser. This does not OCR scanned images. */
export async function docxText(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = (offset: number) => offset + 4 <= view.byteLength ? view.getUint32(offset, true) : 0;
  let eocd = -1;
  for (let i = Math.max(0, bytes.length - 65_557); i <= bytes.length - 22; i++) {
    if (signature(i) === 0x06054b50) eocd = i;
  }
  if (eocd < 0) throw new Error('The DOCX file is not a valid ZIP archive.');

  const decoder = new TextDecoder();
  const directoryOffset = view.getUint32(eocd + 16, true);
  const entries = view.getUint16(eocd + 10, true);
  let offset = directoryOffset;
  let xml: Uint8Array | undefined;
  let compression = 0;
  for (let i = 0; i < entries; i++) {
    if (signature(offset) !== 0x02014b50) throw new Error('The DOCX file could not be read.');
    const method = view.getUint16(offset + 10, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLength));
    if (name === 'word/document.xml') {
      if (signature(localOffset) !== 0x04034b50) throw new Error('The DOCX document body could not be found.');
      const localNameLength = view.getUint16(localOffset + 26, true);
      const localExtraLength = view.getUint16(localOffset + 28, true);
      const bodyStart = localOffset + 30 + localNameLength + localExtraLength;
      xml = bytes.slice(bodyStart, bodyStart + compressedSize);
      compression = method;
      break;
    }
    offset += 46 + nameLength + extraLength + commentLength;
  }
  if (!xml) throw new Error('No readable document text was found in this DOCX.');
  const body = compression === 0
    ? xml
    : compression === 8
      ? new Uint8Array(await new Response(new Blob([xml]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
      : (() => { throw new Error('This DOCX compression format is not supported.'); })();
  const text = decoder.decode(body)
    .replace(/<w:tab\b[^>]*\/>/g, '\t')
    .replace(/<w:br\b[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'");
  return text.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
}
