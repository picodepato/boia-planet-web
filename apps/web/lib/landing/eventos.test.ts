import {
  EVENT_STATES,
  type BoiaEvent,
  type EventState,
  canBuy,
  eventEndMs,
  isIslandlessSatellite,
  islandUpcomingEvents,
  nextAllDay,
} from '@boia/contracts';
import { HALLOWEEN_EVENT_ID, NOCHEVIEJA_EVENT_ID, SONIDO_EVENT_ID } from '@boia/store';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EventPageBody } from '../../app/(landing)/components/event-page';
import { EventCard } from '../../app/(landing)/components/event-card';
import { IslandUpcoming } from '../mundo/place-panels';
import { EventBlock } from '../../app/mar/sheet';
import { eventSailHref } from '../world-handoff';
import { ZARPAR_HREF } from '../intro/zarpar';
import { listDoorPrice, listNotice, withoutGuestList } from '../lista/model';
import { boxOfficeLabel } from '../ticketing/box-office-label';
import { CARNET_CREATE_HREF } from './access';
import { EVENTOS_COPY } from './eventos-copy';
import {
  GENERAL_GALLERY,
  eventPageView,
  galleryAnchor,
  photoGalleries,
  publicEventSlugs,
} from './eventos';
import { resolveBlock, resolveHome } from './resolve';
import { SAMPLE_ALBUM_CONTENT, SAMPLE_CONTENT } from './sample-content';

const content = { ...SAMPLE_CONTENT, albums: SAMPLE_ALBUM_CONTENT };
const byId = (id: string) => SAMPLE_CONTENT.events.find((e) => e.id === id)!;
const halloween = byId(HALLOWEEN_EVENT_ID);
// «Ahora»: un día antes del primer evento listado de la muestra.
const firstListed = Math.min(
  ...SAMPLE_CONTENT.events
    .filter((e) => e.state !== 'draft' && e.state !== 'finished')
    .map((e) => Date.parse(e.startsAt)),
);
const NOW = new Date(firstListed - 24 * 3600_000);
// Uno con compra online («Solo en puerta» no la tiene, plan 019 decisión 6).
// ALL DAY BOIA y Nochevieja llevan «Tickets todavía no disponibles» (T292):
// aquí, con la venta abierta.
const onSale: BoiaEvent = {
  ...SAMPLE_CONTENT.events.find((e) => e.state === 'on_sale' && e.islandId && !e.boxOfficeOnly)!,
  ticketsNotYet: false,
};
/** Pasado su fin: las fechas lo finalizan aunque nadie lo toque. */
const after = (e: BoiaEvent) => new Date(eventEndMs(e) + 60_000);

const BUY = 'data-testid="comprar-';
const page = (e: BoiaEvent, now: Date, events = SAMPLE_CONTENT.events) => {
  const view = eventPageView(
    { ...content, events: [...events.filter((x) => x.id !== e.id), e] },
    e.slug,
    now,
  );
  return view ? renderToStaticMarkup(createElement(EventPageBody, { view })) : '';
};

afterEach(() => {
  vi.useRealTimers();
});

