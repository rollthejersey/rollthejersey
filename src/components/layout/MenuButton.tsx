import React from 'react';

const MenuButton = ({ onClick, className = '' }: { onClick: () => void; className?: string }) => {
  return (
    <button
      onClick={onClick}
      aria-label="Menu"
      className={`group p-2 -ml-2 ${className}`}
    >
      <div className="relative w-6 h-6 lg:w-7 lg:h-7 flex flex-col items-start justify-center gap-[5px]">
        {/* Top bar: full width, shrinks on hover */}
        <span className="block h-[2px] bg-foreground w-full origin-left transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] group-hover:w-[60%] group-hover:bg-secondary-foreground" />
        {/* Middle bar: medium width, expands on hover */}
        <span className="block h-[2px] bg-foreground w-[70%] transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] delay-[40ms] group-hover:w-full group-hover:bg-secondary-foreground" />
        {/* Bottom bar: short, expands on hover */}
        <span className="block h-[2px] bg-foreground w-[40%] transition-all duration-300 ease-[cubic-bezier(0.25,0.1,0.25,1)] delay-[80ms] group-hover:w-[80%] group-hover:bg-secondary-foreground" />
      </div>
    </button>
  );
};

export default MenuButton;
