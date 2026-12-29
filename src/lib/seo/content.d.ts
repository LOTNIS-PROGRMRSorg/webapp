export type SpaceCopy = {
  slug: string;
  label: string;
  plural: string;
  h1: string;
  intro: string;
  why: string[];
  faqs: Array<{ question: string; answer: string }>;
};
export type CityCopy = { slug: string; name: string; h1: string; intro: string; areas: string[] };
export const SPACE_COPY: SpaceCopy[];
export const CITY_COPY: CityCopy[];
export function spaceBySlug(slug?: string): SpaceCopy | undefined;
export function cityBySlug(slug?: string): CityCopy | undefined;
