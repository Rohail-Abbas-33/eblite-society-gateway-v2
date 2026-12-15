import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, KeyRound, ScanLine, ShieldAlert, X } from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import type { EventRegistration } from '../types';

interface Props {
  open: boolean;
  onClose: () => void;
}

export const QRScannerModal: React.FC<Props> = ({ open, onClose }) => {
  const { isAdmin, userRole, validateAndCheckInPass, allRegistrations } = useGateway();
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [result, setResult] = useState<{
    ok: boolean;
    message: string;
    registration?: EventRegistration;
  } | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const readerId = 'eblite-admin-qr-reader';

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        scannerRef.current.clear();
      } catch {
        // Ignore cleanup errors
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    if (!open) {
      void stopCamera();
      setResult(null);
      setCameraError('');
    }
    return () => {
      void stopCamera();
    };
  }, [open]);

  if (!open) return null;

  if (!isAdmin) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
        <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#0B162E] border border-slate-200 dark:border-[#E11D48]/45 p-6 space-y-4 shadow-2xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[#E11D48] dark:text-[#FB7185]">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="font-display text-base font-bold">Executive Access Only</h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-sm text-slate-700 dark:text-[#CBD5E1]">
            The VIP QR Attendance Scanner is restricted exclusively to the President, Vice President, and Supervisor.
          </p>
        </div>
      </div>
    );
  }

  const handleDecodeText = async (decodedText: string) => {
    let extractedCode = decodedText.trim();
    try {
      const parsed = JSON.parse(decodedText) as { passCode?: string };
      if (parsed?.passCode) extractedCode = parsed.passCode;
    } catch {
      // Raw pass code string
    }
    setVerifying(true);
    try {
      const res = await validateAndCheckInPass(extractedCode);
      setResult(res);
    } catch {
      setResult({
        ok: false,
        message: 'Verification failed due to a network or permission issue. Please try again.',
      });
    } finally {
      setVerifying(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setResult(null);
    try {
      const html5Qr = new Html5Qrcode(readerId);
      scannerRef.current = html5Qr;
      setCameraActive(true);
      await html5Qr.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        (decodedText) => {
          void stopCamera();
          void handleDecodeText(decodedText);
        },
        () => {
          // Ignore per-frame scan misses
        }
      );
    } catch {
      setCameraActive(false);
      setCameraError(
        'Camera access unavailable or denied in this browser. Use manual pass code validation below.'
      );
    }
  };

  const handleManualVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await handleDecodeText(manualCode);
  };

  const checkedInCount = allRegistrations.filter((r) => r.checkedIn).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white/95 dark:bg-[#071022]/95 backdrop-blur-2xl border border-slate-200 dark:border-[#E5C67E]/30 p-5 sm:p-6 shadow-2xl space-y-5 my-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E]">
              Executive Gate Verification · {userRole}
            </p>
            <h3 className="font-display text-lg font-bold text-[#050B18] dark:text-white">
              VIP QR Pass Scanner
            </h3>
          </div>
          <button
            type="button"
            aria-label="Close QR scanner"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="rounded-2xl overflow-hidden bg-[#050B18] border border-white/15">
          <div id={readerId} className={cameraActive ? 'w-full min-h-[260px]' : 'hidden'} />
          {!cameraActive && (
            <div className="p-6 text-center space-y-3">
              <div className="mx-auto w-12 h-12 rounded-2xl bg-[#E5C67E]/15 text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center">
                <ScanLine className="w-6 h-6" />
              </div>
              <p className="text-sm text-[#CBD5E1]">
                Scan a student&apos;s VIP Event QR Pass to validate registration and record live attendance.
              </p>
              <button
                type="button"
                onClick={startCamera}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#050B18] hover:opacity-90 transition-opacity shadow-sm"
              >
                <Camera className="w-4 h-4" />
                Launch Camera Scanner
              </button>
              {cameraError && (
                <p className="text-xs text-[#E5C67E] pt-1">{cameraError}</p>
              )}
            </div>
          )}
          {cameraActive && (
            <div className="p-3 bg-[#0B1528] flex justify-end">
              <button
                type="button"
                onClick={() => void stopCamera()}
                className="min-h-[40px] rounded-lg bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20"
              >
                Stop Camera
              </button>
            </div>
          )}
        </div>

        {/* Manual Pass Verification */}
        <form onSubmit={handleManualVerify} className="space-y-2">
          <label
            htmlFor="manual-pass-code"
            className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]"
          >
            Or Validate by Pass Code
          </label>
          <div className="flex gap-2">
            <input
              id="manual-pass-code"
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value.toUpperCase())}
              placeholder="EBL-EVTSEM-24EE31-XXXX"
              className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E5C67E]/50"
            />
            <button
              type="submit"
              disabled={verifying || !manualCode.trim()}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white px-4 text-sm font-semibold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <KeyRound className="w-4 h-4 text-[#E5C67E] dark:text-[#050B18]" />
              Verify
            </button>
          </div>
        </form>

        {/* Scan Result */}
        {result && (
          <div
            className={`rounded-2xl p-4 border text-sm space-y-1.5 ${
              result.ok
                ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'bg-[#E11D48]/12 border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185]'
            }`}
          >
            <div className="flex items-center gap-2 font-semibold">
              {result.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <ShieldAlert className="w-4 h-4 shrink-0" />
              )}
              <span>{result.message}</span>
            </div>
            {result.registration && (
              <p className="text-xs opacity-90 font-mono">
                {result.registration.eventTitle} · {result.registration.department} · Session{' '}
                {result.registration.sessionSpan}
              </p>
            )}
          </div>
        )}

        {/* Recent Attendance Ledger */}
        <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#CBD5E1]">
            <span className="font-semibold">Live Attendance Roster</span>
            <span className="font-mono font-bold tabular-nums text-[#9A7426] dark:text-[#E5C67E]">
              {checkedInCount} / {allRegistrations.length} Checked In
            </span>
          </div>
          {allRegistrations.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-[#CBD5E1] py-2">
              No cloud registrations recorded yet.
            </p>
          ) : (
            <div className="max-h-40 overflow-y-auto divide-y divide-slate-200 dark:divide-white/10">
              {allRegistrations.slice(0, 12).map((reg) => (
                <div
                  key={reg.id}
                  className="py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[#050B18] dark:text-white truncate">
                      {reg.studentName} ·{' '}
                      <span className="font-mono text-[#9A7426] dark:text-[#E5C67E]">
                        {reg.rollNumber}
                      </span>
                    </p>
                    <p className="text-slate-600 dark:text-[#CBD5E1] truncate">
                      {reg.eventTitle} · <span className="font-mono">{reg.passCode}</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={reg.checkedIn}
                    onClick={() => void handleDecodeText(reg.passCode)}
                    className={`min-h-[32px] px-2.5 rounded-lg font-semibold whitespace-nowrap shrink-0 ${
                      reg.checkedIn
                        ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/15'
                        : 'bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] hover:opacity-90'
                    }`}
                  >
                    {reg.checkedIn ? 'Checked In' : 'Check In'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
