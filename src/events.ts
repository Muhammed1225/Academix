import { useMemo } from 'react';

import { useCatalog } from './catalogStore';
import type { Event } from './data/types';
import { tr, useI18n } from './i18n';

/** Event texts come from the API in English; known ones have translations in the localization resources. */
export function localizeEvent(event: Event): Event {
  return {
    ...event,
    time: tr(event.time),
    location: tr(event.location),
    format: tr(event.format),
    entryRequirements: tr(event.entryRequirements),
    tag: tr(event.tag),
    title: tr(event.title),
    description: tr(event.description),
    host: tr(event.host),
  };
}

/** The events from the catalog, translated for the current language. */
export function useEvents() {
  const events = useCatalog((state) => state.events);
  const resources = useI18n((state) => state.resources);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- re-translate when the language resources change
  return useMemo(() => events.map(localizeEvent), [events, resources]);
}
