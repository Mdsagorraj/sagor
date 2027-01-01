import React from 'react';
import {
  Lightbulb,
  Flag,
  Globe,
  Atom,
  Landmark,
  Map as MapIcon,
  MoonStar,
  Trophy,
  Cpu,
  BookOpen,
  Calculator,
} from 'lucide-react';

interface CategoryIconProps {
  iconKey?: string;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({ iconKey, className = 'h-5 w-5' }) => {
  switch (iconKey) {
    case 'lightbulb':
      return <Lightbulb className={className} />;
    case 'flag':
      return <Flag className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'atom':
      return <Atom className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'map':
      return <MapIcon className={className} />;
    case 'moon':
      return <MoonStar className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    default:
      return <Lightbulb className={className} />;
  }
};
