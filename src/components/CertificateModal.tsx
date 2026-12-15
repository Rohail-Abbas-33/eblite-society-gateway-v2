import React, { useEffect, useRef, useState } from 'react';
import { Award, Download, FileText, Share2, X } from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { EBLITE_LOGO_URL } from '../data/societyData';
import {
  buildLandscapePdfBlobFromCanvas,
  shareCertificateViaWhatsApp,
} from '../lib/whatsappShare';
import type { EventRegistration, SocietyEvent } from '../types';

interface CertificateModalProps {
  registration: EventRegistration | null;
  event?: SocietyEvent | null;
  onClose: () => void;
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2
): number {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);

  const clamped = lines.slice(0, maxLines);
  clamped.forEach((line, idx) => {
    ctx.fillText(line, centerX, startY + idx * lineHeight);
  });
  return startY + clamped.length * lineHeight;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({
  registration,
  event,
  onClose,
}) => {
  const { executiveSignatures, directoryAppointments, adminRoster, showToast } = useGateway();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(false);
  const [sharing, setSharing] = useState(false);

  const presidentName =
    executiveSignatures.presidentName ||
    directoryAppointments['exec-president']?.studentName ||
    adminRoster.find((a) => a.role === 'President')?.name ||
    'President, EBLITE Society';

  const supervisorName =
    executiveSignatures.supervisorName ||
    directoryAppointments['exec-supervisor']?.studentName ||
    adminRoster.find((a) => a.role === 'Supervisor')?.name ||
    'Faculty Supervisor, UAJK';

  const eventDate =
    event?.startTime?.split(' ')[0] ||
    registration?.checkedInAt?.split(' ')[0] ||
    new Date().toISOString().slice(0, 10);

  const eventVenue = event?.venue || 'University of Azad Jammu & Kashmir (UAJK)';

  useEffect(() => {
    if (!registration || !canvasRef.current) return;
    let cancelled = false;

    const renderCertificate = async () => {
      setRendering(true);
      try {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const W = 1600;
        const H = 1130;
        canvas.width = W;
        canvas.height = H;

        // 1. Luxury Royal Parchment Background
        const bgGrad = ctx.createLinearGradient(0, 0, W, H);
        bgGrad.addColorStop(0, '#FDFBF5');
        bgGrad.addColorStop(0.5, '#F9F4E6');
        bgGrad.addColorStop(1, '#F3EBD6');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W, H);

        // Subtle radial glow behind center
        const radial = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 760);
        radial.addColorStop(0, 'rgba(229, 198, 126, 0.14)');
        radial.addColorStop(1, 'rgba(5, 11, 24, 0)');
        ctx.fillStyle = radial;
        ctx.fillRect(0, 0, W, H);

        // 2. Deep Midnight Navy Outer Frame + Metallic Gold Inner Borders
        ctx.strokeStyle = '#050B18';
        ctx.lineWidth = 26;
        ctx.strokeRect(24, 24, W - 48, H - 48);

        ctx.strokeStyle = '#C59B27';
        ctx.lineWidth = 4;
        ctx.strokeRect(48, 48, W - 96, H - 96);

        ctx.strokeStyle = '#0B1F44';
        ctx.lineWidth = 2;
        ctx.strokeRect(62, 62, W - 124, H - 124);

        // Royal Corner Accents (Gold & Crimson)
        const corners: Array<[number, number, number, number]> = [
          [62, 62, 1, 1],
          [W - 62, 62, -1, 1],
          [62, H - 62, 1, -1],
          [W - 62, H - 62, -1, -1],
        ];
        corners.forEach(([cx, cy, dx, dy]) => {
          ctx.fillStyle = '#050B18';
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + dx * 68, cy);
          ctx.lineTo(cx, cy + dy * 68);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = '#D4AF37';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx + dx * 10, cy + dy * 58);
          ctx.lineTo(cx + dx * 58, cy + dy * 10);
          ctx.stroke();
        });

        // Load Logo & Signatures in parallel
        const [logoImg, presSigImg, supSigImg] = await Promise.all([
          loadImageSafe(EBLITE_LOGO_URL),
          loadImageSafe(executiveSignatures.presidentSignature),
          loadImageSafe(executiveSignatures.supervisorSignature),
        ]);
        if (cancelled) return;

        // 3. Top Header Crest & Institution Title
        const logoSize = 114;
        const logoY = 92;
        if (logoImg) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(W / 2, logoY + logoSize / 2, logoSize / 2 + 4, 0, Math.PI * 2);
          ctx.fillStyle = '#050B18';
          ctx.fill();
          ctx.lineWidth = 3.5;
          ctx.strokeStyle = '#C59B27';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(W / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(logoImg, W / 2 - logoSize / 2, logoY, logoSize, logoSize);
          ctx.restore();
        } else {
          ctx.fillStyle = '#050B18';
          ctx.beginPath();
          ctx.arc(W / 2, logoY + logoSize / 2, logoSize / 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E5C67E';
          ctx.font = '700 32px Cinzel, Georgia, serif';
          ctx.textAlign = 'center';
          ctx.fillText('EBLITE', W / 2, logoY + logoSize / 2 + 12);
        }

        ctx.textAlign = 'center';
        ctx.fillStyle = '#0B1F44';
        ctx.font = '700 22px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText(
          'UNIVERSITY OF AZAD JAMMU & KASHMIR (UAJK)',
          W / 2,
          244
        );

        ctx.fillStyle = '#8F6512';
        ctx.font = '700 18px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText(
          'EBLITE SOCIETY · ELECTRICAL & BIOMEDICAL LEADERS IN INNOVATION, TECHNOLOGY & ENGINEERING',
          W / 2,
          276
        );

        // 4. Main Royal Certificate Heading
        ctx.fillStyle = '#050B18';
        ctx.font = '700 58px Cinzel, Georgia, serif';
        ctx.fillText('CERTIFICATE OF PARTICIPATION', W / 2, 356);

        // Decorative Gold + Crimson Divider Rule
        ctx.strokeStyle = '#C59B27';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(W / 2 - 330, 382);
        ctx.lineTo(W / 2 + 330, 382);
        ctx.stroke();

        ctx.fillStyle = '#DC2626';
        ctx.beginPath();
        ctx.moveTo(W / 2, 372);
        ctx.lineTo(W / 2 + 12, 382);
        ctx.lineTo(W / 2, 392);
        ctx.lineTo(W / 2 - 12, 382);
        ctx.closePath();
        ctx.fill();

        // 5. Recipient Details
        ctx.fillStyle = '#334155';
        ctx.font = '500 24px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText('This official certificate is proudly presented to', W / 2, 444);

        ctx.fillStyle = '#050B18';
        ctx.font = '700 54px Cinzel, Georgia, serif';
        ctx.fillText(registration.studentName.toUpperCase(), W / 2, 514);

        // Gold underline beneath student name
        const nameWidth = Math.min(820, Math.max(360, ctx.measureText(registration.studentName.toUpperCase()).width + 60));
        ctx.strokeStyle = '#C59B27';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(W / 2 - nameWidth / 2, 532);
        ctx.lineTo(W / 2 + nameWidth / 2, 532);
        ctx.stroke();

        const deptFull =
          registration.department === 'BMET'
            ? 'Biomedical Engineering Technology (BMET)'
            : 'Electrical Engineering (EE)';

        ctx.fillStyle = '#0F1D3A';
        ctx.font = '600 22px "JetBrains Mono", monospace';
        ctx.fillText(
          `Roll No: ${registration.rollNumber}   ·   ${deptFull}${registration.sessionSpan ? `   ·   Session ${registration.sessionSpan}` : ''}`,
          W / 2,
          574
        );

        // 6. Event Attribution
        ctx.fillStyle = '#334155';
        ctx.font = '500 24px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText(
          'in recognition of active attendance and verified participation in',
          W / 2,
          632
        );

        ctx.fillStyle = '#0B1F44';
        ctx.font = '700 36px Inter, Plus Jakarta Sans, sans-serif';
        const afterTitleY = wrapCenteredText(
          ctx,
          registration.eventTitle,
          W / 2,
          684,
          1200,
          44,
          2
        );

        ctx.fillStyle = '#475569';
        ctx.font = '600 21px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText(
          `Date: ${eventDate}   ·   Venue: ${eventVenue}`,
          W / 2,
          afterTitleY + 14
        );

        // 7. Bottom Signature Row + Center Official Seal
        const sigLineY = 935;
        const leftX = 360;
        const rightX = W - 360;

        // Draw President Signature
        if (presSigImg) {
          const maxW = 280;
          const maxH = 92;
          const scale = Math.min(maxW / presSigImg.width, maxH / presSigImg.height, 1);
          const sw = presSigImg.width * scale;
          const sh = presSigImg.height * scale;
          ctx.drawImage(presSigImg, leftX - sw / 2, sigLineY - sh - 10, sw, sh);
        }

        // Draw Supervisor Signature
        if (supSigImg) {
          const maxW = 280;
          const maxH = 92;
          const scale = Math.min(maxW / supSigImg.width, maxH / supSigImg.height, 1);
          const sw = supSigImg.width * scale;
          const sh = supSigImg.height * scale;
          ctx.drawImage(supSigImg, rightX - sw / 2, sigLineY - sh - 10, sw, sh);
        }

        // Signature Lines
        ctx.strokeStyle = '#050B18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(leftX - 180, sigLineY);
        ctx.lineTo(leftX + 180, sigLineY);
        ctx.moveTo(rightX - 180, sigLineY);
        ctx.lineTo(rightX + 180, sigLineY);
        ctx.stroke();

        // Signatory Names & Titles
        ctx.fillStyle = '#050B18';
        ctx.font = '700 22px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText(presidentName, leftX, sigLineY + 34);
        ctx.fillText(supervisorName, rightX, sigLineY + 34);

        ctx.fillStyle = '#8F6512';
        ctx.font = '600 17px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText('PRESIDENT · EBLITE SOCIETY', leftX, sigLineY + 60);
        ctx.fillText('FACULTY SUPERVISOR · UAJK', rightX, sigLineY + 60);

        // Center Official Gold Verification Seal
        const sealY = 900;
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, sealY, 62, 0, Math.PI * 2);
        ctx.fillStyle = '#050B18';
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#C59B27';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(W / 2, sealY, 52, 0, Math.PI * 2);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#E5C67E';
        ctx.stroke();

        ctx.fillStyle = '#E5C67E';
        ctx.font = '700 14px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText('VERIFIED', W / 2, sealY - 12);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 17px Cinzel, Georgia, serif';
        ctx.fillText('EBLITE', W / 2, sealY + 10);
        ctx.fillStyle = '#E5C67E';
        ctx.font = '600 12px Inter, Plus Jakarta Sans, sans-serif';
        ctx.fillText('UAJK OFFICIAL', W / 2, sealY + 30);
        ctx.restore();

        // Footer Verification Code
        ctx.fillStyle = '#475569';
        ctx.font = '600 16px "JetBrains Mono", monospace';
        ctx.fillText(
          `Verification Code: ${registration.passCode}   ·   Checked In: ${registration.checkedInAt || eventDate}`,
          W / 2,
          1040
        );
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void renderCertificate();
    return () => {
      cancelled = true;
    };
  }, [
    registration,
    event,
    eventDate,
    eventVenue,
    presidentName,
    supervisorName,
    executiveSignatures.presidentSignature,
    executiveSignatures.supervisorSignature,
  ]);

  if (!registration) return null;

  const safeFileBase = `EBLITE-Certificate-${registration.rollNumber.replace(/[^a-zA-Z0-9-]/g, '')}-${registration.passCode}`;

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFileBase}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('High-resolution E-Certificate (PNG) downloaded.', 'success');
    }, 'image/png');
  };

  const handleDownloadPdf = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const pdfBlob = buildLandscapePdfBlobFromCanvas(canvas);
      const url = URL.createObjectURL(pdfBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeFileBase}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      showToast('Printable E-Certificate (PDF) downloaded.', 'success');
    } catch {
      showToast('Could not generate PDF. Try downloading the high-res PNG instead.', 'error');
    }
  };

  const handleShareWhatsApp = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSharing(true);
    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!blob) {
        showToast('Could not prepare certificate image for sharing.', 'error');
        return;
      }
      const mode = await shareCertificateViaWhatsApp(
        blob,
        `${safeFileBase}.png`,
        registration,
        eventDate
      );
      if (mode === 'fallback') {
        showToast('Certificate PNG downloaded & WhatsApp share opened.', 'success');
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-4xl rounded-3xl bg-white dark:bg-[#0A1326] border border-[#E5C67E]/45 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-4 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/12">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/18 border border-[#E5C67E]/40 text-[#9A6B16] dark:text-[#E5C67E] flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
                Verified Attendance · Official E-Certificate
              </p>
              <h3 className="text-base sm:text-lg font-bold text-[#050B18] dark:text-white truncate">
                {registration.eventTitle}
              </h3>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close certificate"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* High-Resolution Certificate Canvas Preview */}
        <div className="p-4 sm:p-6 bg-slate-100/80 dark:bg-[#050B18]/85">
          <div className="relative rounded-2xl overflow-hidden shadow-xl border border-[#C59B27]/45 bg-[#FDFBF5]">
            <canvas
              ref={canvasRef}
              className="w-full h-auto block"
            />
            {rendering && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#050B18]/40 backdrop-blur-xs">
                <span className="rounded-xl bg-[#050B18] text-white px-4 py-2 text-sm font-semibold">
                  Rendering Royal E-Certificate...
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Action Bar: PNG, PDF, and One-Tap WhatsApp Share */}
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-white/12">
          <p className="text-xs font-mono text-slate-700 dark:text-[#E2E8F0]">
            Code: <strong className="text-[#050B18] dark:text-[#E5C67E]">{registration.passCode}</strong>
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={rendering}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={rendering}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#E5C67E] px-4 text-sm font-bold text-[#050B18] hover:bg-[#D4AF37] disabled:opacity-50"
            >
              <FileText className="w-4 h-4" />
              Download PDF
            </button>

            <button
              type="button"
              onClick={() => void handleShareWhatsApp()}
              disabled={rendering || sharing}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#15803D] px-4 text-sm font-bold text-white hover:bg-[#166534] disabled:opacity-50 transition-colors"
            >
              <Share2 className="w-4 h-4" />
              {sharing ? 'Preparing...' : 'Share on WhatsApp'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
