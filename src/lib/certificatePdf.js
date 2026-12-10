import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export function sanitizeFilenamePart(val) {
  return (
    String(val || 'Unknown')
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Unknown'
  );
}

export function buildCertificateFilename(cert, studentObj) {
  const sName = sanitizeFilenamePart(cert?.studentName || studentObj?.name);
  const sId = sanitizeFilenamePart(
    studentObj?.otrProfile?.otrNumber || cert?.studentCustomId || cert?.otrProfile?.otrNumber || cert?.user?._id || cert?.user || 'Student'
  );
  const cId = sanitizeFilenamePart(cert?.certificateId || 'CERT');
  return `BLA_Certificate_${sName}_${sId}_${cId}.pdf`;
}

async function waitForAssets(element) {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      }
      return new Promise((resolve) => {
        const done = () => {
          img.removeEventListener('load', done);
          img.removeEventListener('error', done);
          resolve();
        };
        img.addEventListener('load', done);
        img.addEventListener('error', done);
      });
    })
  );
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

export async function downloadCertificatePdf(element, filename) {
  if (!element) throw new Error('Certificate element not found for PDF generation');

  await waitForAssets(element);

  const sourceWidth = element.scrollWidth || 1123;
  const sourceHeight = element.scrollHeight || 794;
  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    width: sourceWidth,
    height: sourceHeight,
    windowWidth: sourceWidth,
    windowHeight: sourceHeight,
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm
  const ratio = Math.min(pageWidth / (canvas.width * 25.4 / 96), pageHeight / (canvas.height * 25.4 / 96));
  const renderWidth = canvas.width * 25.4 / 96 * ratio;
  const renderHeight = canvas.height * 25.4 / 96 * ratio;
  pdf.addImage(imgData, 'PNG', (pageWidth - renderWidth) / 2, (pageHeight - renderHeight) / 2, renderWidth, renderHeight, undefined, 'FAST');
  pdf.save(filename);
}