describe('ficha de evento (REQ-COM-012)', () => {
  it('cada evento publicado tiene ficha; el borrador no', () => {
    const slugs = publicEventSlugs(SAMPLE_CONTENT.events);
    for (const e of SAMPLE_CONTENT.events) {
      expect(slugs.includes(e.slug), e.id).toBe(e.state !== 'draft');
      expect(eventPageView(content, e.slug, NOW) === null, e.id).toBe(e.state === 'draft');
    }
  });

  it('a la venta: compra, precio y «Ir a su isla»', () => {
    const html = page(onSale, NOW);
    expect(html).toContain(`${BUY}${onSale.id}"`);
    expect(html).toContain('data-testid="evento-precio"');
    expect(html).toContain(`href="${eventSailHref(onSale.id)}"`);
    expect(eventSailHref(onSale.id)).toMatch(/^\/mar\?/);
    expect(html).toContain(EVENTOS_COPY.sailToIsland);
  });

  it('un evento finalizado nunca enseña compra: ni a mano ni por fecha', () => {
    const manual: BoiaEvent = { ...onSale, state: 'finished' };
    for (const html of [page(manual, NOW), page(onSale, after(onSale))]) {
      expect(html).toContain('data-estado="finished"');
      expect(html).not.toContain(BUY);
      expect(html).toContain('data-testid="evento-recuerdos"');
    }
    // Tampoco en la tarjeta de la landing ni en su isla.
    const past = after(onSale);
    const view = resolveHome(SAMPLE_CONTENT, past);
    expect(view.buyable).not.toContain(onSale.id);
    const panel = renderToStaticMarkup(
      createElement(EventBlock, {
        event: { ...onSale, state: 'finished' },
        onBuy: () => {},
        onSteer: () => false,
      }),
    );
    expect(panel).not.toContain('mar-comprar');
  });

  it('sólo «a la venta» enseña compra en la ficha', () => {
    for (const state of EVENT_STATES.filter((s) => s !== 'draft')) {
      const e: BoiaEvent = { ...onSale, state, stateSource: 'manual' };
      expect(page(e, NOW).includes(BUY), state).toBe(state === 'on_sale');
    }
  });

  it('agotado, pospuesto y cancelado llevan su aviso y otros próximos', () => {
    const notices: Array<[EventState, string]> = [
      ['sold_out', EVENTOS_COPY.stateBody.sold_out],
      ['postponed', EVENTOS_COPY.stateBody.postponed],
      ['cancelled', EVENTOS_COPY.stateBody.cancelled],
    ];
    for (const [state, text] of notices) {
      const html = page({ ...onSale, state, stateSource: 'manual' }, NOW);
      expect(html).toContain('data-testid="evento-aviso"');
      expect(html).toContain(text);
      expect(html).toContain('evento-proximos');
    }
  });

  it('sin cartel: «El cartel todavía no está anunciado»', () => {
    // Halloween has its real poster now (plan 036 T316); the empty state is checked without it.
    const noPoster: BoiaEvent = { ...halloween };
    delete noPoster.posterUrl;
    const html = page(noPoster, NOW);
    expect(halloween.posterUrl).toBe('/contenido/carteles/halloween-2026.webp');
    expect(html).toContain(EVENTOS_COPY.posterSoon);
  });
});

