import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { View } from '@/components/Themed';
import PlantCatalogScreen from './plants/catalog';
// The Catalog tab has no header, so it keeps the screen below the status bar itself. The same
// screen is pushed from "Add Plant" in the Plants stack, whose header does that.
export default function CatalogTab() {
  const { top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: top }}>
      <PlantCatalogScreen />
    </View>
  );
}
