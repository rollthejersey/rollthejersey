import React from 'react';

interface MenuButtonProps {
  onClick: () => void;
  className?: string;
}

const MenuButton = ({ onClick, className = '' }: MenuButtonProps) => {
  return (
    <button 
      onClick={onClick} 
      aria-label="Menu"
      className={`p-2 -ml-2 group relative overflow-hidden before:absolute before:inset-0 before:bg-secondary before:origin-left before:scale-x-0 active:before:scale-x-100 before:transition-transform before:duration-500 before:ease-[cubic-bezier(0.25,0.1,0.25,1)] transition-colors ${className}`}
    >
      <div className="flex flex-col gap-[5px] relative z-10">
        <span className="block w-6 h-[2px] bg-foreground transition-all duration-300" />
        <span className="block w-6 h-[2px] bg-foreground transition-all duration-300" />
        <span className="block w-6 h-[2px] bg-foreground transition-all duration-300" />
      </div>
    </button>
  );
};

export default MenuButton;
