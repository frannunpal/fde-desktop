import { type FC, useCallback, useState, useEffect } from 'react';
import { Badge, Button, Group, Paper, Radio, Slider, Stack, Text, TextInput } from '@mantine/core';
import { useSettingsStore } from '@presentation/Store/settingsStore';
import { AVAILABLE_FONTS, GOOGLE_FONTS_HREF } from '@/Shared/Constants/Fonts';
import { useFontDownload } from '@presentation/Hooks/useFontDownload';
import DownloadProgress from '@presentation/Components/Shared/DownloadProgress/DownloadProgress';
import { PRESET_COLORS } from '@/Shared/Constants/Colors';

const ERROR_COLOR = PRESET_COLORS[1];

const FontDownloadStatus: FC<{
  fontLabel: string;
  status: 'idle' | 'downloading' | 'done' | 'error';
  error: string | null;
  onDownload: () => void;
  isDownloaded: boolean;
}> = ({ fontLabel, status, error, onDownload, isDownloaded }) => {
  if (isDownloaded || status === 'done') return null;

  if (error) {
    return (
      <Badge color={ERROR_COLOR} variant="filled" size="sm" aria-label={`Download error: ${error}`}>
        error
      </Badge>
    );
  }

  return (
    <Button
      size="xs"
      variant="light"
      onClick={onDownload}
      loading={status === 'downloading'}
      aria-label={`Download ${fontLabel}`}
    >
      Download
    </Button>
  );
};

const FontSettings: FC = () => {
  const font = useSettingsStore(state => state.font);
  const setFont = useSettingsStore(state => state.setFont);
  const fontSize = useSettingsStore(state => state.fontSize);
  const setFontSize = useSettingsStore(state => state.setFontSize);
  const downloadedFonts = useSettingsStore(state => state.downloadedFonts);
  const markFontDownloaded = useSettingsStore(state => state.markFontDownloaded);

  const [activeDownload, setActiveDownload] = useState<string | null>(null);
  const fontDownload = useFontDownload(activeDownload);

  // Sync successful downloads to the settings store
  useEffect(() => {
    if (fontDownload.isSuccess && fontDownload.data?.success && activeDownload) {
      if (!downloadedFonts.includes(activeDownload)) {
        markFontDownloaded(activeDownload);
      }
    }
  }, [
    fontDownload.isSuccess,
    fontDownload.data,
    activeDownload,
    downloadedFonts,
    markFontDownloaded,
  ]);

  const handleDownloadFont = useCallback((fontName: string) => {
    setActiveDownload(fontName);
  }, []);

  const getFontStatus = (fontName: string): 'idle' | 'downloading' | 'done' | 'error' => {
    if (downloadedFonts.includes(fontName)) return 'done';
    if (activeDownload === fontName) {
      return fontDownload.progress.status;
    }
    return 'idle';
  };

  const getFontError = (fontName: string): string | null => {
    if (activeDownload === fontName) {
      return fontDownload.progress.error;
    }
    return null;
  };

  const handleDownloadCustomFont = useCallback((customName: string) => {
    const trimmed = customName.trim();
    if (!trimmed) return;
    const familyParam = trimmed.replace(/\s+/g, '+');
    const href = `https://fonts.googleapis.com/css2?family=${familyParam}&display=swap`;
    // Store with the actual font name (no prefix)
    (GOOGLE_FONTS_HREF as Record<string, string>)[trimmed] = href;
    setActiveDownload(trimmed);
  }, []);

  const availableFontValues = AVAILABLE_FONTS.map(f => f.value);
  const customFonts = downloadedFonts.filter(f => !availableFontValues.includes(f));

  return (
    <Stack gap="md" p="md">
      <Text fw={600} size="lg">
        Font
      </Text>
      <Text size="sm" c="dimmed">
        Changes the font across the entire desktop interface. Fonts must be downloaded before use.
      </Text>

      <Radio.Group value={font} onChange={setFont} aria-label="Font selection">
        <Stack gap="xs">
          {AVAILABLE_FONTS.map(f => {
            const hasGoogleFont = !!GOOGLE_FONTS_HREF[f.value];
            const isDownloaded = downloadedFonts.includes(f.value);
            const status = getFontStatus(f.value);
            const error = getFontError(f.value);
            const isReady = !hasGoogleFont || isDownloaded || status === 'done';

            return (
              <Paper key={f.value} p="sm" withBorder radius="md">
                <Stack gap="xs">
                  <Group justify="space-between">
                    <Radio
                      value={f.value}
                      label={f.label}
                      aria-label={f.label}
                      disabled={!isReady}
                    />
                    <Group gap="xs" align="center">
                      {isReady && (
                        <Text size="sm" c="dimmed" style={{ fontFamily: f.stack }}>
                          AaBbCcDd
                        </Text>
                      )}
                      {hasGoogleFont && (
                        <FontDownloadStatus
                          fontLabel={f.label}
                          status={status}
                          error={error}
                          onDownload={() => handleDownloadFont(f.value)}
                          isDownloaded={isDownloaded}
                        />
                      )}
                    </Group>
                  </Group>
                  {hasGoogleFont && status === 'downloading' && (
                    <DownloadProgress state={fontDownload.progress} />
                  )}
                </Stack>
              </Paper>
            );
          })}
          {customFonts.map(fontName => (
            <Paper key={fontName} p="sm" withBorder radius="md">
              <Group justify="space-between">
                <Radio value={fontName} label={fontName} aria-label={fontName} />
                <Text size="sm" c="dimmed" style={{ fontFamily: `"${fontName}"` }}>
                  AaBbCcDd
                </Text>
              </Group>
            </Paper>
          ))}
        </Stack>
      </Radio.Group>

      <Paper p="sm" withBorder radius="md">
        <Stack gap="xs">
          <Group justify="space-between">
            <Text size="sm" fw={500}>
              Font Size
            </Text>
            <Text size="sm" c="dimmed">
              {fontSize}px
            </Text>
          </Group>
          <Slider
            value={fontSize}
            onChange={setFontSize}
            min={10}
            max={24}
            step={1}
            marks={[{ value: 10 }, { value: 14 }, { value: 18 }, { value: 20 }, { value: 24 }]}
            aria-label="Font size"
          />
        </Stack>
      </Paper>

      <CustomFontDownloader
        onDownload={handleDownloadCustomFont}
        activeDownload={activeDownload}
        fontDownload={fontDownload}
      />
    </Stack>
  );
};

