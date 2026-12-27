import type React from 'react';
import {
  Compass,
  Flag,
  Landmark,
  Briefcase,
  Cpu,
  Trophy,
  Film,
  HeartPulse,
  GraduationCap,
  Globe,
  MessageSquareQuote,
  Shield,
  Sparkles,
} from 'lucide-react';

export interface CategoryItem {
  name: string;
  icon: React.ComponentType<{ className?: string }>;
  hidden?: boolean;
}

export const CATEGORIES: CategoryItem[] = [
  { name: 'Discover', icon: Compass },
  { name: 'Entertainment', icon: Film },
  { name: 'Politics', icon: Landmark },
  { name: 'Sports', icon: Trophy },
  { name: 'National', icon: Flag },
  { name: 'Business', icon: Briefcase },
  { name: 'Security', icon: Shield },
  { name: 'Tech', icon: Cpu, hidden: true },
  { name: 'Lifestyle', icon: Sparkles, hidden: true },
  { name: 'Health', icon: HeartPulse, hidden: true },
  { name: 'Education', icon: GraduationCap, hidden: true },
  { name: 'Career', icon: Briefcase, hidden: true },
  { name: 'World', icon: Globe },
  { name: 'Opinion', icon: MessageSquareQuote, hidden: true },
];
