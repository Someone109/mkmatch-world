'use client';

import { useRef, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import MobileMenu, { MobileMenuRef } from './mobileMenu';

export default function MobileMenuToggle() {
  const mobileMenuRef = useRef<MobileMenuRef>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true); // ensures portal only runs on client
  }, []);

  const handleMobileMenuClick = () => {
    mobileMenuRef.current?.toggleMenu();
  };

  return (
    <>
      {mounted &&
        createPortal(
          <MobileMenu ref={mobileMenuRef} />,
          document.getElementById('menu-root')!
        )}

      <button
        onClick={handleMobileMenuClick}
        className='p-2 rounded-md hover:bg-white/40 transition-colors cursor-pointer'
        aria-label='Open menu'
      >
        <div className='w-6 h-6 flex flex-col justify-center space-y-1'>
          <span className='block w-full h-0.5 bg-gray-700'></span>
          <span className='block w-full h-0.5 bg-gray-700'></span>
          <span className='block w-full h-0.5 bg-gray-700'></span>
        </div>
      </button>
    </>
  );
}
