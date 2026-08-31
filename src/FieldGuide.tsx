"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  DayKey,
  Place,
  dayDate,
  days,
  listPlaceIds,
  places,
  placesForDay,
  tripConfig,
} from "./data/trip";
import {
  fieldNoteFor,
  fieldNoteIds,
  fieldNotesArtwork,
} from "./data/fieldNotes";

type View = "today" | "trip" | "map" | "list";
type DateMode = "before" | DayKey | "after";
type CompletionOverlay = { id: string; instance: number };

const STORAGE_KEY = "new-york-0913-experienced";

function getNewYorkDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tripConfig.timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.year}-${value.month}-${value.day}`;
}

function getDateMode(date: string): DateMode {
  if (date < tripConfig.startDate) return "before";
  if (date > tripConfig.endDate) return "after";
  const entry = Object.entries(dayDate).find(([, value]) => value === date);
  return (entry?.[0] as DayKey) ?? "before";
}

function countDays(from: string, to: string) {
  const a = new Date(`${from}T12:00:00Z`).getTime();
  const b = new Date(`${to}T12:00:00Z`).getTime();
  return Math.max(0, Math.ceil((b - a) / 86_400_000));
}

function appleMaps(place: Place) {
  return `https://maps.apple.com/?q=${encodeURIComponent(place.mapsQuery ?? place.address ?? place.name)}`;
}

