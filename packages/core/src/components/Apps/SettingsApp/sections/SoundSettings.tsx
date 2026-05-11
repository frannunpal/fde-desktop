import { type FC, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Button,
  Group,
  Radio,
  Slider,
  Stack,
  Switch,
  Text,
  ActionIcon,
  Box,
  Loader,
} from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { useFiIconElement } from '../../../../hooks/useDynamicIcon';
import { useSettingsStore } from '../../../../stores/settingsStore';
import { useSound, BUILT_IN_SOUNDS } from '../../../../hooks/useSound';
import { FilePickerModal } from '../../../Shared/FilePickerApp/FilePickerApp';
import { fileSystem } from '../../../../stores/desktopStore';
import SettingsSection from '../../../Shared/SettingsSection/SettingsSection';
import type { FileNode } from '../../../../interfaces/FileNode';
import classes from '../SettingsApp.module.css';

const SoundSettings: FC = () => {
  const { t } = useTranslation('settings');
  const soundSettings = useSettingsStore(state => state.sound);
  const setSoundEnabled = useSettingsStore(state => state.setSoundEnabled);
  const setNotificationSound = useSettingsStore(state => state.setNotificationSound);
  const setCustomSoundUrl = useSettingsStore(state => state.setCustomSoundUrl);
  const setSoundVolume = useSettingsStore(state => state.setSoundVolume);

  const { play, stop, isPlaying, preload, isLoaded, getBuiltInSoundIds } = useSound();

  const playIcon = useFiIconElement('FiPlay', { size: 14 });
  const squareIcon = useFiIconElement('FiSquare', { size: 14 });
  const volumeIcon = useFiIconElement('FiVolume2', { size: 16 });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [previewingSound, setPreviewingSound] = useState<string | null>(null);
  const [readySounds, setReadySounds] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(false);

  const builtInSoundIds = useMemo(() => getBuiltInSoundIds(), [getBuiltInSoundIds]);

  // Preload all built-in sounds once on mount
  useEffect(() => {
    mountedRef.current = true;

    const loadSounds = async () => {
      for (const soundId of builtInSoundIds) {
        try {
          await preload(soundId);
          if (mountedRef.current) {
            setReadySounds(prev => new Set(prev).add(soundId));
          }
        } catch {
          // Ignore preload errors
        }
      }
    };

    loadSounds();

    return () => {
      mountedRef.current = false;
    };
  }, [builtInSoundIds, preload]);

  // Preload custom sound if exists
  useEffect(() => {
    if (!soundSettings.customSoundUrl) return;
    const url = soundSettings.customSoundUrl;

    const loadCustom = async () => {
      try {
        await preload(url);
        if (mountedRef.current) {
          setReadySounds(prev => new Set(prev).add(url));
        }
      } catch {
        // Ignore preload errors
      }
    };

    loadCustom();
  }, [soundSettings.customSoundUrl, preload]);

  const handlePlayPreview = useCallback(
    (soundId: string) => {
      if (previewingSound === soundId && isPlaying()) {
        stop();
        setPreviewingSound(null);
      } else {
        const soundUrl =
          soundId === 'custom' ? soundSettings.customSoundUrl : BUILT_IN_SOUNDS[soundId];

        if (soundUrl && isLoaded(soundUrl)) {
          play(soundUrl, soundSettings.volume);
          setPreviewingSound(soundId);
        }
      }
    },
    [
      previewingSound,
      isPlaying,
      stop,
      play,
      soundSettings.customSoundUrl,
      soundSettings.volume,
      isLoaded,
    ],
  );

  const handleSoundChange = useCallback(
    (value: string) => {
      setNotificationSound(value);
      if (previewingSound) {
        stop();
        setPreviewingSound(null);
      }
    },
    [setNotificationSound, previewingSound, stop],
  );

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const idbUrl = await fileSystem.saveBlob(file);
        setCustomSoundUrl(idbUrl);
        setNotificationSound('custom');
      } catch (err) {
        console.error('[SoundSettings] Failed to save custom sound:', err);
      }
    },
    [setCustomSoundUrl, setNotificationSound],
  );

  const handleFsSoundSelect = useCallback(
    (node: FileNode) => {
      const soundUrl = node.url?.startsWith('idb://') ? node.url : null;
      if (soundUrl) {
        setCustomSoundUrl(soundUrl);
        setNotificationSound('custom');
      }
      setPickerOpen(false);
    },
    [setCustomSoundUrl, setNotificationSound],
  );

  const handleVolumeChange = useCallback(
    (value: number) => {
      setSoundVolume(value);
    },
    [setSoundVolume],
  );

  const getSoundDisplayName = useCallback(
    (soundId: string) => {
      if (soundId === 'custom') {
        return 'Custom';
      }
      return t(`sound.${soundId}`, {
        defaultValue: soundId.charAt(0).toUpperCase() + soundId.slice(1),
      });
    },
    [t],
  );

  const customSoundName = soundSettings.customSoundUrl
    ? (soundSettings.customSoundUrl.split('/').pop() ?? t('sound.custom'))
    : t('sound.noCustomSound');

  const isReady = (soundId: string): boolean => {
    if (soundId === 'custom') {
      const url = soundSettings.customSoundUrl;
      return url ? readySounds.has(url) : false;
    }
    return readySounds.has(soundId);
  };

  const canPlay = (soundId: string): boolean => {
    if (soundId === 'custom') {
      const url = soundSettings.customSoundUrl;
      if (!url) return false;
      return isLoaded(url);
    }
    return isLoaded(BUILT_IN_SOUNDS[soundId]);
  };

  return (
    <SettingsSection title={t('sound.title')}>
      <Stack gap="md">
        {/* Enable/Disable toggle */}
        <Switch
          label={t('sound.enabled')}
          checked={soundSettings.enabled}
          onChange={e => setSoundEnabled(e.currentTarget.checked)}
        />

        {/* Sound selection */}
        <Box>
          <Text size="sm" fw={500} mb="xs">
            {t('sound.builtIn')}
          </Text>
          <Stack gap="xs">
            {builtInSoundIds.map(soundId => (
              <Group key={soundId} gap="xs">
                <Radio
                  value={soundId}
                  label={getSoundDisplayName(soundId)}
                  checked={soundSettings.notificationSound === soundId}
                  onChange={() => handleSoundChange(soundId)}
                  disabled={!soundSettings.enabled}
                />
                <ActionIcon
                  variant="subtle"
                  size="sm"
                  onClick={() => handlePlayPreview(soundId)}
                  disabled={!soundSettings.enabled || !canPlay(soundId)}
                  aria-label={`Play ${soundId} preview`}
                >
                  {!isReady(soundId) ? (
                    <Loader size={14} />
                  ) : previewingSound === soundId && isPlaying() ? (
                    squareIcon
                  ) : (
                    playIcon
                  )}
                </ActionIcon>
              </Group>
            ))}

            {/* Custom sound option */}
            <Group gap="xs">
              <Radio
                value="custom"
                label={customSoundName}
                checked={soundSettings.notificationSound === 'custom'}
                onChange={() => handleSoundChange('custom')}
                disabled={!soundSettings.enabled || !soundSettings.customSoundUrl}
              />
              {soundSettings.customSoundUrl && (
                <ActionIcon
                  variant="subtle"
                  size="sm"
                  onClick={() => handlePlayPreview('custom')}
                  disabled={!soundSettings.enabled || !canPlay('custom')}
                  aria-label={t('sound.previewLabel')}
                >
                  {!isReady('custom') ? (
                    <Loader size={14} />
                  ) : previewingSound === 'custom' && isPlaying() ? (
                    squareIcon
                  ) : (
                    playIcon
                  )}
                </ActionIcon>
              )}
            </Group>
          </Stack>
        </Box>

        {/* Upload buttons */}
        <Group>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className={classes.hiddenInput}
            onChange={handleFileChange}
            aria-label={t('sound.uploadFromDisk')}
          />
          <Button
            variant="light"
            onClick={() => setPickerOpen(true)}
            disabled={!soundSettings.enabled}
          >
            {t('sound.chooseFromFiles')}
          </Button>
          <Button
            variant="light"
            onClick={() => fileInputRef.current?.click()}
            disabled={!soundSettings.enabled}
          >
            {t('sound.uploadFromDisk')}
          </Button>
        </Group>

        {/* Volume slider */}
        <Box>
          <Group gap="xs" mb="xs">
            {volumeIcon}
            <Text size="sm" fw={500}>
              {t('sound.volume')} ({soundSettings.volume}%)
            </Text>
          </Group>
          <Slider
            value={soundSettings.volume}
            onChange={handleVolumeChange}
            min={0}
            max={100}
            disabled={!soundSettings.enabled}
            label={null}
          />
        </Box>
      </Stack>

      <FilePickerModal
        opened={pickerOpen}
        acceptedMimeTypes={['audio/*']}
        onConfirm={handleFsSoundSelect}
        onCancel={() => setPickerOpen(false)}
      />
    </SettingsSection>
  );
};

export default SoundSettings;