describe('ficha de evento: lo que falta, cartel de fondo, puerta y descuento (plan 019 T215)', () => {
  it('sin artistas, cartel ni ubicación, dice claro las tres cosas que faltan', () => {
    const bare: BoiaEvent = { ...onSale, artistIds: [], placeAnnounced: false };
    delete bare.posterUrl;
    const html = page(bare, NOW);
    expect(html).toContain('data-testid="evento-cartel-falta"');
    expect(html).toContain(EVENTOS_COPY.posterSoon);
    expect(html).toContain('data-testid="evento-artistas-falta"');
    expect(html).toContain(EVENTOS_COPY.lineupSoon);
    expect(html).toContain('data-testid="evento-lugar-falta"');
    expect(html).toContain(EVENTOS_COPY.placeSoon);
    expect(html).not.toContain(`>${bare.placeLabel}<`);
    expect(html).not.toContain('evento-fondo-cartel');
  });

  it('con todo anunciado no dice que falte nada', () => {
    const full: BoiaEvent = { ...onSale, posterUrl: '/contenido/carteles/x.webp' };
    const html = page(full, NOW);
    expect(full.artistIds.length).toBeGreaterThan(0);
    expect(html).not.toContain('evento-cartel-falta');
    expect(html).not.toContain('evento-artistas-falta');
    expect(html).not.toContain('evento-lugar-falta');
    expect(html).toContain(full.placeLabel);
  });

  it('con cartel, el fondo de la página es el cartel (ampliado y difuminado por CSS)', () => {
    const url = '/contenido/carteles/x.webp';
    const html = page({ ...onSale, posterUrl: url }, NOW);
    expect(html).toContain('event-page--poster');
    expect(html).toContain('data-testid="evento-fondo-cartel"');
    expect(html).toContain(`background-image:url(&quot;${url}&quot;)`);
  });

  it('con compra online: Comprar, el aviso del Carnet y «Consigue un descuento» al mundo', () => {
    const html = page({ ...onSale, ticketProvider: 'Ticketera X' }, NOW);
    expect(html).toContain(`${BUY}${onSale.id}"`);
    expect(html).toContain('data-testid="evento-aviso-carnet"');
    expect(html).toContain(EVENTOS_COPY.carnetNeeded);
    expect(html).toContain(`href="${CARNET_CREATE_HREF}"`);
    expect(html).toContain('data-testid="evento-descuento"');
    expect(html).toContain(`href="${ZARPAR_HREF.replace('&', '&amp;')}"`);
    expect(html).toContain(EVENTOS_COPY.getDiscount);
    expect(html).toContain('data-testid="evento-ticketera"');
    expect(html).toContain('Ticketera X');
    expect(page(onSale, NOW)).not.toContain('evento-ticketera');
  });

  it('Halloween va en lista (plan 034 T309): «Apuntarse en la lista», con el precio en la puerta', () => {
    expect(canBuy(halloween, NOW)).toBe(true);
    const html = page(halloween, NOW);
    expect(html).toContain('data-testid="evento-lista"');
    expect(html).toContain(`data-testid="lista-${halloween.id}"`);
    expect(html).toContain(listDoorPrice(halloween)!);
    expect(html).toContain(listNotice(halloween.guestList!.closesAt, halloween.timeZone)!);
    expect(html).not.toContain('evento-solo-puerta');
    expect(html).not.toContain(BUY);
    expect(html).not.toContain('evento-descuento');
    expect(html).not.toContain('evento-aviso-carnet');
  });

  it('una fiesta «Solo en puerta» sin lista: «5 € con carnet», sin compra y con el Carnet', () => {
    const door = withoutGuestList(halloween);
    expect(canBuy(door, NOW)).toBe(true);
    const html = page(door, NOW);
    expect(html).toContain('data-testid="evento-solo-puerta"');
    expect(html).toContain(boxOfficeLabel(halloween));
    expect(boxOfficeLabel(halloween)).toBe('Solo en puerta · 5 € con carnet');
    expect(html).toContain(`href="${CARNET_CREATE_HREF}"`);
    expect(html).not.toContain(BUY);
    expect(html).not.toContain('evento-descuento');
  });

  it('las fotos del evento van en collage, como la Galería', () => {
    // La muestra ya no trae álbumes de evento (plan 048 T328): uno con una foto real.
    const past = SAMPLE_CONTENT.events.find((e) => e.state === 'finished')!;
    const photo = SAMPLE_CONTENT.photos[0]!;
    const view = eventPageView(
      {
        ...content,
        albums: [...content.albums, { ...content.albums[0]!, id: 'album-x', eventId: past.id }],
        photos: [{ ...photo, albumId: 'album-x' }],
      },
      past.slug,
      after(past),
    );
    expect(view?.photos.map((p) => p.id)).toEqual([photo.id]);
    const html = renderToStaticMarkup(createElement(EventPageBody, { view: view! }));
    expect(html).toContain('data-testid="evento-collage"');
  });
});

describe('los tres eventos con entradas, cada uno en su isla (2026-10-02)', () => {
  it('HALLOWEEN IN THE CLUB en el Kiki García, ALL DAY BOIA y NOCHEVIEJA · BOIA IN THE CLUB: reales', () => {
    const want = [
      [HALLOWEEN_EVENT_ID, 'HALLOWEEN IN THE CLUB', '2026-10-31', 'halloween'],
      [SONIDO_EVENT_ID, 'ALL DAY BOIA', '2026-12-05', 'allday'],
      // Después de las campanadas (Álvaro, 2026-12-18).
      [NOCHEVIEJA_EVENT_ID, 'NOCHEVIEJA · BOIA IN THE CLUB', '2027-01-01', 'ultima'],
    ];
    expect(
      want.map(([id]) => {
        const e = byId(id!);
        return [e.id, e.name, e.startsAt.slice(0, 10), e.islandId];
      }),
    ).toEqual(want);
    expect(halloween.placeLabel).toBe('Kiki García');
    for (const [id] of want) {
      // El precio de Nochevieja (15 € con copa premium, en lista) es real.
      expect(byId(id!)).toMatchObject({ sample: false, priceSample: id !== NOCHEVIEJA_EVENT_ID });
      expect(isIslandlessSatellite(byId(id!))).toBe(false);
    }
  });
});

