import React from 'react';

export function MindTraceMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      {/* Front turning left page */}
      <path d="M15 22.8C13.2 21.6 10.6 21 8.5 21V5.2C11.4 5.4 13.7 6.8 15 9.2V22.8Z" />
      {/* Middle stacked page layer */}
      <path d="M12.2 24.4C10.5 23.7 8.4 23.4 6 23.4V7.8H7.5V22.1C9.4 22.1 11 22.4 12.2 23V24.4Z" />
      {/* Solid right page */}
      <path d="M17 9.8C18.8 8.7 21.1 8.3 23.5 8.5V22.4C21.1 22.2 18.8 22.7 17 23.8V9.8Z" />
      {/* Outer book cover & curved bottom spine */}
      <path d="M25 10.5V24.4C21.8 24.4 18.9 25.2 17.2 26.8H14.8C13.1 25.2 10.2 24.4 7 24.4H3.5V10.2H5.3V22.7H7.2C10.4 22.7 13.3 23.4 15.3 24.9H16.7C18.7 23.4 21.6 22.7 24.8 22.7H26.7V10.5H25Z" />
    </svg>
  );
}