import { useEffect } from 'react';
import { QrPoster } from '../../components/qr/QrPoster';
import { useStore } from '../../context/StoreContext';
import { LoadingSpinner } from '../../components/common/LoadingSpinner';
import { updateSeo } from '../../lib/seo';

export function QrPage() {
  const { store, loading } = useStore();

  useEffect(() => {
    updateSeo({
      title: `QR Counter Poster — ${store.profile.name}`,
      description: `Printable A4/A5 QR code counter poster for ${store.profile.name}.`,
    });
  }, [store.profile.name]);

  if (loading) {
    return <LoadingSpinner label="Preparing QR poster..." />;
  }

  return <QrPoster />;
}