function googleMaps(place: Place) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.mapsQuery ?? place.address ?? place.name)}`;
}

function useCompletion() {
  const [completed, setCompleted] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) queueMicrotask(() => setCompleted(JSON.parse(stored)));
    } catch {
      // The guide still works when storage is unavailable.
    }
  }, []);

  const toggle = (id: string) => {
    setCompleted((current) => {
      const next = current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id];
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Keep the in-memory experience functional.
      }
      return next;
    });
  };

  return { completed, toggle };
}

export function FieldGuide() {
  const [view, setView] = useState<View>("today");
  const [effectiveDate, setEffectiveDate] = useState(getNewYorkDate);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);
  const [tripDay, setTripDay] = useState<DayKey | null>(null);
  const [mapFilter, setMapFilter] = useState<"all" | DayKey>("all");
  const [nextOpen, setNextOpen] = useState(false);
  const [fieldNotesOpen, setFieldNotesOpen] = useState(false);
  const [completionOverlay, setCompletionOverlay] = useState<CompletionOverlay | null>(null);
  const { completed, toggle } = useCompletion();

  useEffect(() => {
    const preview = new URLSearchParams(window.location.search).get("preview");
    if (preview && /^2026-\d{2}-\d{2}$/.test(preview)) {
      queueMicrotask(() => setEffectiveDate(preview));
    }
    if ("serviceWorker" in navigator && import.meta.env.PROD) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => undefined);
    }
  }, []);

  const mode = getDateMode(effectiveDate);
  const listPlaces = useMemo(
    () => listPlaceIds.map((id) => places.find((place) => place.id === id)!).filter(Boolean),
    [],
  );
  const completedListCount = listPlaces.filter((place) => completed.includes(place.id)).length;
  const todayPlaces = mode === "thu" || mode === "fri" ? placesForDay(mode) : [];
  const nextPlace = todayPlaces.find((place) => !completed.includes(place.id));
  const nyfwPlace = places.find((place) => place.id === "nyfw")!;

  const handleToggle = (id: string) => {
    const isCompleting = !completed.includes(id);
    toggle(id);
    if (isCompleting && fieldNoteIds.includes(id)) {
      setSelectedPlace(null);
      setFieldNotesOpen(false);
      setCompletionOverlay({ id, instance: Date.now() });
    }
  };

  const openDay = (day: DayKey) => {
    setTripDay(day);
    setView("trip");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const renderView = () => {
    if (view === "today") {
      return (
        <TodayView
          mode={mode}
          effectiveDate={effectiveDate}
          completed={completed}
          completedListCount={completedListCount}
          onToggle={handleToggle}
          onPlace={setSelectedPlace}
          onOpenDay={openDay}
        />
      );
    }
    if (view === "trip") {
      return (
        <TripView
          expandedDay={tripDay}
          setExpandedDay={setTripDay}
          completed={completed}
          onToggle={handleToggle}
          onPlace={setSelectedPlace}
        />
      );
    }
    if (view === "map") {
      return (
        <MapView
          filter={mapFilter}
          setFilter={setMapFilter}
          selected={selectedPlace}
          onPlace={setSelectedPlace}
          completed={completed}
        />
      );
    }
    return (
      <ListView
        places={listPlaces}
        completed={completed}
        onToggle={handleToggle}
        onPlace={setSelectedPlace}
        onFieldNotes={() => setFieldNotesOpen(true)}
      />
    );
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="wordmark" onClick={() => setView("today")} aria-label="Go to Today">
          NY <span>/</span> 0913
        </button>
        <div className="edition">FIRST EDITION</div>
      </header>

      <main key={view} className="main-content">{renderView()}</main>

      {(mode === "thu" || mode === "fri" || mode === "sat") && view !== "list" && (
        <div className={`next-control ${nextOpen ? "is-open" : ""}`}>
          {nextOpen && (
            <div className="next-popover">
              {mode === "sat" ? (
                <>
                  <span className="eyebrow">REQUIRED ARRIVAL · 10:00 AM</span>
                  <strong>Fashion Life Tour</strong>
                  <button onClick={() => setSelectedPlace(nyfwPlace)}>SHOW DETAILS <span>↗</span></button>
                </>
              ) : nextPlace ? (
                <>
                  <span className="eyebrow">{completed.some((id) => todayPlaces.some((p) => p.id === id)) ? "UP NEXT" : "FIRST UP"}</span>
                  <strong>{nextPlace.name}</strong>
                  <button onClick={() => setSelectedPlace(nextPlace)}>TAKE ME THERE <span>↗</span></button>
                </>
              ) : (
                <>
                  <span className="eyebrow">YOU’RE OFF THE CLOCK.</span>
                  <strong>Ignore this app.</strong>
                </>
              )}
            </div>
          )}
          <button className="next-pill" onClick={() => setNextOpen((open) => !open)} aria-expanded={nextOpen}>
            <span className="pulse-dot" /> WHAT’S NEXT? <span>{nextOpen ? "×" : "↑"}</span>
          </button>
        </div>
      )}

      <nav className="bottom-nav" aria-label="Primary navigation">
        {([
          ["today", "TODAY", "◉"],
          ["trip", "TRIP", "Ⅱ"],
          ["map", "MAP", "⌁"],
          ["list", "LIST", "✓"],
        ] as [View, string, string][]).map(([key, label, icon]) => (
          <button
            key={key}
            className={view === key ? "active" : ""}
            onClick={() => {
              setView(key);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            aria-current={view === key ? "page" : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{icon}</span>
            {label}
          </button>
        ))}
      </nav>

      {selectedPlace && (
        <PlaceSheet
          place={selectedPlace}
          done={completed.includes(selectedPlace.id)}
          onToggle={() => handleToggle(selectedPlace.id)}
          onClose={() => setSelectedPlace(null)}
        />
      )}

      {fieldNotesOpen && (
        <FieldNotesView
          completed={completed}
          onClose={() => setFieldNotesOpen(false)}
        />
      )}

      {completionOverlay && (
        <FieldNotesCompletionOverlay
          key={completionOverlay.instance}
          revealId={completionOverlay.id}
          completed={completed}
          onClose={() => setCompletionOverlay(null)}
          onOpen={() => {
            setCompletionOverlay(null);
            setFieldNotesOpen(true);
          }}
        />
      )}
    </div>
  );
}

function TodayView({
  mode,
  effectiveDate,
  completed,
  completedListCount,
  onToggle,
  onPlace,
  onOpenDay,
}: {
  mode: DateMode;
  effectiveDate: string;
  completed: string[];
  completedListCount: number;
  onToggle: (id: string) => void;
  onPlace: (place: Place) => void;
  onOpenDay: (day: DayKey) => void;
}) {
  if (mode === "before") {
    const countdown = countDays(effectiveDate, tripConfig.startDate);
    return (
      <section className="today before-trip">
        <HeroIntro status={`${countdown} ${countdown === 1 ? "day" : "days"} until New York`} />
        <button className="day-spotlight" onClick={() => onOpenDay("thu")}>
          <div className="spotlight-date"><span>THU</span>10</div>
          <div className="spotlight-copy">
            <span className="eyebrow">FIRST FULL DAY</span>
            <h2>THE WEST SIDE</h2>
            <p>CHELSEA<br /><i>↓</i><br />HIGH LINE<br /><i>↓</i><br />WEST VILLAGE</p>
            <div className="spotlight-meta"><span>6 STOPS</span><span>MOSTLY WALKING</span></div>
            <span className="text-action">PREVIEW THE DAY <b>→</b></span>
          </div>
        </button>
      </section>
    );
  }

  if (mode === "wed") {
    const hotel = places.find((place) => place.id === "chelsea")!;
    const salon = places.find((place) => place.id === "lee-ren-ii")!;
    return (
      <section className="today arrival-mode">
        <DayMasthead day="WEDNESDAY" date="09" kicker="ARRIVAL / DREAM DOWNTOWN" />
        <div className="arrival-hero">
          <span className="eyebrow">SOUTH CAROLINA → NEW YORK CITY</span>
          <h1>YOU<br />MADE IT.</h1>
          <div className="arrival-sequence">
            <span><b>{tripConfig.flightToNYC.arrivalTime}</b> ARRIVE NYC</span>
            <i>↓</i>
            <span><b>BOOKED</b> PRIVATE CAR SERVICE</span>
            <i>↓</i>
            <button onClick={() => onPlace(hotel)}><b>{tripConfig.hotel.checkInTime}</b> DREAM DOWNTOWN <em>↗</em></button>
            <i>↓</i>
            <span><b>CAR SERVICE / UBER</b> TO BROOME ST</span>
            <i>↓</i>
            <button onClick={() => onPlace(salon)}><b>{tripConfig.hairAppointment.time}</b> LEE REN II · BLOWOUT <em>↗</em></button>
          </div>
        </div>
        <div className="assignment">
          <span>AFTER THE APPOINTMENT</span>
          <h2>Go outside.<br />You’re in New York.</h2>
          <button onClick={() => onPlace(hotel)}>DREAM DOWNTOWN · 355 W 18TH ST <span>↗</span></button>
        </div>
      </section>
    );
  }

  if (mode === "thu" || mode === "fri") {
    const day = days.find((item) => item.key === mode)!;
    return (
      <section className="today active-day">
        <div className="morning-heading">
          <span className="eyebrow">GOOD MORNING, NEW YORK.</span>
          <h1>{day.weekday}<br /><b>{day.date}</b></h1>
          <div><strong>{day.title}</strong><p>{day.theme}</p></div>
        </div>
        <DayTimeline
          day={mode}
          completed={completed}
          onToggle={onToggle}
          onPlace={onPlace}
          compact={false}
        />
      </section>
    );
  }

  if (mode === "sat") {
    const stillOpenIds = ["joes-pizza", "west-village", "soho-shopping", "seaglass"];
    const stillOpen = places.filter((place) => stillOpenIds.includes(place.id) && !completed.includes(place.id));
    return (
      <section className="today saturday-mode">
        <DayMasthead day="SATURDAY" date="12" kicker="NEW YORK FASHION WEEK" />
        <NyfwCard
          done={completed.includes("nyfw")}
          onOpen={() => onPlace(places.find((place) => place.id === "nyfw")!)}
          onToggle={() => onToggle("nyfw")}
        />
        <div className="flex-heading"><span>AFTER THE SHOW</span><h2>LEAVE THE REST<br />OF THE DAY LOOSE.</h2></div>
        {stillOpen.length ? (
          <div className="still-open">
            <span className="eyebrow">STILL OPEN</span>
            {stillOpen.map((place) => (
              <button key={place.id} onClick={() => onPlace(place)}><span>○</span>{place.name}<b>↗</b></button>
            ))}
          </div>
        ) : (
          <div className="nothing-left"><h2>NOTHING LEFT<br />TO PROVE.</h2><p>Go have a New York night.</p></div>
        )}
      </section>
    );
  }

  if (mode === "sun") {
    return (
      <section className="today sunday-mode">
        <DayMasthead day="SUNDAY" date="13" kicker="DEPARTURE / 4:59 PM" />
        <div className="last-morning">
          <span className="eyebrow">LAST MORNING</span>
          <h1>No alarms<br />disguised as<br />tourism.</h1>
          <ol>
            <li><span>01</span>COFFEE / BREAKFAST</li>
            <li><span>02</span>SHORT CHELSEA WANDER</li>
            <li><span>03</span>RETURN TO DREAM · PACK</li>
            <li><span>04</span>PRIVATE CAR SERVICE · BOOKED</li>
          </ol>
          <div className="departure-flight"><span>FLIGHT</span><strong>{tripConfig.flightHome.departureTime}</strong><p>NEW YORK CITY → SOUTH CAROLINA · ARRIVE {tripConfig.flightHome.arrivalTime}</p></div>
        </div>
      </section>
    );
  }

  return (
    <section className="today after-trip">
      <HeroIntro status="That was New York." />
      <div className="after-stats">
        <div><strong>{completedListCount}</strong><span>EXPERIENCES</span></div>
        <div><strong>{new Set(places.filter((p) => completed.includes(p.id)).map((p) => p.neighborhood)).size}</strong><span>NEIGHBORHOODS</span></div>
      </div>
      {completed.includes("popup-bagels") && <p className="bagel-decision">1 VERY GOOD BAGEL DECISION</p>}
      <button className="outline-action" onClick={() => onOpenDay("thu")}>REVISIT THE TRIP <span>→</span></button>
    </section>
  );
}

function HeroIntro({ status }: { status: string }) {
  return (
    <div className="hero-intro">
      <div className="manhattan-motif" aria-hidden="true"><i /><i /><i /><i /></div>
      <span className="edition-label">FIRST EDITION · 2026</span>
      <h1>NEW<br />YORK</h1>
      <div className="hero-date"><span>SEP</span><strong>09—13</strong></div>
      <p>A field guide to your first New York.</p>
      <div className="trip-facts"><span><b>4</b> NIGHTS</span><span><b>3½</b> ADVENTURE DAYS</span><span className="home-base">DREAM DOWNTOWN<br />355 W 18TH ST</span></div>
      <div className="countdown"><i /><span>{status}</span></div>
    </div>
  );
}

function DayMasthead({ day, date, kicker }: { day: string; date: string; kicker: string }) {
  return (
    <div className="day-masthead">
      <div><span className="eyebrow">{kicker}</span><h1>{day}</h1></div>
      <strong>{date}</strong>
    </div>
  );
}

function NyfwCard({ done, onOpen, onToggle }: { done: boolean; onOpen: () => void; onToggle: () => void }) {
  return (
    <article className={`nyfw-card ${done ? "is-complete" : ""}`}>
      <div className="nyfw-card-heading">
        <span className="eyebrow">FASHION LIFE TOUR</span>
        <h1>NEW YORK<br />FASHION WEEK</h1>
        <p>YOU’RE WALKING IN THE SHOW.</p>
      </div>
      <div className="nyfw-times" aria-label="Fashion Life Tour schedule">
        <div className="required"><span>REQUIRED ARRIVAL</span><strong>{tripConfig.nyfw.requiredArrival}</strong><p>HAIR + MAKEUP</p></div>
        <div><span>SHOW</span><strong>{tripConfig.nyfw.showTime}</strong><p>FASHION LIFE TOUR</p></div>
      </div>
      <address><strong>{tripConfig.nyfw.venue}</strong>{tripConfig.nyfw.address}</address>
      <div className="nyfw-route">
        <div><span>PRIMARY · FROM DREAM DOWNTOWN</span><strong>WALK · ~ {tripConfig.nyfw.walkingTime}</strong></div>
        <div><span>ALTERNATE</span><strong>CAR SERVICE / UBER · ~ {tripConfig.nyfw.carTime}</strong></div>
      </div>
      <div className="nyfw-actions">
        <button onClick={onOpen}>EVENT DETAILS <span>↗</span></button>
        <button className={done ? "done" : ""} onClick={onToggle}><span>{done ? "✓" : "○"}</span>{done ? "WALKED" : "MARK WALKED"}</button>
      </div>
    </article>
  );
}

function DayTimeline({
  day,
  completed,
  onToggle,
  onPlace,
  compact,
}: {
  day: DayKey;
  completed: string[];
  onToggle: (id: string) => void;
  onPlace: (place: Place) => void;
  compact: boolean;
}) {
  const dayPlaces = placesForDay(day);
  return (
    <div className={`timeline ${compact ? "compact" : ""}`}>
      {dayPlaces.map((place, index) => (
        <div key={place.id}>
          <article className={`stop ${place.sideQuest ? "side-quest" : ""} ${completed.includes(place.id) ? "is-complete" : ""}`}>
            <button className="stop-main" onClick={() => onPlace(place)}>
              <span className="stop-index">{place.sideQuest ? "◇" : String(index + 1).padStart(2, "0")}</span>
              <div className="stop-content">
                {place.sideQuest && <span className="quest-label">SIDE QUEST</span>}
                <div className="stop-meta"><span>{place.category}</span>{place.suggestedTime && <time>{place.suggestedTime}</time>}</div>
                <h3>{place.name}</h3>
                {place.address && <address>{place.address}</address>}
                <p>{place.description}</p>
                {place.duration && <span className="duration">~ {place.duration}</span>}
              </div>
              <span className="open-place">↗</span>
            </button>
            <button
              className="complete-button"
              onClick={() => onToggle(place.id)}
              aria-label={`${completed.includes(place.id) ? "Unmark" : "Mark"} ${place.name} ${place.completionVerb}`}
            >
              <span>{completed.includes(place.id) ? "✓" : ""}</span>
              {completed.includes(place.id) ? place.completedLabel : `MARK ${place.completedLabel}`}
            </button>
          </article>
          {day === "thu" && place.id === "high-line" && <RouteConnector label="WALK SOUTH" type="walk" />}
          {day === "fri" && place.id === "nypl" && <RouteConnector label="NYPL → DUMBO" type="car" />}
          {day === "fri" && place.id === "brooklyn-bridge" && <RouteConnector label="BACK IN MANHATTAN" type="walk" />}
          {day === "fri" && place.id === "eileens" && <RouteConnector label="NOLITA / EILEEN’S → CHELSEA / DA ANDREA" type="car" />}
        </div>
      ))}
      {day === "thu" && <EndCard title="NO MORE ASSIGNMENTS." subtitle="Stay out. Or ignore this app." />}
      {day === "fri" && <EndCard title="YOU FOUND YOUR WAY HOME." subtitle="CHELSEA · That’s enough Manhattan for one day." />}
    </div>
  );
}

function RouteConnector({ label, type }: { label: string; type: "walk" | "car" }) {
  return <div className={`route-connector ${type}`}><span>{type === "car" ? "CAR SERVICE / UBER" : "ON FOOT"}</span><strong>{label}</strong><i>↓</i></div>;
}

function EndCard({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="end-card"><span>END OF ROUTE</span><h2>{title}</h2><p>{subtitle}</p></div>;
}

function TripView({
  expandedDay,
  setExpandedDay,
  completed,
  onToggle,
  onPlace,
}: {
  expandedDay: DayKey | null;
  setExpandedDay: (day: DayKey | null) => void;
  completed: string[];
  onToggle: (id: string) => void;
  onPlace: (place: Place) => void;
}) {
  return (
    <section className="trip-view">
      <div className="section-intro"><span className="eyebrow">SEP 09—13 · 2026</span><h1>THE<br />TRIP</h1><p>Five chapters. Enough structure to stop thinking about structure.</p></div>
      <div className="chapters">
        {days.map((day) => {
          const open = expandedDay === day.key;
          return (
            <article key={day.key} className={`chapter ${open ? "open" : ""}`}>
              <button className="chapter-heading" onClick={() => setExpandedDay(open ? null : day.key)} aria-expanded={open}>
                <strong>{day.date}</strong>
                <div><span>{day.weekday}</span><h2>{day.title}</h2><p>{day.route}</p></div>
                <i>{open ? "−" : "+"}</i>
              </button>
              {open && (
                <div className="chapter-body">
                  <blockquote>{day.theme}</blockquote>
                  {(day.key === "thu" || day.key === "fri") && <DayTimeline day={day.key} completed={completed} onToggle={onToggle} onPlace={onPlace} compact />}
                  {day.key === "wed" && <MiniPlan lines={[
                    `${tripConfig.flightToNYC.departureTime} · DEPART SOUTH CAROLINA`,
                    `${tripConfig.flightToNYC.arrivalTime} · ARRIVE NEW YORK CITY`,
                    "PRIVATE CAR SERVICE · ALREADY ARRANGED",
                    `${tripConfig.hotel.checkInTime} · DREAM DOWNTOWN CHECK-IN`,
                    "CAR SERVICE / UBER · BROOME ST",
                    `${tripConfig.hairAppointment.time} · LEE REN II · BLOWOUT`,
                  ]} closing="After the appointment: go outside. You’re in New York." />}
                  {day.key === "sat" && <NyfwCard done={completed.includes("nyfw")} onOpen={() => onPlace(places.find((place) => place.id === "nyfw")!)} onToggle={() => onToggle("nyfw")} />}
                  {day.key === "sun" && <MiniPlan lines={[
                    "COFFEE / BREAKFAST",
                    "SHORT CHELSEA WANDER",
                    "RETURN TO DREAM DOWNTOWN · PACK",
                    "PRIVATE CAR SERVICE · ALREADY BOOKED",
                    `${tripConfig.flightHome.departureTime} · NEW YORK CITY → SOUTH CAROLINA`,
                    `${tripConfig.flightHome.arrivalTime} · ARRIVE SOUTH CAROLINA`,
                  ]} closing="Airport and hotel departure time remain intentionally unspecified." />}
                </div>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function MiniPlan({ lines, closing }: { lines: string[]; closing: string }) {
  return <div className="mini-plan">{lines.map((line, index) => <div key={line}><span>{String(index + 1).padStart(2, "0")}</span>{line}</div>)}<p>{closing}</p></div>;
}

type Segment = { day: "thu" | "fri"; type: "walk" | "car"; x1: number; y1: number; x2: number; y2: number };

const segments: Segment[] = [
  { day: "thu", type: "walk", x1: 45, y1: 33, x2: 37, y2: 38 },
  { day: "thu", type: "walk", x1: 37, y1: 38, x2: 36, y2: 43 },
  { day: "thu", type: "walk", x1: 36, y1: 43, x2: 37, y2: 48 },
  { day: "thu", type: "walk", x1: 37, y1: 48, x2: 42, y2: 54 },
  { day: "thu", type: "walk", x1: 42, y1: 54, x2: 48, y2: 57 },
  { day: "fri", type: "car", x1: 58, y1: 22, x2: 78, y2: 69 },
  { day: "fri", type: "walk", x1: 78, y1: 69, x2: 66, y2: 66 },
  { day: "fri", type: "walk", x1: 66, y1: 66, x2: 53, y2: 86 },
  { day: "fri", type: "walk", x1: 53, y1: 86, x2: 54, y2: 74 },
  { day: "fri", type: "walk", x1: 54, y1: 74, x2: 48, y2: 62 },
  { day: "fri", type: "walk", x1: 48, y1: 62, x2: 55, y2: 62 },
  { day: "fri", type: "car", x1: 55, y1: 62, x2: 42, y2: 39 },
];

function MapView({
  filter,
  setFilter,
  selected,
  onPlace,
  completed,
}: {
  filter: "all" | DayKey;
  setFilter: (filter: "all" | DayKey) => void;
  selected: Place | null;
  onPlace: (place: Place) => void;
  completed: string[];
}) {
  const visiblePlaces = places.filter((place) => place.map && (filter === "all" || place.day === filter));
  const visibleSegments = segments.filter((segment) => filter === "all" || segment.day === filter);
  return (
    <section className="map-view">
      <div className="map-heading"><span className="eyebrow">ART + ORIENTATION</span><h1>THE<br />CITY</h1><p>Solid is walking. Dashed is a quick car service jump.</p></div>
      <div className="map-filters" role="group" aria-label="Filter map by day">
        {(["all", "thu", "fri", "sat", "sun"] as const).map((key) => <button key={key} onClick={() => setFilter(key)} className={filter === key ? "active" : ""}>{key.toUpperCase()}</button>)}
      </div>
      <div className="schematic-map" aria-label="Schematic trip map of Manhattan and Brooklyn">
        <div className="river-label east">EAST RIVER</div><div className="river-label hudson">HUDSON</div>
        <div className="land manhattan"><span>MIDTOWN</span><span>CHELSEA</span><span>DOWNTOWN</span></div>
        <div className="land brooklyn"><span>BROOKLYN</span></div>
        {visibleSegments.map((segment, index) => {
          const dx = segment.x2 - segment.x1;
          const dy = segment.y2 - segment.y1;
          const width = Math.sqrt(dx * dx + dy * dy);
          const angle = Math.atan2(dy, dx) * (180 / Math.PI);
          return <i key={index} className={`map-line ${segment.type} ${segment.day}`} style={{ left: `${segment.x1}%`, top: `${segment.y1}%`, width: `${width}%`, transform: `rotate(${angle}deg)` }} />;
        })}
        {visiblePlaces.map((place) => (
          <button
            key={place.id}
            className={`map-pin ${place.day ?? ""} ${selected?.id === place.id ? "selected" : ""} ${completed.includes(place.id) ? "done" : ""}`}
            style={{ left: `${place.map!.x}%`, top: `${place.map!.y}%` }}
            onClick={() => onPlace(place)}
            aria-label={`Open ${place.name}`}
          ><span>{completed.includes(place.id) ? "✓" : ""}</span><b>{place.shortName ?? place.name}</b></button>
        ))}
        {filter === "sun" && <div className="map-empty"><strong>LAST MORNING</strong><span>DREAM DOWNTOWN → PRIVATE CAR → AIRPORT</span></div>}
      </div>
      <div className="map-legend"><span><i className="solid" /> WALKING ROUTE</span><span><i className="dashed" /> CAR SERVICE / UBER</span></div>
    </section>
  );
}

function ListView({
  places,
  completed,
  onToggle,
  onPlace,
  onFieldNotes,
}: {
  places: Place[];
  completed: string[];
  onToggle: (id: string) => void;
  onPlace: (place: Place) => void;
  onFieldNotes: () => void;
}) {
  const done = places.filter((place) => completed.includes(place.id)).length;
  return (
    <section className="list-view">
      <div className="list-heading">
        <span className="eyebrow">THE NEW YORK LIST</span>
        <h1><strong>{done}</strong> / {places.length}</h1>
        <p>EXPERIENCED</p>
        <div className="progress-track"><i style={{ width: `${(done / places.length) * 100}%` }} /></div>
        <button className="field-notes-entry" onClick={onFieldNotes}><span>FIELD NOTES</span><i>THE CITY IS BEING DRAWN BY THE TRIP.</i><b>→</b></button>
      </div>
      <div className="experience-list">
        {places.map((place, index) => (
          <article key={place.id} className={completed.includes(place.id) ? "done" : ""}>
            <button className="list-check" onClick={() => onToggle(place.id)} aria-label={`${completed.includes(place.id) ? "Unmark" : "Mark"} ${place.name}`}><span>{completed.includes(place.id) ? "✓" : ""}</span></button>
            <button className="list-place" onClick={() => onPlace(place)}>
              <span className="list-number">{String(index + 1).padStart(2, "0")}</span>
              <div><h2>{place.name}</h2><p>{place.neighborhood}{place.day ? ` · ${place.day.toUpperCase()} ${days.find((day) => day.key === place.day)?.date}` : ""}</p></div>
              <i>↗</i>
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

function RevealShapes({ revealId }: { revealId: string }) {
  const reveal = fieldNoteFor(revealId);
  if (!reveal) return null;
  return reveal.shapes.map((shape, index) => (
    <ellipse
      key={`${revealId}-${index}`}
      cx={shape.cx}
      cy={shape.cy}
      rx={shape.rx}
      ry={shape.ry}
      transform={shape.rotate ? `rotate(${shape.rotate} ${shape.cx} ${shape.cy})` : undefined}
      fill="white"
    />
  ));
}

function FieldNotesArtwork({ completed, newlyRevealedId }: { completed: string[]; newlyRevealedId?: string }) {
  const svgId = useId().replace(/:/g, "");
  const completedRevealIds = fieldNoteIds.filter((id) => completed.includes(id));
  const isComplete = fieldNoteIds.every((id) => completed.includes(id));
  const baseRevealIds = newlyRevealedId
    ? completedRevealIds.filter((id) => id !== newlyRevealedId)
    : completedRevealIds;
  const baseIsComplete = isComplete && !newlyRevealedId;
  const baseMaskId = `field-notes-base-${svgId}`;
  const newMaskId = `field-notes-new-${svgId}`;
  const blurId = `field-notes-blur-${svgId}`;

  return (
    <div className="field-notes-artwork" style={{ aspectRatio: `${fieldNotesArtwork.width} / ${fieldNotesArtwork.height}` }}>
      <svg
        viewBox={`0 0 ${fieldNotesArtwork.width} ${fieldNotesArtwork.height}`}
        role="img"
        aria-label={fieldNotesArtwork.alt}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <filter id={blurId} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="28" />
          </filter>
          <mask id={baseMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width={fieldNotesArtwork.width} height={fieldNotesArtwork.height}>
            <rect width={fieldNotesArtwork.width} height={fieldNotesArtwork.height} fill="black" />
            <g filter={`url(#${blurId})`}>
              {baseRevealIds.map((id) => <RevealShapes key={id} revealId={id} />)}
            </g>
          </mask>
          {newlyRevealedId && (
            <mask id={newMaskId} maskUnits="userSpaceOnUse" x="0" y="0" width={fieldNotesArtwork.width} height={fieldNotesArtwork.height}>
              <rect width={fieldNotesArtwork.width} height={fieldNotesArtwork.height} fill="black" />
              <g filter={`url(#${blurId})`}><RevealShapes revealId={newlyRevealedId} /></g>
            </mask>
          )}
        </defs>
        {baseIsComplete ? (
          <image
            className="field-notes-image"
            href={fieldNotesArtwork.src}
            width={fieldNotesArtwork.width}
            height={fieldNotesArtwork.height}
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          <image
            className="field-notes-image"
            href={fieldNotesArtwork.src}
            width={fieldNotesArtwork.width}
            height={fieldNotesArtwork.height}
            preserveAspectRatio="xMidYMid meet"
            mask={`url(#${baseMaskId})`}
          />
        )}
        {newlyRevealedId && (
          <image
            className={isComplete ? "field-notes-image field-notes-final-reveal" : "field-notes-image field-notes-new-region"}
            href={fieldNotesArtwork.src}
            width={fieldNotesArtwork.width}
            height={fieldNotesArtwork.height}
            preserveAspectRatio="xMidYMid meet"
            mask={isComplete ? undefined : `url(#${newMaskId})`}
          />
        )}
      </svg>
    </div>
  );
}

