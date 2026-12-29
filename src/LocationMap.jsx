
import { useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  useMapEvents,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const markerIcon = new L.Icon({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function MapClick({ position, setPosition }) {
  useMapEvents({
    click(event) {
      setPosition([
        event.latlng.lat,
        event.latlng.lng,
      ]);
    },
  });

  return position ? (
    <Marker position={position} icon={markerIcon} />
  ) : null;
}

function MapCenter({ position }) {
  const map = useMap();

  if (position) {
    map.flyTo(position, 16);
  }

  return null;
}

export default function LocationMap({ onLocationSelect }) {
  const [position, setPosition] = useState(null);

  const [mapCenter] = useState([17.385, 78.4867]);

  function selectLocation(newPosition) {
    setPosition(newPosition);
    onLocationSelect({
      latitude: newPosition[0],
      longitude: newPosition[1],
    });
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (result) => {
        selectLocation([
          result.coords.latitude,
          result.coords.longitude,
        ]);
      },
      () => {
        alert("Unable to get your location. Please allow location access.");
      }
    );
  }

  return (
    <div style={{ margin: "15px 0" }}>
      <button
        type="button"
        onClick={useCurrentLocation}
        style={{
          padding: "12px 18px",
          background: "#0878d1",
          color: "white",
          border: "none",
          borderRadius: "7px",
          cursor: "pointer",
          marginBottom: "12px",
        }}
      >
        📍 Use My Current Location
      </button>

      <p>Click anywhere on the map to select the issue location.</p>

      <MapContainer
        center={mapCenter}
        zoom={12}
        style={{
          height: "350px",
          width: "100%",
          borderRadius: "12px",
          zIndex: 1,
        }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapClick
          position={position}
          setPosition={selectLocation}
        />

        <MapCenter position={position} />
      </MapContainer>

      {position && (
        <p style={{ color: "#15945b", fontWeight: "bold" }}>
          Selected: {position[0].toFixed(6)}, {position[1].toFixed(6)}
        </p>
      )}
    </div>
  );
}
