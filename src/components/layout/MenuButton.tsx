import React, { useState } from 'react';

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
      <div className="w-7 h-7 flex flex-col items-center justify-center gap-[6px]">
        <span 
          className="block h-[3px] bg-foreground transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          style={{ width: hovered ? 6 : 28, borderRadius: hovered ? '50%' : 0, height: hovered ? 6 : 3 }}
        />
        <span 
          className="block h-[3px] bg-foreground transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          style={{ width: hovered ? 6 : 28, borderRadius: hovered ? '50%' : 0, height: hovered ? 6 : 3 }}
        />
        <span 
          className="block h-[3px] bg-foreground transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          style={{ width: hovered ? 6 : 28, borderRadius: hovered ? '50%' : 0, height: hovered ? 6 : 3 }}
        />
      </div>
    </button>
  );
};

export default MenuButton;
