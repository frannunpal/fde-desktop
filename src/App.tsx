import { FdeDesktop } from '@fde-desktop/fde-core';
import { userApps } from '@presentation/Components/Window/AppRegistry';
import defaultWallpaper from '/Images/wallpaper.jpg';

function App() {
  return (
    <FdeDesktop
      customApps={userApps}
      defaultWallpaper={defaultWallpaper}
      initialApp="welcome"
      prefetchLoaders={[
        {
          id: 'dos-emulator',
          loader: () => import('@presentation/Components/Apps/DosEmulatorApp/DosEmulatorApp'),
        },
      ]}
    />
  );
}

export default App;