function useDialogClose(onClose: () => void) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", close);
      previousFocus?.focus();
    };
  }, [onClose]);
  return closeRef;
}

function FieldNotesView({ completed, onClose }: { completed: string[]; onClose: () => void }) {
  const closeRef = useDialogClose(onClose);
  const found = fieldNoteIds.filter((id) => completed.includes(id)).length;
  const isComplete = found === fieldNoteIds.length;
  return (
    <div className="field-notes-backdrop" role="presentation" onMouseDown={(event) => event.currentTarget === event.target && onClose()}>
      <section className="field-notes-view" role="dialog" aria-modal="true" aria-labelledby="field-notes-title">
        <header>
          <div><span className="eyebrow">FIELD NOTES</span><h1 id="field-notes-title">{isComplete ? "NEW YORK, FOUND." : "NEW YORK, DEVELOPING."}</h1></div>
          <button ref={closeRef} className="field-notes-close" onClick={onClose} aria-label="Close Field Notes">×</button>
        </header>
        <FieldNotesArtwork completed={completed} />
        <footer>
          <strong>{isComplete ? "09.09 — 09.13" : `${found} ${found === 1 ? "PIECE" : "PIECES"} OF NEW YORK`}</strong>
          <p>{isComplete ? "The city, exactly as you found it." : "The city is being drawn by the trip."}</p>
        </footer>
      </section>
    </div>
  );
}

