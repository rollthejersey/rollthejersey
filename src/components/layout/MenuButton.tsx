import React, { useState, useRef, useCallback } from 'react';
import { DotLottieReact } from '@lottiefiles/dotlottie-react';

interface MenuButtonProps {
  onClick: () => void;
  className?: string;
}

const MenuButton = ({ onClick, className = '' }: MenuButtonProps) => {
  const [hovered, setHovered] = useState(false);

  return (
    <button 
      onClick={onClick} 
      aria-label="Menu"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`p-2 -ml-2 relative overflow-hidden before:absolute before:inset-0 before:bg-secondary before:origin-left before:scale-x-0 hover:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)] transition-colors ${className}`}
    >
      <div className="relative z-10 w-6 h-6 flex items-center justify-center">
        {hovered ? (
          <DotLottieReact
            src="https://lottie.host/bab025ed-b2a5-4aae-b2b1-29d788ac0b61/fB0zO69zjU.lottie"
            loop
            autoplay
            style={{ width: 28, height: 28 }}
          />
        ) : (
          <div className="flex flex-col gap-[5px]">
            <span className="block w-6 h-[2px] bg-foreground" />
            <span className="block w-6 h-[2px] bg-foreground" />
            <span className="block w-6 h-[2px] bg-foreground" />
          </div>
        )}
      </div>
    </button>
  );
};

export default MenuButton;
