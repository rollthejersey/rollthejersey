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
      <div className="w-5 h-5 lg:w-7 lg:h-7 flex flex-col items-center justify-center gap-[4px] lg:gap-[6px]">
        <span 
          className="block bg-foreground transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          style={{ width: hovered ? 5 : '100%', borderRadius: hovered ? '50%' : 0, height: hovered ? 5 : 2.5 }}
        />
        <span 
          className="block bg-foreground transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          style={{ width: hovered ? 5 : '100%', borderRadius: hovered ? '50%' : 0, height: hovered ? 5 : 2.5 }}
        />
        <span 
          className="block bg-foreground transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)]"
          style={{ width: hovered ? 5 : '100%', borderRadius: hovered ? '50%' : 0, height: hovered ? 5 : 2.5 }}
        />
      </div>
    </button>
  );
};

export default MenuButton;
