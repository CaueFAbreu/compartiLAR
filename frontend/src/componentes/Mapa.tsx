import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import type { ReactNode } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, TileLayer, Tooltip, useMapEvents } from 'react-leaflet';
import type { Campus } from '../tipos';

/** Centro de Uberlândia, entre os campi Santa Mônica e Umuarama. */
export const CENTRO_UDI: [number, number] = [-18.905, -48.255];

/** Mapa base com OpenStreetMap e os campi da UFU (US08). */
export function MapaBase({
  campi,
  centro = CENTRO_UDI,
  zoom = 13,
  className = 'h-[32rem]',
  children,
}: {
  campi: Campus[];
  centro?: [number, number];
  zoom?: number;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <MapContainer center={centro} zoom={zoom} scrollWheelZoom className={`w-full rounded-2xl border border-linha ${className}`}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {campi.map((c) => (
        <CircleMarker
          key={c.id}
          center={[c.latitude, c.longitude]}
          radius={9}
          pathOptions={{ color: '#17211f', weight: 2, fillColor: '#ffffff', fillOpacity: 1 }}
        >
          <Tooltip permanent direction="top" offset={[0, -8]}>
            Campus {c.nome}
          </Tooltip>
        </CircleMarker>
      ))}
      {children}
    </MapContainer>
  );
}

/** Região aproximada da moradia (círculo tracejado de ~300 m), sem o endereço exato. */
export function RegiaoAproximada({ latitude, longitude, raio }: { latitude: number; longitude: number; raio: number }) {
  return (
    <Circle
      center={[latitude, longitude]}
      radius={raio}
      pathOptions={{ color: '#0f6b5c', weight: 2, dashArray: '6 6', fillColor: '#0f6b5c', fillOpacity: 0.12 }}
    />
  );
}

/** Marcador com o preço (HTML), sem depender das imagens padrão do Leaflet. */
export function MarcadorPreco({
  latitude,
  longitude,
  texto,
  ativo = false,
  onClick,
  children,
}: {
  latitude: number;
  longitude: number;
  texto: string;
  ativo?: boolean;
  onClick?: () => void;
  children?: ReactNode;
}) {
  const icone = L.divIcon({ className: '', html: `<span class="marcador-preco${ativo ? ' ativo' : ''}">${texto}</span>`, iconSize: [0, 0] });
  return (
    <Marker position={[latitude, longitude]} icon={icone} eventHandlers={onClick ? { click: onClick } : undefined} keyboard>
      {children}
    </Marker>
  );
}

/** Ponto exato escolhido pelo anunciante ao clicar no mapa (US05). */
export function SeletorPonto({
  ponto,
  aoEscolher,
}: {
  ponto: { latitude: number; longitude: number } | null;
  aoEscolher: (p: { latitude: number; longitude: number }) => void;
}) {
  useMapEvents({
    click: (e) => aoEscolher({ latitude: Number(e.latlng.lat.toFixed(6)), longitude: Number(e.latlng.lng.toFixed(6)) }),
  });
  if (!ponto) return null;
  return (
    <CircleMarker
      center={[ponto.latitude, ponto.longitude]}
      radius={10}
      pathOptions={{ color: '#ffffff', weight: 3, fillColor: '#0f6b5c', fillOpacity: 1 }}
    >
      <Tooltip direction="top" offset={[0, -10]}>
        Local da moradia
      </Tooltip>
    </CircleMarker>
  );
}