function FieldNotesCompletionOverlay({
  revealId,
  completed,
  onClose,
  onOpen,
}: {
  revealId: string;
  completed: string[];
  onClose: () => void;
  onOpen: () => void;
}) {
  const closeRef = useDialogClose(onClose);
  const currentCompleted = completed.includes(revealId) ? completed : [...completed, revealId];
  const found = fieldNoteIds.filter((id) => currentCompleted.includes(id)).length;
  const isComplete = found === fieldNoteIds.length;
  const reveal = fieldNoteFor(revealId);

  useEffect(() => {
    const timeout = window.setTimeout(onClose, isComplete ? 11_000 : 7_000);
    return () => window.clearTimeout(timeout);
  }, [isComplete, onClose]);

  return (
    <div className={`field-notes-backdrop field-notes-completion ${isComplete ? "is-final" : ""}`} role="presentation">
      <section className="field-notes-overlay" role="dialog" aria-modal="true" aria-labelledby="field-notes-overlay-title">
        <header><span className="eyebrow">FIELD NOTES</span><button ref={closeRef} className="field-notes-close" onClick={onClose} aria-label="Dismiss Field Notes">×</button></header>
        <button className="field-notes-artwork-button" onClick={onOpen} aria-label="Open full Field Notes">
          <FieldNotesArtwork completed={currentCompleted} newlyRevealedId={revealId} />
        </button>
        <div className="field-notes-overlay-copy">
          <h1 id="field-notes-overlay-title">{isComplete ? "NEW YORK, FOUND." : reveal?.copy ?? "One more piece of New York."}</h1>
          <p>{isComplete ? "09.09 — 09.13" : `${found} ${found === 1 ? "PIECE" : "PIECES"} OF NEW YORK`}</p>
        </div>
      </section>
    </div>
  );
}

