import React, { useState } from 'react';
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
      className={`p-2 -ml-2 transition-colors ${className}`}
    >
      <div className="w-6 h-6 flex items-center justify-center">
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
