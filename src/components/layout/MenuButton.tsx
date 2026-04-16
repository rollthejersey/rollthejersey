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
      className={`p-2 -ml-2 ${className}`}
    >
      <div className="w-7 h-7 flex items-center justify-center">
        {hovered ? (
          <DotLottieReact
            src="https://lottie.host/bab025ed-b2a5-4aae-b2b1-29d788ac0b61/fB0zO69zjU.lottie"
            loop
            autoplay
            style={{ width: 32, height: 32 }}
          />
        ) : (
          <div className="flex flex-col gap-[6px]">
            <span className="block w-7 h-[3px] bg-foreground" />
            <span className="block w-7 h-[3px] bg-foreground" />
            <span className="block w-7 h-[3px] bg-foreground" />
          </div>
        )}
      </div>
    </button>
  );
};

export default MenuButton;