function PlaceSheet({ place, done, onToggle, onClose }: { place: Place; done: boolean; onToggle: () => void; onClose: () => void }) {
  const [directions, setDirections] = useState(false);
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [onClose]);
  return (
    <div className="sheet-backdrop" role="presentation" onMouseDown={(event) => event.currentTarget === event.target && onClose()}>
      <section className="place-sheet" role="dialog" aria-modal="true" aria-labelledby="place-title">
        <div className="sheet-handle" /><button className="sheet-close" onClick={onClose} aria-label="Close place details">×</button>
        <div className="sheet-scroll">
          <span className="eyebrow">{place.category} · {place.neighborhood}</span>
          <h1 id="place-title">{place.name}</h1>
          {place.address && <address>{place.address}</address>}
          {place.duration && <div className="sheet-duration">~ {place.duration}</div>}
          {place.reservationRecommended && <div className="reservation-status">RESERVATION RECOMMENDED</div>}
          <div className="sheet-section"><span>WHY IT’S HERE</span><p>{place.why ?? place.description}</p></div>
          {place.dontMiss && <div className="sheet-section"><span>DON’T MISS</span><p>{place.dontMiss}</p></div>}
          {place.conciergeNote && <div className="nova-note"><span>NOVA NOTE</span><blockquote>“{place.conciergeNote}”</blockquote></div>}
          <div className="sheet-actions">
            {place.mapsQuery && <button className="primary" onClick={() => setDirections((open) => !open)}>DIRECTIONS <span>↗</span></button>}
            {directions && <div className="map-choices"><a href={appleMaps(place)} target="_blank" rel="noreferrer">APPLE MAPS ↗</a><a href={googleMaps(place)} target="_blank" rel="noreferrer">GOOGLE MAPS ↗</a></div>}
            {place.website && <a href={place.website} target="_blank" rel="noreferrer">{place.id === "mercer-labs" ? "GET TICKETS / WEBSITE" : "OFFICIAL WEBSITE"} <span>↗</span></a>}
            <button className={done ? "complete done" : "complete"} onClick={onToggle}><span>{done ? "✓" : "○"}</span>{done ? place.completedLabel : `MARK ${place.completedLabel}`}</button>
          </div>
        </div>
      </section>
    </div>
  );
}
