import React from 'react';

const MenuButton = ({ onClick, className = '' }: { onClick: () => void; className?: string }) => {
  return (
    <button 
      onClick={onClick} 
      aria-label="Menu"
      className={`group p-2 -ml-2 ${className}`}
    >
      <div className="w-5 h-5 lg:w-7 lg:h-7 flex flex-col items-center justify-center gap-[5px] lg:gap-[6px]">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="relative block w-[5px] h-[5px] lg:w-[6px] lg:h-[6px] overflow-hidden"
          >
            {/* Default foreground box */}
            <span className="absolute inset-0 bg-foreground transition-transform duration-300 ease-smooth group-hover:-translate-y-full" />
            {/* Secondary color slides up on hover */}
            <span className="absolute inset-0 bg-secondary translate-y-full transition-transform duration-300 ease-smooth group-hover:translate-y-0" />
          </span>
        ))}
      </div>
    </button>
  );
};

export default MenuButton;
