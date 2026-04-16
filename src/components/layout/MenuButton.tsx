import React from 'react';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';

interface MenuButtonProps {
  onClick: () => void;
  className?: string;
}

const MenuButton = ({ onClick, className = '' }: MenuButtonProps) => {
  return (
    <button 
      onClick={onClick} 
      aria-label="Menu"
      className={`p-2 -ml-2 hover:bg-secondary/50 transition-colors ${className}`}
    >
      <DotLottieReact
        src="https://lottie.host/bab025ed-b2a5-4aae-b2b1-29d788ac0b61/fB0zO69zjU.lottie"
        loop
        autoplay
        style={{ width: 24, height: 24 }}
      />
    </button>
  );
};

export default MenuButton;