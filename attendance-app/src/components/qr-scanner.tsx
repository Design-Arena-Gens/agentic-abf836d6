"use client";

import { useEffect, useRef, useState } from "react";

type Html5QrcodeScannerInstance = {
  render: (onScanSuccess: (decodedText: string) => void, onScanError: (errorMessage: string) => void) => void;
  clear: () => Promise<void>;
};

type QrScannerProps = {
  onScan: (value: string) => void;
  onError?: (error: unknown) => void;
  paused?: boolean;
};

export function QrScanner({ onScan, onError, paused }: QrScannerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [scannerId] = useState(() => `qr-reader-${Math.random().toString(36).slice(2)}`);

  useEffect(() => {
    let scanner: Html5QrcodeScannerInstance | null = null;

    const setupScanner = async () => {
      if (!containerRef.current || paused) return;

      try {
        const { Html5QrcodeScanner } = await import("html5-qrcode");

        const instance: Html5QrcodeScannerInstance = new Html5QrcodeScanner(
          scannerId,
          {
            qrbox: { width: 250, height: 250 },
            fps: 10,
            aspectRatio: 1,
          },
          false
        );

        scanner = instance;

        instance.render(
          (decodedText: string) => {
            onScan(decodedText);
            if (scanner) {
              scanner.clear().catch(() => undefined);
            }
          },
          (errorMessage: string) => {
            if (errorMessage?.toLowerCase().includes("not found")) return;
            onError?.(errorMessage);
          }
        );
      } catch (error) {
        onError?.(error);
      }
    };

    if (typeof window !== "undefined") {
      setupScanner();
    }

    return () => {
      if (scanner) {
        scanner.clear().catch(() => undefined);
      }
    };
  }, [onScan, onError, paused, scannerId]);

  return <div id={scannerId} ref={containerRef} className="h-64 w-full overflow-hidden rounded-xl border border-dashed border-slate-300" />;
}
