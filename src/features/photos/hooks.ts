import { useCallback, useState } from 'react';
import { useAuth } from '@/features/auth';
import { useAsyncData } from '@/hooks/useAsyncData';
import { addPhotos, listPhotos, removePhoto, type PickedAsset, type PlantPhoto } from './store';

/** The signed-in user's photos of a plant, with add and remove that update the list. */
export function usePlantPhotos(plantId: string | null) {
  const userId = useAuth().session?.user.id ?? null;
  const { data, loading, error, reload, refresh } = useAsyncData(
    () => (plantId && userId ? listPhotos(userId, plantId) : Promise.resolve([])),
    `${userId ?? ''}:${plantId ?? ''}`,
  );
  // Hides a deleted photo at once, while the refreshed list is on its way.
  const [removed, setRemoved] = useState<ReadonlySet<string>>(new Set());
  const photos: PlantPhoto[] = (data ?? []).filter((p) => !removed.has(p.id));
  const add = useCallback(
    async (assets: PickedAsset[]) => {
      if (!plantId || !userId) return { added: [], failed: assets.length };
      try {
        return await addPhotos(userId, plantId, assets);
      } finally {
        refresh();
      }
    },
    [userId, plantId, refresh],
  );
  const remove = useCallback(
    async (id: string) => {
      if (!userId) return;
      await removePhoto(userId, id);
      setRemoved((prev) => new Set(prev).add(id));
      refresh();
    },
    [userId, refresh],
  );
  return { photos, count: photos.length, loading, error, reload, refresh, add, remove };
}