describe('un satélite sin isla (D-23, O7)', () => {
  // Desde el 2026-10-02 la muestra no tiene satélites sin isla: uno como el BOIA Club de antes.
  const club: BoiaEvent = { ...halloween, id: 'club-sin-isla', slug: 'club-sin-isla' };
  delete club.islandId;
  const events = [...SAMPLE_CONTENT.events, club];
  const withClub = { ...content, events };

  it('vive en la localización común', () => {
    expect(isIslandlessSatellite(club)).toBe(true);
  });

  it('su ficha y su tarjeta de Tickets enlazan al próximo All Day', () => {
    const next = nextAllDay(events, NOW)!;
    expect(next.format).toBe('all_day');
    const view = eventPageView(withClub, club.slug, NOW)!;
    expect(view.warmup?.next?.slug).toBe(next.slug);
    expect(view.kicker).toBe('BOIA Club');
    // «Ir a su isla»: la isla del próximo All Day.
    expect(view.islandHref).toBe(eventSailHref(next.id));

    const tickets = resolveHome({ ...SAMPLE_CONTENT, events }, NOW).tickets;
    expect(tickets.nextAllDay?.slug).toBe(next.slug);
    const card = renderToStaticMarkup(
      createElement(EventCard, {
        event: club,
        artists: [],
        buyable: true,
        source: 'tickets_panel',
        nextAllDay: tickets.nextAllDay,
      }),
    );
    expect(card).toContain(`data-testid="calienta-${club.id}"`);
    expect(card).toContain(`href="/eventos/${next.slug}"`);
    expect(card).toContain('BOIA Club');
  });

  it('sin próximo All Day, no inventa el enlace', () => {
    const noAllDay = events.filter((e) => e.format !== 'all_day');
    const view = eventPageView({ ...content, events: noAllDay }, club.slug, NOW)!;
    expect(view.warmup).toEqual({ next: null });
    expect(page(club, NOW, noAllDay)).toContain(EVENTOS_COPY.warmupNone);
  });

  it('sale en los «Próximos eventos» de la isla del próximo All Day, con su enlace', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    const next = nextAllDay(events, NOW)!;
    const own = islandUpcomingEvents(next.islandId!, events, NOW, next.id);
    expect(own.map((e) => e.id)).toContain(club.id);
    // El panel de la isla lee el contenido vivo (la muestra): sin el satélite,
    // enseña los de la isla y luego el resto de próximos.
    const html = renderToStaticMarkup(
      createElement(IslandUpcoming, { islandId: next.islandId!, excludeId: next.id }),
    );
    const order = [...html.matchAll(/data-evento="([^"]+)"/g)].map((m) => m[1]);
    const mine = islandUpcomingEvents(next.islandId!, SAMPLE_CONTENT.events, NOW, next.id);
    expect(order.slice(0, mine.length)).toEqual(mine.map((e) => e.id));
  });
});

