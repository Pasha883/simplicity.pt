// Прогресс чтения. Хранится только в браузере читателя (localStorage), на сервер не уходит.
// Ключи (их же пишет скрипт урока в src/pages/courses/[course]/[lesson].astro):
//   read:<курс>/<урок>  — '1', урок дочитан до конца
//   prog:<курс>/<урок>  — сколько процентов урока прочитано (максимум за всё время)
//   pos:<курс>/<урок>   — номер блока текста, на котором остановились (для «продолжить»)
//   last                — последний открытый урок: { key, href, label, title, next? }

export interface LessonRef {
  href: string;
  label: string;
  title: string;
}
export interface Last extends LessonRef {
  key: string;
  next?: LessonRef;
}

const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null; // приватный режим некоторых браузеров
  }
};

export const isRead = (key: string) => get('read:' + key) === '1';
export const progressOf = (key: string) => (isRead(key) ? 100 : Math.min(99, Number(get('prog:' + key)) || 0));

export function lastLesson(): Last | null {
  try {
    const v = JSON.parse(get('last') ?? 'null');
    return v && typeof v.href === 'string' && v.href.startsWith('/courses/') ? v : null;
  } catch {
    return null;
  }
}

/** Отметить на странице элементы с data-lesson: класс is-read и data-p с процентом. */
export function paintLessons(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>('[data-lesson]').forEach((el) => {
    const key = el.dataset.lesson!;
    const p = progressOf(key);
    el.classList.toggle('is-read', p === 100);
    if (p > 0 && p < 100) el.dataset.p = String(p);
    else delete el.dataset.p;
  });
}
