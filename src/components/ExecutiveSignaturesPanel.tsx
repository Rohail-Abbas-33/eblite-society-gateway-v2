import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eraser,
  ImagePlus,
  PenTool,
  Save,
  Trash2,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { compressSignatureImage } from '../lib/whatsappShare';

interface SingleSignatureEditorProps {
  roleLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  signatoryName: string;
  onNameChange: (val: string) => void;
  signatureData: string;
  onSignatureChange: (dataUrl: string) => void;
  onError: (msg: string) => void;
}

const SingleSignatureEditor: React.FC<SingleSignatureEditorProps> = ({
  roleLabel,
  nameLabel,
  namePlaceholder,
  signatoryName,
  onNameChange,
  signatureData,
  onSignatureChange,
  onError,
}) => {
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [uploading, setUploading] = useState(false);
  const [hasInk, setHasInk] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getCanvasPoint(e);
    lastPointRef.current = pt;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#050B18';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
      setHasInk(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    const prev = lastPointRef.current;
    if (!canvas || !prev) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCanvasPoint(e);
    ctx.strokeStyle = '#050B18';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
    setHasInk(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  const clearPad = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasInk(false);
  };

  const applyDrawnSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasInk) {
      onError('Draw a signature on the pad first before applying.');
      return;
    }
    const pngDataUrl = canvas.toDataURL('image/png');
    if (pngDataUrl.length > 175000) {
      onError('Drawn signature is too complex. Clear and try a simpler stroke.');
      return;
    }
    onSignatureChange(pngDataUrl);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const compressed = await compressSignatureImage(file);
      onSignatureChange(compressed);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not process signature image.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/14 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E]">{roleLabel}</p>
          <p className="text-sm font-bold text-[#050B18] dark:text-white mt-0.5">
            Certificate Signatory &amp; Signature
          </p>
        </div>
        {signatureData && (
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 px-2.5 py-1 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Ready
          </span>
        )}
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1.5">
          {nameLabel}
        </label>
        <input
          type="text"
          maxLength={100}
          value={signatoryName}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={namePlaceholder}
          className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#0F1D3A]/80 border border-slate-300 dark:border-white/18 px-3.5 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
        />
      </div>

      {/* Live Saved/Staged Signature Preview */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-[#E2E8F0]">
            Active Signature Preview
          </span>
          {signatureData && (
            <button
              type="button"
              onClick={() => onSignatureChange('')}
              className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#E11D48] dark:text-[#FB7185] hover:underline"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Remove
            </button>
          )}
        </div>
        <div className="h-24 w-full rounded-xl bg-[#FDFBF7] border border-slate-300 dark:border-[#E5C67E]/35 flex items-center justify-center p-2 overflow-hidden">
          {signatureData ? (
            <img
              src={signatureData}
              alt={`${roleLabel} signature preview`}
              className="max-h-20 max-w-full object-contain"
            />
          ) : (
            <p className="text-xs font-medium text-slate-500">
              No signature saved yet — draw or upload below
            </p>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/12">
        <button
          type="button"
          onClick={() => setMode('draw')}
          className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
            mode === 'draw'
              ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18]'
              : 'text-slate-700 dark:text-[#E2E8F0]'
          }`}
        >
          <PenTool className="w-3.5 h-3.5" />
          Draw Pad
        </button>
        <button
          type="button"
          onClick={() => setMode('upload')}
          className={`flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
            mode === 'upload'
              ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18]'
              : 'text-slate-700 dark:text-[#E2E8F0]'
          }`}
        >
          <ImagePlus className="w-3.5 h-3.5" />
          Upload PNG/JPG
        </button>
      </div>

      {mode === 'draw' ? (
        <div className="space-y-2.5">
          <div className="rounded-xl overflow-hidden border-2 border-dashed border-slate-300 dark:border-[#E5C67E]/45 bg-[#FDFBF7]">
            <canvas
              ref={canvasRef}
              width={560}
              height={180}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="w-full h-36 cursor-crosshair touch-none block"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={clearPad}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-slate-300 dark:border-white/18 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <Eraser className="w-3.5 h-3.5" />
              Clear Pad
            </button>
            <button
              type="button"
              disabled={!hasInk}
              onClick={applyDrawnSignature}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-xs font-bold hover:opacity-90 disabled:opacity-45"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Apply Drawn Signature
            </button>
          </div>
        </div>
      ) : (
        <label className="min-h-[108px] w-full flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 dark:border-[#E5C67E]/45 bg-slate-50 dark:bg-[#0F1D3A]/45 p-4 text-center cursor-pointer hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
          <ImagePlus className="w-6 h-6 text-[#9A6B16] dark:text-[#E5C67E]" />
          <span className="text-xs font-semibold text-[#050B18] dark:text-white">
            {uploading ? 'Optimizing signature image...' : 'Tap to upload PNG or JPG signature'}
          </span>
          <span className="text-[13px] text-slate-600 dark:text-[#E2E8F0]">
            Transparent PNG recommended · Auto-compressed for certificates
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => void handleFileUpload(e)}
            className="hidden"
          />
        </label>
      )}
    </div>
  );
};

export const ExecutiveSignaturesPanel: React.FC = () => {
  const {
    isAdmin,
    isSuperAdmin,
    userRole,
    executiveSignatures,
    directoryAppointments,
    adminRoster,
    saveExecutiveSignaturesAdmin,
    showToast,
  } = useGateway();

  const defaultPresidentName =
    executiveSignatures.presidentName ||
    directoryAppointments['exec-president']?.studentName ||
    adminRoster.find((a) => a.role === 'President')?.name ||
    '';

  const defaultSupervisorName =
    executiveSignatures.supervisorName ||
    directoryAppointments['exec-supervisor']?.studentName ||
    adminRoster.find((a) => a.role === 'Supervisor')?.name ||
    '';

  const [presidentName, setPresidentName] = useState(defaultPresidentName);
  const [presidentSignature, setPresidentSignature] = useState(
    executiveSignatures.presidentSignature || ''
  );
  const [supervisorName, setSupervisorName] = useState(defaultSupervisorName);
  const [supervisorSignature, setSupervisorSignature] = useState(
    executiveSignatures.supervisorSignature || ''
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setPresidentName(
      executiveSignatures.presidentName ||
        directoryAppointments['exec-president']?.studentName ||
        adminRoster.find((a) => a.role === 'President')?.name ||
        ''
    );
    setPresidentSignature(executiveSignatures.presidentSignature || '');
    setSupervisorName(
      executiveSignatures.supervisorName ||
        directoryAppointments['exec-supervisor']?.studentName ||
        adminRoster.find((a) => a.role === 'Supervisor')?.name ||
        ''
    );
    setSupervisorSignature(executiveSignatures.supervisorSignature || '');
  }, [executiveSignatures, directoryAppointments, adminRoster]);

  if (!isAdmin) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveExecutiveSignaturesAdmin({
        presidentName,
        presidentSignature,
        supervisorName,
        supervisorSignature,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="glass-executive rounded-3xl p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center shrink-0">
            <PenTool className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
              Executive Signatures ({isSuperAdmin ? 'Super Admin' : userRole})
            </h2>
            <p className="text-xs text-slate-700 dark:text-[#E2E8F0] mt-0.5">
              Draw or upload official President and Faculty Supervisor signatures. Saved signatures appear automatically on all checked-in student E-Certificates.
            </p>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-5 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving Signatures...' : 'Save Executive Signatures'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <SingleSignatureEditor
          roleLabel="President · EBLITE Society"
          nameLabel="President Full Name (Printed on Certificate)"
          namePlaceholder="e.g., Full Name of Appointed President"
          signatoryName={presidentName}
          onNameChange={setPresidentName}
          signatureData={presidentSignature}
          onSignatureChange={setPresidentSignature}
          onError={(msg) => showToast(msg, 'error')}
        />
        <SingleSignatureEditor
          roleLabel="Faculty Supervisor · UAJK"
          nameLabel="Faculty Supervisor Name (Printed on Certificate)"
          namePlaceholder="e.g., Engr. Dr. Faculty Supervisor"
          signatoryName={supervisorName}
          onNameChange={setSupervisorName}
          signatureData={supervisorSignature}
          onSignatureChange={setSupervisorSignature}
          onError={(msg) => showToast(msg, 'error')}
        />
      </div>
    </form>
  );
};
