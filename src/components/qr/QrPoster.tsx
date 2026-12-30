import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Printer, Download, Link2, CheckCircle2 } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandMark } from '../common/BrandMark';
import { COMPLIANCE_DISCLAIMER } from '../../lib/constants';
import { normalizeHexColor } from '../../lib/storeHelpers';

export function QrPoster() {
  const { store } = useStore();
  const { profile, licence, pharmacist } = store;

  const defaultUrl =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://example-pharmacy.web.app';

  const [targetUrl, setTargetUrl] = useState<string>(defaultUrl);
  const [paperSize, setPaperSize] = useState<'A4' | 'A5'>('A4');
  const [showLicence, setShowLicence] = useState<boolean>(true);
  const [showPharmacist, setShowPharmacist] = useState<boolean>(true);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [qrError, setQrError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const urlToEncode = targetUrl.trim() || defaultUrl;
    const accent = normalizeHexColor(profile.themeColor);

    QRCode.toDataURL(urlToEncode, {
      errorCorrectionLevel: 'H',
      margin: 2,
      width: 640,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((dataUrl) => {
        if (active) {
          setQrDataUrl(dataUrl);
          setQrError(null);
        }
      })
      .catch(() => {
        if (active) {
          setQrError(`Could not generate QR code for "${urlToEncode}" (theme ${accent}).`);
        }
      });

    return () => {
      active = false;
    };
  }, [targetUrl, defaultUrl, profile.themeColor]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    const slug = (profile.name || 'pharmacy').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    a.download = `${slug}-qr-code.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(targetUrl.trim() || defaultUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable on insecure HTTP origins
    }
  };

  const posterWidthClass =
    paperSize === 'A5' ? 'max-w-[148mm] p-5 sm:p-8' : 'max-w-[210mm] p-5 sm:p-12';
  const qrSizeClass = paperSize === 'A5' ? 'h-52 w-52 sm:h-64 sm:w-64' : 'h-56 w-56 sm:h-80 sm:w-80';

  return (
    <div className="space-y-6">
      {/* Dynamic @page size for clean A4 / A5 printing */}
      <style>{`@media print { @page { size: ${paperSize} portrait; margin: 8mm; } }`}</style>

      {/* Controls Bar */}
      <section className="no-print rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1 space-y-3">
            <div>
              <h1 className="text-xl font-bold text-slate-900">Counter QR Code Poster</h1>
              <p className="mt-1 text-sm text-slate-600">
                Print and display this poster at your pharmacy counter so customers and inspectors can scan to view
                drug licence details, pharmacist credentials, and weekly medicine stock.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="sm:col-span-2">
                <label htmlFor="qr-url-input" className="block text-xs font-semibold text-slate-700">
                  Website URL encoded in QR
                </label>
                <div className="mt-1 flex gap-2">
                  <input
                    id="qr-url-input"
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    placeholder="https://your-pharmacy.web.app"
                    className="min-w-0 flex-1 rounded-xl border border-slate-300 px-3 py-2 text-base text-slate-900 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleCopyUrl}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copied ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-slate-700">Paper Size</span>
                <div className="mt-1 flex rounded-xl border border-slate-300 bg-slate-50 p-1">
                  {(['A4', 'A5'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setPaperSize(size)}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition ${
                        paperSize === size
                          ? 'bg-brand text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1 text-xs font-medium text-slate-700">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showLicence}
                  onChange={(e) => setShowLicence(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                Show drug licence numbers
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showPharmacist}
                  onChange={(e) => setShowPharmacist(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                />
                Show pharmacist name &amp; reg. no.
              </label>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!qrDataUrl}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Download QR PNG
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="btn-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-5 text-sm font-semibold shadow-xs"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Print {paperSize} Poster
            </button>
          </div>
        </div>
      </section>

      {/* Printable Poster Preview */}
      <div className="flex justify-center">
        <article
          className={`print-reset mx-auto w-full rounded-3xl border-4 border-brand bg-white text-center shadow-lg ${posterWidthClass}`}
        >
          {/* Poster Top Header */}
          <div className="flex flex-col items-center">
            <BrandMark logoUrl={profile.logoUrl} storeName={profile.name} size="lg" />
            <h2 className={`mt-4 font-extrabold tracking-tight text-slate-900 ${paperSize === 'A5' ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
              {profile.name}
            </h2>
            {profile.address && (
              <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-600 sm:text-sm">
                {profile.address}
              </p>
            )}
          </div>

          {/* Scan Callout */}
          <div className="mt-6 rounded-2xl bg-brand-soft px-4 py-3 border border-brand-soft">
            <p className="text-brand text-sm font-extrabold tracking-wide uppercase sm:text-base">
              Scan to View Pharmacy Information
            </p>
            <p className="mt-1 text-xs font-medium text-slate-700 sm:text-sm">
              Drug Licence Details • Pharmacist Credentials • Weekly Medicine Stock
            </p>
          </div>

          {/* Big QR Code */}
          <div className="my-6 flex flex-col items-center">
            {qrError ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {qrError}
              </p>
            ) : qrDataUrl ? (
              <div className="inline-flex rounded-2xl border-2 border-slate-200 bg-white p-3 shadow-xs">
                <img
                  src={qrDataUrl}
                  alt={`QR code linking to ${targetUrl || defaultUrl}`}
                  className={`${qrSizeClass} object-contain`}
                />
              </div>
            ) : (
              <div className={`${qrSizeClass} animate-pulse rounded-2xl bg-slate-100`} />
            )}

            <p className="mt-4 break-all rounded-lg bg-slate-100 px-3 py-1.5 font-mono text-xs font-semibold text-slate-800 sm:text-sm">
              {targetUrl.trim() || defaultUrl}
            </p>
          </div>

          {/* Compliance Details Grid */}
          {(showLicence || showPharmacist) && (
            <div className="grid gap-3 border-t border-slate-200 pt-5 text-left text-xs sm:grid-cols-2 sm:text-sm">
              {showLicence && (licence.form20 || licence.form21) && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    Drug Licence Numbers
                  </p>
                  {licence.form20 && (
                    <p className="mt-1 font-semibold text-slate-900">Form 20: {licence.form20}</p>
                  )}
                  {licence.form21 && (
                    <p className="font-semibold text-slate-900">Form 21: {licence.form21}</p>
                  )}
                </div>
              )}

              {showPharmacist && pharmacist.name && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                    Registered Pharmacist
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">{pharmacist.name}</p>
                  {pharmacist.registrationNumber && (
                    <p className="text-slate-700">Reg. No.: {pharmacist.registrationNumber}</p>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Contact Phone & Disclaimer */}
          <div className="mt-5 space-y-2 border-t border-slate-200 pt-4">
            {profile.phone && (
              <p className="text-sm font-bold text-slate-900">Store Phone: {profile.phone}</p>
            )}
            <p className="text-[11px] leading-relaxed text-slate-500">{COMPLIANCE_DISCLAIMER}</p>
          </div>
        </article>
      </div>
    </div>
  );
}
