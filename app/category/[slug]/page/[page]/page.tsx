import React from 'react';
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import CategoryArchiveView, { buildCategoryMetadata } from '@/components/CategoryArchiveView';
import { findCategoryBySlug } from '@/lib/categories';

export const revalidate = 300;

interface CategoryPaginatedPageProps {
  params: {
    slug: string;
    page: string;
  };
}

function parseStrictPage(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 1 || n > 200) return null;
  return n;
}

export async function generateMetadata({ params }: CategoryPaginatedPageProps): Promise<Metadata> {
  const category = findCategoryBySlug(params.slug);
  const pageNum = parseStrictPage(params.page);
  if (!category || category.slug === 'discover' || !pageNum) {
    return {
      title: 'Section Page Not Found',
      robots: { index: false, follow: true },
    };
  }
  return buildCategoryMetadata(category, pageNum);
}

export default async function CategoryPaginatedArchivePage({ params }: CategoryPaginatedPageProps) {
  const category = findCategoryBySlug(params.slug);
  const pageNum = parseStrictPage(params.page);
  if (!category || category.slug === 'discover' || !pageNum) {
    notFound();
  }
  if (pageNum === 1) {
    redirect(`/category/${category.slug}`);
  }
  return <CategoryArchiveView category={category} currentPage={pageNum} />;
}