interface CustomFontDownloaderProps {
  onDownload: (name: string) => void;
  activeDownload: string | null;
  fontDownload: ReturnType<typeof useFontDownload>;
}

const CustomFontDownloader: FC<CustomFontDownloaderProps> = ({
  onDownload,
  activeDownload,
  fontDownload,
}) => {
  const [customFontName, setCustomFontName] = useState('');

  const isActive = activeDownload === customFontName.trim();
  const status = isActive ? fontDownload.progress.status : 'idle';
  const hasError = isActive && fontDownload.progress.status === 'error';

  const handleNameChange = useCallback(
    (value: string) => {
      setCustomFontName(value);
      if (hasError) {
        fontDownload.reset?.();
      }
    },
    [hasError, fontDownload],
  );

  const handleDownloadClick = useCallback(() => {
    onDownload(customFontName);
  }, [customFontName, onDownload]);

  const isSuccess = isActive && status === 'done';

  return (
    <Paper p="sm" withBorder radius="md">
      <Stack gap="xs">
        <Text size="sm" fw={500}>
          Download a font by name{' '}
          <a href="https://fonts.google.com/" target="_blank" rel="noreferrer">
            (From Google Fonts)
          </a>
        </Text>
        <Group gap="xs" align="flex-start">
          <TextInput
            placeholder="e.g. Open Sans"
            value={customFontName}
            onChange={e => handleNameChange(e.currentTarget.value)}
            style={{ flex: 1 }}
            aria-label="Custom font name"
            error={
              hasError
                ? "Font didn't download successfully. Try again with the correct name"
                : undefined
            }
          />
          <Button
            onClick={handleDownloadClick}
            disabled={!customFontName.trim() || status === 'downloading'}
            loading={status === 'downloading'}
            aria-label="Download custom font"
            style={{ marginTop: hasError ? 0 : undefined }}
          >
            Download
          </Button>
        </Group>
        {status === 'downloading' && <DownloadProgress state={fontDownload.progress} />}
        {isSuccess && (
          <Text size="xs" c="dimmed">
            Downloaded successfully.
          </Text>
        )}
      </Stack>
    </Paper>
  );
};

export default FontSettings;
