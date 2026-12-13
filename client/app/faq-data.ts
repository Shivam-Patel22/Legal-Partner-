import { HOMEPAGE_CONTENT } from '../content/homepage';

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = HOMEPAGE_CONTENT.faq.items;
