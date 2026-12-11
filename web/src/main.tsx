import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MapPage } from './MapPage';
import { store } from './store';
import 'leaflet/dist/leaflet.css';
import './index.css';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter basename={base || undefined}>
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/route/:routeId" element={<MapPage />} />
        </Routes>
      </BrowserRouter>
    </Provider>
  </StrictMode>
);
