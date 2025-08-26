'use client';
import { slide as Menu } from 'react-burger-menu';
import Link from 'next/link';
import MarioButton from './marioButton';
import { forwardRef, useImperativeHandle, useState } from 'react';

export type MobileMenuRef = {
  toggleMenu: () => void;
  openMenu: () => void;
  closeMenu: () => void;
};

const MobileMenu = forwardRef((props, ref) => {
  const [isOpen, setIsOpen] = useState(false);

  useImperativeHandle(ref, () => ({
    toggleMenu: () => setIsOpen(!isOpen),
    openMenu: () => setIsOpen(true),
    closeMenu: () => setIsOpen(false),
  }));

  const styles = {
    bmBurgerButton: {
      display: 'none', // Hide the default burger button
    },
    bmBurgerBars: {
      background: '#374151',
    },
    bmBurgerBarsHover: {
      background: '#dc2626',
    },
    bmCrossButton: {
      height: '24px',
      width: '24px',
    },
    bmCross: {
      background: '#d1d5db',
    },
    bmMenuWrap: {
      position: 'fixed',
      height: '100%',
      top: '0',
      left: '0',
      zIndex: '9999',
    },
    bmMenu: {
      background: 'rgba(255, 255, 255, 0.6)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      border: '1px solid rgba(255, 255, 255, 0.2)',
    },
    bmMorphShape: {
      fill: 'rgba(255, 255, 255, 0.6)',
    },
    bmItemList: {
      padding: '0',
    },
    bmItem: {
      display: 'block',
    },
    bmOverlay: {
      background: 'rgba(0, 0, 0, 0.3)',
      top: '0',
      left: '0',
      zIndex: '9998',
    },
  };

  return (
    <Menu
      styles={styles}
      isOpen={isOpen}
      onStateChange={(state) => setIsOpen(state.isOpen)}
      customBurgerIcon={false} // This hides the default burger icon
    >
      <div className='pt-10 px-6 space-y-2'>
        <Link
          href='/'
          className='block text-gray-800 hover:text-gray-900 py-3 px-0 border-b border-gray-400/40 transition-colors duration-300 text-lg font-medium'
          onClick={() => setIsOpen(false)} // Close menu when link is clicked
        >
          <MarioButton linkButton>Home</MarioButton>
        </Link>
        <div className='block text-gray-800 py-3 px-0 border-b border-gray-400/40 text-lg'>
          <Link
            href='/join'
            className='text-gray-800 hover:text-gray-900 block text-lg font-medium'
            onClick={() => setIsOpen(false)}
          >
            <MarioButton linkButton>Join Game</MarioButton>
          </Link>
          <Link
            href='/join/casual'
            className='text-gray-800 hover:text-gray-900 block text-lg font-medium'
            onClick={() => setIsOpen(false)}
          >
            <MarioButton linkButton>Casual</MarioButton>
          </Link>
          <Link
            href='/join/ranked'
            className='text-gray-800 hover:text-gray-900 block text-lg font-medium'
            onClick={() => setIsOpen(false)}
          >
            <MarioButton linkButton>Ranked</MarioButton>
          </Link>
        </div>
        <Link
          href='/leaderboard'
          className='block text-gray-800 hover:text-gray-900 py-3 px-0 border-b border-gray-400/40 transition-colors duration-300 text-lg font-medium'
          onClick={() => setIsOpen(false)}
        >
          <MarioButton linkButton>Leaderboard</MarioButton>
        </Link>
        <Link
          href='/about'
          className='block text-gray-800 hover:text-gray-900 py-3 px-0 border-b border-gray-400/40 transition-colors duration-300 text-lg font-medium'
          onClick={() => setIsOpen(false)}
        >
          <MarioButton linkButton>About</MarioButton>
        </Link>
      </div>
    </Menu>
  );
});

MobileMenu.displayName = 'MobileMenu';

export default MobileMenu;
