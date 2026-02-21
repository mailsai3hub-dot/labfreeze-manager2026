
import React from 'react';

interface LogoProps {
  className?: string;
  color?: string;
}

const Logo: React.FC<LogoProps> = ({ className = "w-12 h-12", color = "currentColor" }) => {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <svg 
        viewBox="0 0 400 400" 
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Main Icon Group - Scaled down for "smaller" look within container */}
        <g transform="translate(200, 180) scale(0.85)">
          
          {/* DNA Helix Trunk - Thick black lines as per image */}
          <g transform="translate(0, 45)">
            <path 
              d="M-22 55 C-22 35, 22 35, 22 10 C22 -15, -22 -15, -22 -45" 
              stroke={color} 
              strokeWidth="22" 
              strokeLinecap="round" 
            />
            <path 
              d="M22 55 C22 35, -22 35, -22 10 C-22 -15, 22 -15, 22 -45" 
              stroke={color} 
              strokeWidth="22" 
              strokeLinecap="round" 
            />
          </g>

          {/* Leaf/Petal Section */}
          <g transform="translate(0, -50)">
            {/* The 3 Dots */}
            <circle cx="0" cy="-115" r="14" fill={color} />
            <circle cx="-95" cy="-60" r="14" fill={color} />
            <circle cx="95" cy="-60" r="14" fill={color} />
            
            {/* The 5 Leaves/Petals - Almond shapes */}
            {/* Center Vertical */}
            <path d="M0 0 C22 -25 22 -75 0 -100 C-22 -75 -22 -25 0 0Z" fill={color} />
            
            {/* Diagonal Upper Left */}
            <g transform="rotate(-40)">
              <path d="M0 0 C22 -25 22 -75 0 -100 C-22 -75 -22 -25 0 0Z" fill={color} />
            </g>
            
            {/* Diagonal Upper Right */}
            <g transform="rotate(40)">
              <path d="M0 0 C22 -25 22 -75 0 -100 C-22 -75 -22 -25 0 0Z" fill={color} />
            </g>

            {/* Side Horizontal Left */}
            <g transform="rotate(-90)">
              <path d="M0 0 C22 -25 22 -75 0 -100 C-22 -75 -22 -25 0 0Z" fill={color} />
            </g>
            
            {/* Side Horizontal Right */}
            <g transform="rotate(90)">
              <path d="M0 0 C22 -25 22 -75 0 -100 C-22 -75 -22 -25 0 0Z" fill={color} />
            </g>
          </g>
        </g>

        {/* Circular Text Path - Curved around the bottom half */}
        <defs>
          {/* Arc path starting from left middle and going down to right middle */}
          <path id="bottomArc" d="M 80,240 A 130,130 0 0,0 320,240" />
        </defs>
        
        <text fill={color} style={{ fontSize: '28px', fontWeight: '900', fontFamily: "'Cairo', sans-serif", letterSpacing: '0.05em' }}>
          <textPath 
            href="#bottomArc" 
            startOffset="50%" 
            textAnchor="middle"
            dominantBaseline="hanging"
          >
            A BETTER CHANCE AT LIFE
          </textPath>
        </text>
      </svg>
    </div>
  );
};

export default Logo;
