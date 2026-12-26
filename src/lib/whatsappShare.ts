import type { EventRegistration, SocietyEvent, StudyMaterial } from '../types';

export function getAppLiveUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://eblite-uajk.app';
}

export function buildWhatsAppUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function triggerExternalWhatsAppLink(message: string): void {
  const url = buildWhatsAppUrl(message);
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function buildMentorReportWhatsAppMessage(summaryLines: string[]): string {
  const appUrl = getAppLiveUrl();
  return [
    `*EBLITE Society (UAJK) — Mentor Performance Report*`,
    `Generated: ${new Date().toLocaleDateString('en-GB')}`,
    ``,
    ...summaryLines,
    ``,
    `View full live report on EBLITE Society Gateway:`,
    appUrl,
  ].join('\n');
}

export async function shareTextViaWhatsApp(
  title: string,
  message: string
): Promise<'native' | 'whatsapp'> {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      await navigator.share({ title, text: message });
      return 'native';
    }
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return 'native';
    }
  }
  triggerExternalWhatsAppLink(message);
  return 'whatsapp';
}

export function buildEventWhatsAppMessage(event: SocietyEvent): string {
  const appUrl = getAppLiveUrl();
  return [
    `*EBLITE Society (UAJK) — Event Alert*`,
    ``,
    `*${event.title}*`,
    `Category: ${event.category}`,
    `Date & Time: ${event.startTime}${event.endTime ? ` to ${event.endTime}` : ''}`,
    `Venue: ${event.venue}`,
    `Chief Guest: ${event.chiefGuest}`,
    ``,
    `Register & get your VIP QR Pass on EBLITE Society Gateway:`,
    appUrl,
  ].join('\n');
}

export function buildStudyNoteWhatsAppMessage(mat: StudyMaterial): string {
  const appUrl = getAppLiveUrl();
  return [
    `*EBLITE Society (UAJK) — Study Resource*`,
    ``,
    `*${mat.title}*`,
    `Course: ${mat.courseCode} (${mat.department} · ${mat.semester})`,
    `Format: ${mat.fileType} (${mat.fileSizeLabel})`,
    `Shared by: ${mat.uploaderName} (${mat.uploaderRole})`,
    ``,
    `Download offline notes on EBLITE Society Gateway:`,
    appUrl,
  ].join('\n');
}

export function buildCertificateWhatsAppMessage(
  reg: EventRegistration,
  eventDate: string
): string {
  const appUrl = getAppLiveUrl();
  return [
    `*EBLITE Society (UAJK) — Official E-Certificate of Participation*`,
    ``,
    `Awarded to: *${reg.studentName}* (${reg.rollNumber}, ${reg.department})`,
    `Event: *${reg.eventTitle}*`,
    `Date: ${eventDate}`,
    `Verification Code: ${reg.passCode}`,
    ``,
    `Verified via EBLITE Society Gateway:`,
    appUrl,
  ].join('\n');
}

export async function shareCertificateViaWhatsApp(
  pngBlob: Blob,
  fileName: string,
  reg: EventRegistration,
  eventDate: string
): Promise<'native' | 'fallback'> {
  const message = buildCertificateWhatsAppMessage(reg, eventDate);

  try {
    const file = new File([pngBlob], fileName, { type: 'image/png' });
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [file] })
    ) {
      await navigator.share({
        title: `EBLITE E-Certificate — ${reg.eventTitle}`,
        text: message,
        files: [file],
      });
      return 'native';
    }
  } catch (err) {
    // If the user explicitly cancelled the native share sheet, do not force fallback
    if ((err as { name?: string })?.name === 'AbortError') {
      return 'native';
    }
  }

  // Desktop / fallback: download the high-res PNG certificate and open WhatsApp text share
  const url = URL.createObjectURL(pngBlob);
  const dl = document.createElement('a');
  dl.href = url;
  dl.download = fileName;
  document.body.appendChild(dl);
  dl.click();
  document.body.removeChild(dl);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  triggerExternalWhatsAppLink(message);
  return 'fallback';
}

/**
 * Compresses an uploaded signature PNG/JPG/WebP into a crisp base64 data URL
 * bounded strictly under 150 KB for fast Firestore syncing and clean certificate rendering.
 */
export async function compressSignatureImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read signature image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxWidth = 560;
        const maxHeight = 180;
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas rendering unavailable.'));
          return;
        }
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer PNG to preserve transparent backgrounds for signatures when small enough
        const pngData = canvas.toDataURL('image/png');
        if (pngData.length <= 165000) {
          resolve(pngData);
          return;
        }

        // Fallback to high-contrast white-backed JPEG if PNG exceeds size limit
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.85;
        let jpegData = canvas.toDataURL('image/jpeg', quality);
        while (jpegData.length > 165000 && quality > 0.35) {
          quality -= 0.1;
          jpegData = canvas.toDataURL('image/jpeg', quality);
        }
        if (jpegData.length > 175000) {
          reject(new Error('Signature image is too large. Please upload a cleaner/smaller image.'));
          return;
        }
        resolve(jpegData);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Wraps a rendered HTML5 Canvas into a valid single-page landscape A4 PDF Blob
 * with zero external libraries and zero popups (100% iframe-safe).
 */
export function buildLandscapePdfBlobFromCanvas(canvas: HTMLCanvasElement): Blob {
  const jpegDataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = jpegDataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const imgBytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    imgBytes[i] = binary.charCodeAt(i);
  }

  // Standard A4 Landscape dimensions in PDF points (72 pt/in): 841.89 x 595.28
  const pageW = 841.89;
  const pageH = 595.28;
  const imgW = canvas.width;
  const imgH = canvas.height;

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [];
  let byteOffset = 0;

  const pushStr = (s: string) => {
    const bytes = encoder.encode(s);
    chunks.push(bytes);
    byteOffset += bytes.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    byteOffset += b.length;
  };
  const startObj = (id: number) => {
    offsets[id] = byteOffset;
    pushStr(`${id} 0 obj\n`);
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // 1: Catalog
  startObj(1);
  pushStr('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // 2: Pages
  startObj(2);
  pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // 3: Page
  startObj(3);
  pushStr(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // 4: Image XObject (DCTDecode JPEG)
  startObj(4);
  pushStr(
    `<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
  );
  pushBytes(imgBytes);
  pushStr('\nendstream\nendobj\n');

  // 5: Page Content Stream (fill landscape A4 cleanly)
  const contentStream = `q\n${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  startObj(5);
  pushStr(`<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefPos = byteOffset;
  pushStr('xref\n0 6\n0000000000 65535 f \n');
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const totalLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const out = new Uint8Array(totalLen);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }

  return new Blob([out], { type: 'application/pdf' });
}
