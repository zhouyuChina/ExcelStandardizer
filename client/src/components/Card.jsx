import React from 'react';

const Card = ({ 
  children, 
  className = '', 
  padding = 'p-6',
  shadow = 'shadow-lg',
  rounded = 'rounded-xl',
  background = 'bg-white',
  ...props 
}) => {
  return (
    <div 
      className={`${background} ${rounded} ${shadow} ${padding} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};

export default Card;
