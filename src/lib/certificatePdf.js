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

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    width: 1123,
    height: 794,
    windowWidth: 1123,
    windowHeight: 794,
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
  pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
  pdf.save(filename);
}
