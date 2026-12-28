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
  slug: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  hidden?: boolean;
}

export const CATEGORIES: CategoryItem[] = [
  {
    name: 'Discover',
    slug: 'discover',
    description:
      'Latest breaking news, trending stories, and verified journalism across Nigeria, West Africa, and global affairs on West Bridge News.',
    icon: Compass,
  },
  {
    name: 'Entertainment',
    slug: 'entertainment',
    description:
      'Breaking Nigerian celebrity news, Nollywood movie releases, Afrobeats updates, viral social media sagas, and pop culture coverage on West Bridge News.',
    icon: Film,
  },
  {
    name: 'Politics',
    slug: 'politics',
    description:
      'In-depth Nigerian politics, 2027 election coverage, National Assembly updates, and West African governance reporting from West Bridge News.',
    icon: Landmark,
  },
  {
    name: 'Sports',
    slug: 'sports',
    description:
      'Super Eagles updates, NPFL standings, Premier League, Champions League, and Nigerian athlete breaking news on West Bridge News.',
    icon: Trophy,
  },
  {
    name: 'National',
    slug: 'national',
    description:
      'Verified national news from Lagos, Abuja, and across Nigeria’s 36 states — covering civic policy, infrastructure, and daily breaking dispatches.',
    icon: Flag,
  },
  {
    name: 'Business',
    slug: 'business',
    description:
      'Nigerian economy, Naira exchange markets, energy, startups, banking, and West African business intelligence reported by West Bridge News.',
    icon: Briefcase,
  },
  {
    name: 'Security',
    slug: 'security',
    description:
      'Verified defense, public safety, law enforcement, and regional security reporting across Nigeria and West Africa on West Bridge News.',
    icon: Shield,
  },
  {
    name: 'Tech',
    slug: 'tech',
    description:
      'African technology startups, fintech, AI innovation, telecoms, and digital economy stories reported by West Bridge News.',
    icon: Cpu,
    hidden: true,
  },
  {
    name: 'Lifestyle',
    slug: 'lifestyle',
    description:
      'Youth culture, travel, relationships, food, and contemporary Nigerian lifestyle features on West Bridge News.',
    icon: Sparkles,
    hidden: true,
  },
  {
    name: 'Health',
    slug: 'health',
    description:
      'Public health advisories, medical breakthroughs, wellness reporting, and healthcare policy across Nigeria and Africa.',
    icon: HeartPulse,
    hidden: true,
  },
  {
    name: 'Education',
    slug: 'education',
    description:
      'Nigerian universities, JAMB, WAEC, scholarships, campus developments, and education policy coverage from West Bridge News.',
    icon: GraduationCap,
    hidden: true,
  },
  {
    name: 'Career',
    slug: 'career',
    description:
      'Job market insights, remote work opportunities, youth entrepreneurship, and career growth guides across West Africa.',
    icon: Briefcase,
    hidden: true,
  },
  {
    name: 'World',
    slug: 'world',
    description:
      'Global breaking news, international diplomacy, diaspora updates, and world events that matter to West African readers.',
    icon: Globe,
  },
  {
    name: 'Opinion',
    slug: 'opinion',
    description:
      'Sharp editorial commentary, analysis, and essays on Nigerian society, economy, politics, and culture from West Bridge News.',
    icon: MessageSquareQuote,
    hidden: true,
  },
];

export function categoryToSlug(categoryName: string): string {
  const clean = (categoryName || '').trim().toLowerCase();
  const matched = CATEGORIES.find(
    (c) => c.name.toLowerCase() === clean || c.slug === clean
  );
  if (matched) return matched.slug;
  return clean.replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') || 'national';
}

export function findCategoryBySlug(slug: string): CategoryItem | undefined {
  const clean = decodeURIComponent(slug || '').trim().toLowerCase();
  return CATEGORIES.find(
    (c) => c.slug === clean || c.name.toLowerCase() === clean
  );
}

export function getIndexableCategories(): CategoryItem[] {
  return CATEGORIES.filter((c) => c.slug !== 'discover');
}
