'use client';

import { useEffect, useState } from 'react';
import {
  APILoadingStatus,
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
} from '@vis.gl/react-google-maps';
import { GMP_QUOTA_EXCEEDED_EVENT, installGmpQuotaListeners } from '@/lib/gmp-quota';

export interface CityCluster {
  city: string;
  state: string;
  country: string;
  latitude: number;
  longitude: number;
  visitors: number;
  pageViews: number;
  phoneClicks: number;
  whatsappClicks: number;
  formSubmissions: number;
  conversions: number;
}

if (typeof window !== 'undefined') {
  installGmpQuotaListeners();
}

function ClusterMarker({
  cluster,
  isSelected,
  isInfoOpen,
  onSelect,
  onCloseInfo,
}: {
  cluster: CityCluster;
  isSelected: boolean;
  isInfoOpen: boolean;
  onSelect: () => void;
  onCloseInfo: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: cluster.latitude, lng: cluster.longitude }}
        title={`${cluster.city}: ${cluster.visitors} visitors`}
        clickable={true}
        onClick={onSelect}
      >
        <Pin
          background={isSelected ? '#22D3EE' : '#3B82F6'}
          borderColor={isSelected ? '#0E7490' : '#1D4ED8'}
          glyphColor="#FFFFFF"
          scale={isSelected ? 1.2 : 1}
        >
          {String(cluster.visitors)}
        </Pin>
      </AdvancedMarker>

      {isInfoOpen && marker && (
        <InfoWindow anchor={marker} maxWidth={240} onCloseClick={onCloseInfo}>
          <div className="text-slate-900 space-y-1.5 py-0.5 pr-1">
            <div>
              <p className="font-bold text-sm leading-tight">{cluster.city}</p>
              <p className="text-[11px] text-slate-600">
                {cluster.state}, {cluster.country}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs pt-1 border-t border-slate-200 tabular-nums">
              <span className="text-slate-600">Visitors:</span>
              <span className="font-semibold text-right">{cluster.visitors}</span>
              <span className="text-slate-600">Page Views:</span>
              <span className="font-semibold text-right">{cluster.pageViews}</span>
              <span className="text-slate-600">Calls:</span>
              <span className="font-semibold text-right">{cluster.phoneClicks}</span>
              <span className="text-slate-600">WhatsApp:</span>
              <span className="font-semibold text-right">{cluster.whatsappClicks}</span>
              <span className="text-slate-600">Conversions:</span>
              <span className="font-semibold text-right">{cluster.conversions}</span>
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

function VisitorMapCanvas({
  clusters,
  selectedCity,
  onSelectCity,
  onLoadFailed,
}: {
  clusters: CityCluster[];
  selectedCity: string | null;
  onSelectCity: (city: string) => void;
  onLoadFailed?: () => void;
}) {
  const status = useApiLoadingStatus();
  const [openInfoCity, setOpenInfoCity] = useState<string | null>(null);

  useEffect(() => {
    if (status === APILoadingStatus.AUTH_FAILURE) {
      window.dispatchEvent(new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT));
      onLoadFailed?.();
    } else if (status === APILoadingStatus.FAILED) {
      onLoadFailed?.();
    }
  }, [status, onLoadFailed]);

  return (
    <div className="w-full h-[480px] rounded-lg overflow-hidden">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={{ lat: 22.5937, lng: 78.9629 }}
        defaultZoom={5}
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{ width: '100%', height: '100%' }}
      >
        {clusters.map((cluster) => (
          <ClusterMarker
            key={cluster.city}
            cluster={cluster}
            isSelected={selectedCity === cluster.city}
            isInfoOpen={openInfoCity === cluster.city}
            onSelect={() => {
              onSelectCity(cluster.city);
              setOpenInfoCity(cluster.city);
            }}
            onCloseInfo={() => setOpenInfoCity(null)}
          />
        ))}
      </GoogleMap>
    </div>
  );
}

export function GoogleVisitorMap({
  apiKey,
  clusters,
  selectedCity,
  onSelectCity,
  onLoadFailed,
}: {
  apiKey: string;
  clusters: CityCluster[];
  selectedCity: string | null;
  onSelectCity: (city: string) => void;
  onLoadFailed?: () => void;
}) {
  useEffect(() => {
    installGmpQuotaListeners();
  }, []);

  return (
    <APIProvider
      apiKey={apiKey}
      libraries={['marker']}
      language="en"
      region="IN"
      onError={() => onLoadFailed?.()}
    >
      <VisitorMapCanvas
        clusters={clusters}
        selectedCity={selectedCity}
        onSelectCity={onSelectCity}
        onLoadFailed={onLoadFailed}
      />
    </APIProvider>
  );
}
