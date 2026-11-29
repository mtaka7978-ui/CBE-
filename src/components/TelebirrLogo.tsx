import React from 'react';

interface TelebirrLogoProps {
  size?: number;
  showWordmark?: boolean;
  lightText?: boolean;
  className?: string;
}

export const EthioTelecomLogo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
    <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-hidden="true" className="shrink-0">
      <circle cx="18" cy="18" r="14" stroke="#8DC63F" strokeWidth="2.8" strokeDasharray="34 12" />
      <path d="M10.5 11.5C15.5 7 23 7.5 27 12" stroke="#F59E0B" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M26 24.5C21.5 29 14 28.5 10 24" stroke="#0072BC" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M8 18c4.5-3.5 15.5-3.5 20 0" stroke="#EF4444" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="18" cy="18" r="2.6" fill="#0072BC" />
    </svg>
    <div className="leading-[0.95] text-left">
      <div className="text-[11px] font-bold tracking-tight text-[#8DC63F]">ethio telecom</div>
      <div className="text-[9px] font-semibold text-[#5E9C28]">ኢትዮ ቴሌኮም</div>
    </div>
  </div>
);

export const TelebirrLogo: React.FC<TelebirrLogoProps> = ({
  size = 34,
  showWordmark = true,
  lightText = false,
  className = '',
}) => {
  return (
    <div className={`inline-flex items-center gap-1.5 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M19 9v18.5c0 4.8 3.6 8.3 8.4 8.3 4.3 0 7.6-2.9 7.6-6.9 0-3.8-2.9-6.6-6.9-6.6-2.8 0-5.1 1.4-6.3 3.4"
          stroke={lightText ? '#FFFFFF' : '#0072BC'}
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M11 17.5h18"
          stroke={lightText ? '#FFFFFF' : '#0072BC'}
          strokeWidth="4.4"
          strokeLinecap="round"
        />
        <circle cx="33.5" cy="12" r="3" fill="#8DC63F" />
      </svg>

      {showWordmark && (
        <div className="leading-[0.92]">
          <div className={`text-[11px] font-extrabold tracking-tight ${lightText ? 'text-white' : 'text-[#0072BC]'}`}>
            ቴሌብር
          </div>
          <div className="text-[12px] font-extrabold tracking-tight">
            <span className={lightText ? 'text-[#FFE066]' : 'text-[#F59E0B]'}>tele</span>
            <span className={lightText ? 'text-[#B9F266]' : 'text-[#0072BC]'}>birr</span>
          </div>
        </div>
      )}
    </div>
  );
};
