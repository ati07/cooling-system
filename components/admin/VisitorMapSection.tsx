'use client';

import { useMemo, useState } from 'react';
import { MapPin, Info, Phone, MessageCircle, FileCheck2, Map as MapIcon, Layers } from 'lucide-react';
import type { ActivityEventRecord, LeadRecord, LocationRecord, VisitorSessionRecord } from '@/lib/types';
import { Select } from '@/components/ui/primitives';
import { GoogleVisitorMap, type CityCluster } from './GoogleVisitorMap';

// Project India lat/lng (6..36 N, 68..97 E) into SVG viewBox 0..800 x 0..560
function projectGeo(lat: number, lng: number): { x: number; y: number } {
  const minLng = 67.5;
  const maxLng = 96.5;
  const minLat = 7.5;
  const maxLat = 35.5;
  const x = Math.max(40, Math.min(760, ((lng - minLng) / (maxLng - minLng)) * 720 + 40));
  const y = Math.max(40, Math.min(520, ((maxLat - lat) / (maxLat - minLat)) * 480 + 40));
  return { x, y };
}

export function VisitorMapSection({
  sessions,
  events,
  leads,
  locations,
  hasGoogleMapsKey,
  googleMapsApiKey = '',
  quotaExceeded = false,
}: {
  sessions: VisitorSessionRecord[];
  events: ActivityEventRecord[];
  leads: LeadRecord[];
  locations: LocationRecord[];
  hasGoogleMapsKey: boolean;
  googleMapsApiKey?: string;
  quotaExceeded?: boolean;
}) {
  const [cityFilter, setCityFilter] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [preferredView, setPreferredView] = useState<'google' | 'schematic'>('google');
  const [googleMapLoadFailed, setGoogleMapLoadFailed] = useState(false);

  const canRenderGoogleMap =
    Boolean(googleMapsApiKey) && !quotaExceeded && !googleMapLoadFailed;
  const showingGoogleMap = canRenderGoogleMap && preferredView === 'google';

  const clusters = useMemo(() => {
    const map = new Map<string, CityCluster>();
    const ensureCluster = (city: string, state: string, country: string, lat: number, lng: number) => {
      const existing = map.get(city);
      if (existing) return existing;
      const locMatch = locations.find((l) => l.city.toLowerCase() === city.toLowerCase());
      const created: CityCluster = {
        city,
        state: state || locMatch?.state || 'India',
        country: country || 'India',
        latitude: lat || locMatch?.latitude || 26.8467,
        longitude: lng || locMatch?.longitude || 80.9462,
        visitors: 0,
        pageViews: 0,
        phoneClicks: 0,
        whatsappClicks: 0,
        formSubmissions: 0,
        conversions: 0,
      };
      map.set(city, created);
      return created;
    };

    for (const s of sessions) {
      if (cityFilter !== 'all' && s.city !== cityFilter) continue;
      if (sourceFilter !== 'all' && s.trafficSource !== sourceFilter) continue;
      const c = ensureCluster(s.city, s.state, s.country, s.latitude, s.longitude);
      c.visitors += 1;
    }

    for (const e of events) {
      if (cityFilter !== 'all' && e.city !== cityFilter) continue;
      if (sourceFilter !== 'all' && e.trafficSource !== sourceFilter) continue;
      if (eventFilter !== 'all' && e.eventName !== eventFilter) continue;
      const c = ensureCluster(e.city, e.state, e.country, e.latitude, e.longitude);
      if (e.eventName === 'page_view') c.pageViews += 1;
      if (e.eventName === 'phone_click') c.phoneClicks += 1;
      if (e.eventName === 'whatsapp_click') c.whatsappClicks += 1;
      if (e.eventName === 'form_submit') c.formSubmissions += 1;
    }

    for (const l of leads) {
      if (cityFilter !== 'all' && l.city !== cityFilter) continue;
      const c = ensureCluster(l.city, 'India', 'India', 26.8467, 80.9462);
      c.conversions += 1;
    }

    return Array.from(map.values()).sort(
      (a, b) => b.visitors + b.pageViews - (a.visitors + a.pageViews)
    );
  }, [sessions, events, leads, locations, cityFilter, eventFilter, sourceFilter]);

  const activeCluster = clusters.find((c) => c.city === selectedCity) || clusters[0] || null;

  const uniqueCities = Array.from(new Set(sessions.map((s) => s.city)));
  const uniqueSources = Array.from(new Set(sessions.map((s) => s.trafficSource)));

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-[#171D29] border border-white/8 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-2.5 text-xs text-[#A1AAB8] max-w-2xl">
          <Info className="w-4 h-4 text-[#22D3EE] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Approximate city-level geographic distribution derived from session metadata. Precise GPS is never collected without explicit visitor permission.
            {showingGoogleMap && ' Displaying interactive Google Maps markers with live cluster pins.'}
            {!hasGoogleMapsKey &&
              ' Showing schematic regional view until NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is available in runtime secrets.'}
            {quotaExceeded &&
              ' Switched to schematic regional view because the Google Maps Platform quota limit was reached.'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canRenderGoogleMap && (
            <div
              role="group"
              aria-label="Map display mode"
              className="inline-flex rounded-lg bg-[#121722] border border-white/10 p-0.5"
            >
              <button
                type="button"
                onClick={() => setPreferredView('google')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  preferredView === 'google'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1AAB8] hover:text-white'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
                Live Map
              </button>
              <button
                type="button"
                onClick={() => setPreferredView('schematic')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  preferredView === 'schematic'
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#A1AAB8] hover:text-white'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Schematic
              </button>
            </div>
          )}

          <Select
            aria-label="Filter map by city"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="w-36 h-9 text-xs"
          >
            <option value="all">All Cities</option>
            {uniqueCities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>

          <Select
            aria-label="Filter map by event"
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="w-40 h-9 text-xs"
          >
            <option value="all">All Events</option>
            <option value="page_view">Page Views</option>
            <option value="phone_click">Phone Clicks</option>
            <option value="whatsapp_click">WhatsApp Clicks</option>
            <option value="form_submit">Form Submissions</option>
          </Select>

          <Select
            aria-label="Filter map by traffic source"
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-40 h-9 text-xs"
          >
            <option value="all">All Sources</option>
            {uniqueSources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 rounded-xl bg-[#121722] border border-white/8 p-4 relative overflow-hidden">
          {showingGoogleMap ? (
            <GoogleVisitorMap
              apiKey={googleMapsApiKey}
              clusters={clusters}
              selectedCity={activeCluster?.city || null}
              onSelectCity={(city) => setSelectedCity(city)}
              onLoadFailed={() => setGoogleMapLoadFailed(true)}
            />
          ) : (
            <svg
              viewBox="0 0 800 560"
              className="w-full h-[480px] select-none"
              role="img"
              aria-label="Interactive Visitor Distribution Map"
            >
              {/* Coordinate grid */}
              <defs>
                <pattern id="mapgrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="rgba(255,255,255,0.04)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect width="800" height="560" fill="url(#mapgrid)" />

              {/* Stylized India geographical region polygon */}
              <path
                d="M 330 55 L 405 70 L 450 115 L 540 165 L 645 160 L 680 205 L 615 245 L 535 240 L 485 320 L 420 405 L 380 495 L 330 430 L 285 335 L 220 275 L 185 225 L 245 180 L 285 110 Z"
                fill="#171D29"
                stroke="rgba(59,130,246,0.28)"
                strokeWidth="1.5"
              />

              {clusters.map((cluster) => {
                const { x, y } = projectGeo(cluster.latitude, cluster.longitude);
                const radius = Math.min(24, Math.max(9, 8 + cluster.visitors * 2.5));
                const isSelected = activeCluster?.city === cluster.city;
                return (
                  <g
                    key={cluster.city}
                    transform={`translate(${x}, ${y})`}
                    onClick={() => setSelectedCity(cluster.city)}
                    className="cursor-pointer"
                  >
                    <circle
                      r={radius + 6}
                      fill={isSelected ? 'rgba(34,211,238,0.18)' : 'rgba(59,130,246,0.12)'}
                    />
                    <circle
                      r={radius}
                      fill={isSelected ? '#22D3EE' : '#3B82F6'}
                      stroke="#090B10"
                      strokeWidth="2"
                    />
                    <text
                      y={4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="10"
                      fontWeight="700"
                      fontFamily="monospace"
                    >
                      {cluster.visitors}
                    </text>
                    <text
                      y={radius + 14}
                      textAnchor="middle"
                      fill={isSelected ? '#22D3EE' : '#CBD5E1'}
                      fontSize="11"
                      fontWeight="500"
                    >
                      {cluster.city}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        <div className="lg:col-span-4 rounded-xl bg-[#171D29] border border-white/8 p-5 space-y-5">
          {activeCluster ? (
            <>
              <div className="space-y-1 border-b border-white/8 pb-4">
                <div className="flex items-center gap-2 text-xs text-[#22D3EE]">
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {activeCluster.state}, {activeCluster.country}
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">{activeCluster.city}</h3>
                <p className="font-mono text-[11px] text-[#7D8796] tabular-nums">
                  Approx. {activeCluster.latitude.toFixed(4)}° N,{' '}
                  {activeCluster.longitude.toFixed(4)}° E
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-[#121722] border border-white/8 p-3">
                  <p className="text-[11px] text-[#A1AAB8]">Visitors</p>
                  <p className="font-mono text-lg font-bold text-white tabular-nums mt-0.5">
                    {activeCluster.visitors}
                  </p>
                </div>
                <div className="rounded-lg bg-[#121722] border border-white/8 p-3">
                  <p className="text-[11px] text-[#A1AAB8]">Page Views</p>
                  <p className="font-mono text-lg font-bold text-white tabular-nums mt-0.5">
                    {activeCluster.pageViews}
                  </p>
                </div>
                <div className="rounded-lg bg-[#121722] border border-white/8 p-3">
                  <p className="text-[11px] text-[#A1AAB8] flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#3B82F6]" aria-hidden="true" /> Phone Clicks
                  </p>
                  <p className="font-mono text-lg font-bold text-[#22D3EE] tabular-nums mt-0.5">
                    {activeCluster.phoneClicks}
                  </p>
                </div>
                <div className="rounded-lg bg-[#121722] border border-white/8 p-3">
                  <p className="text-[11px] text-[#A1AAB8] flex items-center gap-1">
                    <MessageCircle className="w-3 h-3 text-emerald-400" aria-hidden="true" />{' '}
                    WhatsApp
                  </p>
                  <p className="font-mono text-lg font-bold text-emerald-400 tabular-nums mt-0.5">
                    {activeCluster.whatsappClicks}
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-[#121722] border border-white/8 p-3.5 flex items-center justify-between">
                <span className="text-xs text-[#A1AAB8] flex items-center gap-2">
                  <FileCheck2 className="w-4 h-4 text-[#3B82F6]" aria-hidden="true" />
                  Form Submissions / Conversions
                </span>
                <span className="font-mono text-base font-bold text-white tabular-nums">
                  {activeCluster.conversions}
                </span>
              </div>

              {clusters.length > 1 && (
                <div className="pt-1 border-t border-white/8 space-y-2">
                  <p className="text-[11px] font-medium text-[#7D8796]">Active Clusters</p>
                  <div className="grid grid-cols-2 gap-1.5 max-h-28 overflow-y-auto pr-1">
                    {clusters.map((c) => {
                      const active = activeCluster.city === c.city;
                      return (
                        <button
                          key={c.city}
                          type="button"
                          onClick={() => setSelectedCity(c.city)}
                          className={`text-left px-2.5 py-1.5 rounded-lg text-xs border transition-colors cursor-pointer flex items-center justify-between ${
                            active
                              ? 'bg-[#3B82F6]/20 border-[#22D3EE]/50 text-white'
                              : 'bg-[#121722] border-white/8 text-[#A1AAB8] hover:text-white'
                          }`}
                        >
                          <span className="truncate">{c.city}</span>
                          <span className="font-mono text-[11px] text-[#22D3EE] tabular-nums ml-1">
                            {c.visitors}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[#A1AAB8]">
              No visitor geo clusters match the selected filters.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
