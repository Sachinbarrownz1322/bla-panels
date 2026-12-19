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
  const sName = sanitizeFilenamePart(cert?.issuedContentSnapshot?.studentName || cert?.studentName || studentObj?.name).slice(0, 100);
  const sId = sanitizeFilenamePart(
    studentObj?.otrProfile?.otrNumber || cert?.studentCustomId || cert?.otrProfile?.otrNumber || cert?.user?._id || cert?.user || 'Student'
  );
  const cId = sanitizeFilenamePart(cert?.certificateId || 'CERT');
  return `BLA_Certificate_${sName}_${sId}_${cId}.pdf`;
}

async function waitForAssets(element) {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await withTimeout(document.fonts.ready, 2500);
  }
  if (element.dataset.verificationUrl && !element.querySelector('[data-certificate-qr]')) {
    let observer;
    try {
      await withTimeout(new Promise((resolve) => {
        observer = new MutationObserver(() => {
          if (element.querySelector('[data-certificate-qr]')) resolve();
        });
        observer.observe(element, { childList: true, subtree: true });
      }), 4000);
    } finally {
      observer?.disconnect();
    }
    if (!element.querySelector('[data-certificate-qr]')) throw new Error('The verification QR could not load. Try downloading again.');
  }
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => img.decode ? withTimeout(img.decode().catch(() => {}), 4000) : Promise.resolve())
  );
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
}

async function withTimeout(promise, milliseconds) {
  let timeout;
  try {
    return await Promise.race([promise, new Promise((resolve) => { timeout = setTimeout(resolve, milliseconds); })]);
  } finally {
    clearTimeout(timeout);
  }
}

async function captureCertificate(element) {
  if (!element) throw new Error('Could not open the certificate for download.');

  await waitForAssets(element);

  const sourceWidth = element.offsetWidth;
  const sourceHeight = element.offsetHeight;
  return html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    width: sourceWidth,
    height: sourceHeight,
    windowWidth: sourceWidth,
    windowHeight: sourceHeight,
    logging: false,
  });
}

export async function downloadCertificatePng(element, filename) {
  const canvas = await captureCertificate(element);
  const link = document.createElement('a');
  link.download = filename.replace(/\.pdf$/i, '.png');
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function downloadCertificatePdf(element, filename) {
  const canvas = await captureCertificate(element);
  const imgData = canvas.toDataURL('image/png', 1.0);
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm
  const ratio = Math.min(pageWidth / canvas.width, pageHeight / canvas.height);
  const renderWidth = canvas.width * ratio;
  const renderHeight = canvas.height * ratio;
  pdf.addImage(imgData, 'PNG', (pageWidth - renderWidth) / 2, (pageHeight - renderHeight) / 2, renderWidth, renderHeight, undefined, 'FAST');
  pdf.save(filename);
}
