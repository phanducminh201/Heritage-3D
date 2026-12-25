import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { HeritageAssistant } from './components/chatbot/HeritageAssistant';
import { FEATURED_BUILDING, getBuildingById } from './data/buildings';
import { BuildingDetailPage } from './pages/BuildingDetailPage';
import { HomePage } from './pages/HomePage';
import { IfcViewerPage } from './pages/IfcViewerPage';
import { ChatContextInfo } from './services/chatbotApi';

type AppRoute =
  | { page: 'home' }
  | { page: 'detail'; buildingId: string }
  | { page: 'viewer'; buildingId: string };

function parseLocation(pathname: string, search: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, '') || '/';

  if (normalized === '/viewer') {
    const params = new URLSearchParams(search);
    const buildingId = params.get('building')?.trim() || FEATURED_BUILDING.id;
    return { page: 'viewer', buildingId };
  }

  const detailMatch = normalized.match(/^\/buildings\/([^/]+)$/);
  if (detailMatch) {
    return {
      page: 'detail',
      buildingId: decodeURIComponent(detailMatch[1]),
    };
  }

  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    typeof window !== 'undefined'
      ? parseLocation(window.location.pathname, window.location.search)
      : { page: 'home' }
  );

  useEffect(() => {
    const handlePopState = () => {
      setRoute(parseLocation(window.location.pathname, window.location.search));
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((path: string) => {
    const url = new URL(path, window.location.origin);
    const fullPath = `${url.pathname}${url.search}`;
    if (`${window.location.pathname}${window.location.search}` !== fullPath) {
      window.history.pushState(null, '', fullPath);
    }
    setRoute(parseLocation(url.pathname, url.search));
  }, []);

  const handleNavigateHome = useCallback(() => {
    navigate('/');
  }, [navigate]);

  const handleSelectBuilding = useCallback(
    (buildingId: string) => {
      navigate(`/buildings/${encodeURIComponent(buildingId)}`);
    },
    [navigate]
  );

  const handleOpenViewer3D = useCallback(
    (buildingId?: string) => {
      if (buildingId) {
        navigate(`/viewer?building=${encodeURIComponent(buildingId)}`);
      } else {
        navigate(`/viewer?building=${encodeURIComponent(FEATURED_BUILDING.id)}`);
      }
    },
    [navigate]
  );

  const chatContext = useMemo<ChatContextInfo>(() => {
    if (route.page === 'detail' || route.page === 'viewer') {
      const currentBuilding = getBuildingById(route.buildingId);
      return {
        page: route.page,
        buildingId: route.buildingId,
        buildingName: currentBuilding?.name,
      };
    }
    return { page: 'home' };
  }, [route]);

  const renderPage = () => {
    if (route.page === 'viewer') {
      const building = getBuildingById(route.buildingId);
      return (
        <IfcViewerPage
          buildingId={route.buildingId}
          buildingName={building?.name}
          allowManualUpload={false}
        />
      );
    }

    if (route.page === 'detail') {
      return (
        <BuildingDetailPage
          buildingId={route.buildingId}
          onNavigateHome={handleNavigateHome}
          onOpenViewer3D={handleOpenViewer3D}
        />
      );
    }

    return (
      <HomePage
        onSelectBuilding={handleSelectBuilding}
        onNavigateHome={handleNavigateHome}
        onOpenViewer3D={() => handleOpenViewer3D(FEATURED_BUILDING.id)}
      />
    );
  };

  return (
    <>
      {renderPage()}
      <HeritageAssistant
        context={chatContext}
        offsetForFooter={route.page === 'home'}
      />
    </>
  );
}
