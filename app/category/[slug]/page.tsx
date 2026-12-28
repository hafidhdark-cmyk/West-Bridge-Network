import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CategoryArchiveView, { buildCategoryMetadata } from '@/components/CategoryArchiveView';
import { findCategoryBySlug, getIndexableCategories } from '@/lib/categories';

export const revalidate = 120;

interface CategoryPageProps {
  params: {
    slug: string;
  };
}

export async function generateStaticParams() {
  return getIndexableCategories().map((cat) => ({ slug: cat.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const category = findCategoryBySlug(params.slug);
  if (!category || category.slug === 'discover') {
    return {
      title: 'Section Not Found',
      robots: { index: false, follow: true },
    };
  }
  return buildCategoryMetadata(category, 1);
}

export default async function CategoryArchivePage({ params }: CategoryPageProps) {
  const category = findCategoryBySlug(params.slug);
  if (!category || category.slug === 'discover') {
    notFound();
  }
  return <CategoryArchiveView category={category} currentPage={1} />;
}
