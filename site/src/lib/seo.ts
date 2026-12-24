import { SITES, LINKS, type SiteId } from './site';
import type { Course, Lesson } from './content';

export const SCHOOL_SITE_ID = `${SITES.school.url}/#website`;
export const SCHOOL_ORG_ID = `${SITES.school.url}/#organization`;

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function schoolOrgNode() {
  return {
    '@type': 'EducationalOrganization',
    '@id': SCHOOL_ORG_ID,
    name: SITES.school.name,
    url: SITES.school.url,
    description: SITES.school.description,
    logo: `${SITES.school.url}/bot-avatar.png`,
    sameAs: [LINKS.channel],
  };
}

export function websiteNode(site: SiteId) {
  const s = SITES[site];
  return {
    '@type': 'WebSite',
    '@id': SCHOOL_SITE_ID,
    name: s.name,
    alternateName: 'Simplicity — ML простым языком',
    url: s.url,
    description: s.description,
    inLanguage: 'ru-RU',
    publisher: { '@id': SCHOOL_ORG_ID },
    author: { '@id': SCHOOL_ORG_ID },
  };
}

export function breadcrumbNode(items: Array<{ name: string; url: string }>) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function buildDefaultGraph(site: SiteId) {
  return {
    '@context': 'https://schema.org',
    '@graph': [schoolOrgNode(), websiteNode(site)],
  };
}

export function buildSchoolHomeJsonLd(courses: Course[]) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      schoolOrgNode(),
      websiteNode('school'),
      {
        '@type': 'ItemList',
        name: 'Бесплатные курсы по машинному обучению и ИИ',
        itemListElement: courses.map((c, idx) => ({
          '@type': 'ListItem',
          position: idx + 1,
          item: {
            '@type': 'Course',
            name: c.title,
            description: c.description,
            url: `${SITES.school.url}/courses/${c.slug}`,
            inLanguage: 'ru-RU',
            isAccessibleForFree: true,
            provider: { '@id': SCHOOL_ORG_ID },
            author: { '@id': SCHOOL_ORG_ID },
            offers: {
              '@type': 'Offer',
              category: 'Free',
              price: '0',
              priceCurrency: 'RUB',
            },
          },
        })),
      },
    ],
  };
}

export function buildCoursesIndexJsonLd(courses: Course[]) {
  const pageUrl = `${SITES.school.url}/courses`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      schoolOrgNode(),
      websiteNode('school'),
      breadcrumbNode([
        { name: 'Главная', url: SITES.school.url },
        { name: 'Курсы', url: pageUrl },
      ]),
      {
        '@type': 'CollectionPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: 'Курсы и разборы задач — simplicity.pt',
        description: 'Курсы и разборы задач по машинному обучению на simplicity.pt.',
        inLanguage: 'ru-RU',
        isPartOf: { '@id': SCHOOL_SITE_ID },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: courses.map((c, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            url: `${SITES.school.url}/courses/${c.slug}`,
            name: c.title,
          })),
        },
      },
    ],
  };
}

export function buildCourseJsonLd(course: Course) {
  const courseUrl = `${SITES.school.url}/courses/${course.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      schoolOrgNode(),
      breadcrumbNode([
        { name: 'Главная', url: SITES.school.url },
        { name: 'Курсы', url: `${SITES.school.url}/courses` },
        { name: course.title, url: courseUrl },
      ]),
      {
        '@type': 'Course',
        '@id': `${courseUrl}#course`,
        name: course.title,
        description: course.description,
        url: courseUrl,
        inLanguage: 'ru-RU',
        isAccessibleForFree: true,
        provider: { '@id': SCHOOL_ORG_ID },
        author: { '@id': SCHOOL_ORG_ID },
        offers: {
          '@type': 'Offer',
          category: 'Free',
          price: '0',
          priceCurrency: 'RUB',
        },
        hasCourseInstance: {
          '@type': 'CourseInstance',
          courseMode: 'online',
          inLanguage: 'ru-RU',
        },
        hasPart: course.lessons.map((l, idx) => ({
          '@type': 'LearningResource',
          position: idx + 1,
          name: l.plain,
          description: l.description,
          url: `${courseUrl}/${l.slug}`,
          inLanguage: 'ru-RU',
          isAccessibleForFree: true,
        })),
      },
    ],
  };
}

export function buildLessonJsonLd(course: Course, lesson: Lesson, imageUrl: string) {
  const courseUrl = `${SITES.school.url}/courses/${course.slug}`;
  const lessonUrl = `${courseUrl}/${lesson.slug}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      schoolOrgNode(),
      breadcrumbNode([
        { name: 'Главная', url: SITES.school.url },
        { name: 'Курсы', url: `${SITES.school.url}/courses` },
        { name: course.title, url: courseUrl },
        { name: lesson.plain, url: lessonUrl },
      ]),
      {
        '@type': ['TechArticle', 'LearningResource'],
        '@id': `${lessonUrl}#article`,
        headline: lesson.plain,
        name: lesson.plain,
        description: lesson.description,
        url: lessonUrl,
        mainEntityOfPage: lessonUrl,
        image: imageUrl,
        inLanguage: 'ru-RU',
        isAccessibleForFree: true,
        learningResourceType: 'Lesson',
        timeRequired: `PT${lesson.minutes}M`,
        ...(lesson.date ? { datePublished: lesson.date, dateModified: lesson.date } : {}),
        author: { '@id': SCHOOL_ORG_ID },
        publisher: { '@id': SCHOOL_ORG_ID },
        isPartOf: {
          '@type': 'Course',
          '@id': `${courseUrl}#course`,
          name: course.title,
          url: courseUrl,
        },
      },
    ],
  };
}
