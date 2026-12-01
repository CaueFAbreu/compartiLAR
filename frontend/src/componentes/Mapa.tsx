import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import L, { type LeafletEventHandlerFnMap } from 'leaflet';
import { useEffect, type ReactNode } from 'react';
import { Circle, CircleMarker, MapContainer, Marker, Pane, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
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
      {/* Camada própria, abaixo dos marcadores de preço (600): o nome do campus nunca cobre um preço. */}
      <Pane name="campi" style={{ zIndex: 450 }}>
        {campi.map((c) => (
          <CircleMarker
            key={c.id}
            center={[c.latitude, c.longitude]}
            radius={9}
            pathOptions={{ color: '#17211f', weight: 2, fillColor: '#ffffff', fillOpacity: 1 }}
          >
            <Tooltip permanent direction="top" offset={[0, -8]} pane="campi">
              Campus {c.nome}
            </Tooltip>
          </CircleMarker>
        ))}
      </Pane>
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
  eventos,
  children,
}: {
  latitude: number;
  longitude: number;
  texto: string;
  ativo?: boolean;
  eventos?: LeafletEventHandlerFnMap;
  children?: ReactNode;
}) {
  const icone = L.divIcon({ className: '', html: `<span class="marcador-preco${ativo ? ' ativo' : ''}">${texto}</span>`, iconSize: [0, 0] });
  return (
    <Marker position={[latitude, longitude]} icon={icone} eventHandlers={eventos} keyboard riseOnHover>
      {children}
    </Marker>
  );
}

/** Bolha com a quantidade de moradias de um grupo; clicar aproxima o mapa e separa os preços. */
function iconeGrupo(grupo: { getChildCount(): number }) {
  const n = grupo.getChildCount();
  return L.divIcon({
    className: '',
    html: `<span class="grupo-mapa" title="${n} moradias: clique para aproximar">${n}</span>`,
    iconSize: [40, 40],
  });
}

/** Agrupa marcadores de preço próximos, para que não fiquem empilhados e ilegíveis (US08). */
export function GrupoMarcadores({ children }: { children: ReactNode }) {
  return (
    <MarkerClusterGroup maxClusterRadius={60} showCoverageOnHover={false} iconCreateFunction={iconeGrupo}>
      {children}
    </MarkerClusterGroup>
  );
}

/** Enquadra o mapa para mostrar todos os pontos (com folga), refeito quando os pontos mudam. */
export function EnquadrarPontos({ pontos }: { pontos: { latitude: number; longitude: number }[] }) {
  const mapa = useMap();
  const chave = pontos.map((p) => `${p.latitude},${p.longitude}`).join(';');
  useEffect(() => {
    if (!chave) return;
    const limites = L.latLngBounds(chave.split(';').map((par) => par.split(',').map(Number) as [number, number]));
    mapa.fitBounds(limites, { padding: [48, 48], maxZoom: 15 });
  }, [mapa, chave]);
  return null;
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
