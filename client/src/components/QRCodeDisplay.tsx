import React, { useState } from 'react';

interface QRCodeDisplayProps {
  value: string;
  size?: number;
  className?: string;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  value,
  size = 200,
  className = ''
}) => {
  const [copied, setCopied] = useState(false);

  // High quality QR generation URL
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size * 2}x${size * 2}&data=${encodeURIComponent(
    value
  )}&margin=10`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className={`flex flex-col items-center group relative ${className}`}>
      <div 
        className="p-3 bg-white rounded-2xl shadow-md border border-slate-200 transition-all hover:scale-105 duration-200 cursor-pointer"
        onClick={copyToClipboard}
        title="Click to copy QR token payload"
      >
        <img
          src={qrUrl}
          alt={`QR Code for ${value}`}
          width={size}
          height={size}
          className="rounded-lg object-contain"
          loading="lazy"
        />
      </div>
      <span className="mt-2 text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded cursor-pointer hover:bg-slate-200 transition">
        {copied ? '✅ Token Copied!' : value.length > 24 ? value.slice(0, 10) + '...' + value.slice(-6) : value}
      </span>
    </div>
  );
};