describe('«Fotos y eventos» (REQ-COM-031)', () => {
  const islands = [
    { id: 'cala', name: 'Cala Cantalar' },
    { id: 'allday', name: 'ALL DAY BOIA' },
    { id: 'ultima', name: 'Isla de Nochevieja' },
    { id: 'halloween', name: 'HALLOWEEN IN THE CLUB' },
  ];
  const galleries = photoGalleries(
    { events: SAMPLE_CONTENT.events, albums: SAMPLE_ALBUM_CONTENT, photos: SAMPLE_CONTENT.photos },
    islands,
  );

  it('una galería por isla (aunque esté vacía), con las fotos de sus eventos', () => {
    expect(galleries.slice(0, islands.length).map((g) => g.id)).toEqual(islands.map((i) => i.id));
    for (const album of SAMPLE_ALBUM_CONTENT) {
      const event = album.eventId ? byId(album.eventId) : undefined;
      const anchor = event ? galleryAnchor(event) : (album.islandId ?? GENERAL_GALLERY);
      const g = galleries.find((x) => x.id === anchor)!;
      expect(g, album.id).toBeDefined();
      const photos = SAMPLE_CONTENT.photos.filter((p) => p.albumId === album.id);
      expect(g.sections.find((s) => s.album.id === album.id)?.photos).toEqual(photos);
    }
    const total = galleries.reduce((n, g) => n + g.count, 0);
    expect(total).toBe(SAMPLE_CONTENT.photos.length);
  });

  it('un evento sin isla con álbum tiene su propia galería; un borrador no', () => {
    const club: BoiaEvent = { ...halloween, id: 'club-sin-isla', slug: 'club-sin-isla' };
    delete club.islandId;
    const own = photoGalleries(
      {
        events: [...SAMPLE_CONTENT.events, club],
        albums: [
          { id: 'a-hal', title: 'Halloween', eventId: club.id, sample: true },
          { id: 'a-draft', title: 'Borrador', eventId: 'ev-borrador', sample: true },
        ],
        photos: [{ id: 'p', albumId: 'a-hal', alt: 'x', width: 1, height: 1, selection: false }],
      },
      [],
    );
    expect(own.map((g) => g.id)).toEqual([club.slug]);
    expect(own[0]!.count).toBe(1);
  });

  it('la home enseña sólo la selección', () => {
    const block = SAMPLE_CONTENT.blocks.find((b) => b.type === 'photos')!;
    const resolved = resolveBlock(block, SAMPLE_CONTENT, NOW);
    const limit = block.type === 'photos' ? block.limit : 0;
    const want = SAMPLE_CONTENT.photos.filter((p) => p.selection).slice(0, limit);
    expect(want.length).toBeGreaterThan(0);
    expect(resolved?.type === 'photos' && resolved.photos).toEqual(want);
    // Sin ninguna selección, el bloque no sale.
    const none = {
      ...SAMPLE_CONTENT,
      photos: SAMPLE_CONTENT.photos.map((p) => ({ ...p, selection: false })),
    };
    expect(resolveBlock(block, none, NOW)).toBeNull();
  });
});

describe('el bloque del próximo evento con dos fiestas (Nochevieja, 2026-12-18)', () => {
  it('enseña los dos carteles, por orden de hora, y no los repite en próximos eventos', () => {
    const now = new Date('2026-12-18T12:00:00+01:00');
    const view = resolveHome(SAMPLE_CONTENT, now);
    const priority = view.main.find((b) => b.type === 'priority_event');
    expect(priority?.type === 'priority_event' && priority.events.map((e) => e.id)).toEqual([
      'nochevieja-daytime-2026',
      NOCHEVIEJA_EVENT_ID,
    ]);
    const upcoming = view.main.find((b) => b.type === 'upcoming_events');
    const ids = upcoming?.type === 'upcoming_events' ? upcoming.events.map((e) => e.id) : [];
    expect(ids).not.toContain(NOCHEVIEJA_EVENT_ID);
    expect(ids).not.toContain('nochevieja-daytime-2026');
    // Pasada la fiesta de día, sólo queda la de la noche.
    const later = resolveHome(SAMPLE_CONTENT, new Date('2026-12-31T18:00:00+01:00'));
    const band = later.main.find((b) => b.type === 'priority_event');
    expect(band?.type === 'priority_event' && band.events.map((e) => e.id)).toEqual([
      NOCHEVIEJA_EVENT_ID,
    ]);
  });
});
