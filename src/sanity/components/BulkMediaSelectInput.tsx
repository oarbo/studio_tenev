'use client';

import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  ArrayOfObjectsInputProps,
  set,
  useClient,
} from 'sanity';
import {
  Flex,
  Stack,
  Button,
  Text,
  TextInput,
  Dialog,
  Spinner,
  Box,
} from '@sanity/ui';
import { createImageUrlBuilder } from '@sanity/image-url';
import { projectId, dataset, apiVersion } from '../env';

const builder = createImageUrlBuilder({ projectId, dataset });

const ACCEPTED_TYPES = 'image/*,.svg,video/mp4,video/*';

interface SanityAssetItem {
  _id: string;
  _type?: string;
  mimeType?: string;
  url: string;
  originalFilename?: string;
  metadata?: {
    dimensions?: {
      width: number;
      height: number;
      aspectRatio: number;
    };
  };
}

function generateKey(): string {
  return Math.random().toString(36).substring(2, 12);
}

function isVideoAsset(assetType?: string, mimeType?: string, filename?: string): boolean {
  return (
    assetType === 'sanity.fileAsset' ||
    (typeof mimeType === 'string' && mimeType.startsWith('video/')) ||
    Boolean(filename?.match(/\.(mp4|webm|mov)$/i))
  );
}

function isSupportedUploadFile(file: File): boolean {
  const mime = (file.type || '').toLowerCase();
  const name = (file.name || '').toLowerCase();
  if (mime.startsWith('image/') || mime.startsWith('video/')) {
    return true;
  }
  return Boolean(
    name.match(/\.(jpe?g|png|webp|avif|gif|svg|mp4|webm|mov)$/i)
  );
}

const ImageBarIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="M21 16l-5-5L5 20" />
  </svg>
);

const UploadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 16V4" />
    <polyline points="7 9 12 4 17 9" />
    <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
  </svg>
);

const SearchIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <line x1="20" y1="20" x2="16.2" y2="16.2" />
  </svg>
);

function buildCarouselItemFromAsset(asset: {
  _id: string;
  _type?: string;
  mimeType?: string;
  originalFilename?: string;
}) {
  if (isVideoAsset(asset._type, asset.mimeType, asset.originalFilename)) {
    return {
      _type: 'carouselVideo',
      _key: generateKey(),
      video: {
        _type: 'file',
        asset: {
          _type: 'reference',
          _ref: asset._id,
        },
      },
      alt: '',
    };
  }

  return {
    _type: 'image',
    _key: generateKey(),
    asset: {
      _type: 'reference',
      _ref: asset._id,
    },
    alt: '',
  };
}

/**
 * Rasjonalisert medieopplaster for Toppkarusell og Sidebygger-karusell:
 * - Beholder Sanity sin originale listevisning (sortering, redigering, sletting)
 * - Erstatter «+ Add item» / «+ Add multiple» med én samlet dra-/lim-inn-linje
 *   som støtter flere samtidige filer (bilde, SVG, PDF, MP4) + «Upload» og «Select» fra arkivet
 */
export default function BulkMediaSelectInput(props: ArrayOfObjectsInputProps) {
  const { value = [], onChange, readOnly } = props;
  const client = useClient({ apiVersion });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const valueRef = useRef(value);
  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<SanityAssetItem[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [selectedAssetIds, setSelectedAssetIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');

  const uploadFiles = useCallback(
    async (fileList: File[]) => {
      if (readOnly) return;
      const validFiles = fileList.filter(isSupportedUploadFile);
      if (validFiles.length === 0) {
        setUploadError('Støttede formater: bilde, SVG og MP4.');
        return;
      }

      setUploadError(null);
      setUploadProgress({ done: 0, total: validFiles.length });

      const newItems: ReturnType<typeof buildCarouselItemFromAsset>[] = [];
      let failed = 0;

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        const mime = (file.type || '').toLowerCase();
        const isFileAsset =
          mime.startsWith('video/') ||
          Boolean(file.name?.toLowerCase().match(/\.(mp4|webm|mov)$/i));

        try {
          const uploaded = await client.assets.upload(
            isFileAsset ? 'file' : 'image',
            file,
            { filename: file.name }
          );
          newItems.push(
            buildCarouselItemFromAsset({
              _id: uploaded._id,
              _type: uploaded._type,
              mimeType: uploaded.mimeType || file.type,
              originalFilename: uploaded.originalFilename || file.name,
            })
          );
        } catch (err) {
          failed += 1;
          console.error(`Kunne ikke laste opp ${file.name}:`, err);
        }
        setUploadProgress({ done: i + 1, total: validFiles.length });
      }

      if (newItems.length > 0) {
        const next = [...(valueRef.current || []), ...newItems];
        onChange(set(next));
      }

      if (failed > 0) {
        setUploadError(`Kunne ikke laste opp ${failed} av ${validFiles.length} fil(er).`);
      }
      setUploadProgress(null);
    },
    [client, onChange, readOnly]
  );

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length > 0) {
      void uploadFiles(files);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    if (readOnly) return;
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const files = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (files.length > 0) {
      void uploadFiles(files);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (readOnly) return;
    const files = e.clipboardData?.files ? Array.from(e.clipboardData.files) : [];
    if (files.length > 0) {
      e.preventDefault();
      void uploadFiles(files);
    }
  };

  const openLibraryPicker = useCallback(async () => {
    setIsPickerOpen(true);
    setIsLoadingLibrary(true);
    setSelectedAssetIds(new Set());
    setSearchQuery('');

    try {
      const query = `*[_type in ["sanity.imageAsset", "sanity.fileAsset"] && (!defined(mimeType) || mimeType match "image/*" || mimeType match "video/*")] | order(_createdAt desc)[0...300] {
        _id,
        _type,
        mimeType,
        url,
        originalFilename,
        metadata {
          dimensions {
            width,
            height,
            aspectRatio
          }
        }
      }`;
      const assets = await client.fetch<SanityAssetItem[]>(query);
      setLibraryAssets(assets || []);
    } catch (err) {
      console.error('Kunne ikke hente medier fra arkivet:', err);
    } finally {
      setIsLoadingLibrary(false);
    }
  }, [client]);

  const toggleAssetSelection = (assetId: string) => {
    setSelectedAssetIds((prev) => {
      const next = new Set(prev);
      if (next.has(assetId)) next.delete(assetId);
      else next.add(assetId);
      return next;
    });
  };

  const addSelectedAssetsToCarousel = () => {
    if (selectedAssetIds.size === 0) {
      setIsPickerOpen(false);
      return;
    }

    const selectedItems = libraryAssets.filter((a) => selectedAssetIds.has(a._id));
    const newItems = selectedItems.map((asset) =>
      buildCarouselItemFromAsset({
        _id: asset._id,
        _type: asset._type,
        mimeType: asset.mimeType,
        originalFilename: asset.originalFilename,
      })
    );

    const next = [...(value || []), ...newItems];
    onChange(set(next));
    setIsPickerOpen(false);
  };

  const filteredLibraryAssets = libraryAssets.filter((a) => {
    if (!searchQuery) return true;
    const term = searchQuery.toLowerCase();
    return (a.originalFilename || '').toLowerCase().includes(term);
  });

  const isUploading = uploadProgress !== null;

  // Samlet dra-og-slipp-linje som erstatter «+ Add item» og «+ Add multiple»
  const CustomArrayFunctions = useCallback(
    () => (
      <div style={{ width: '100%' }}>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES}
          onChange={handleFileInputChange}
          style={{ display: 'none' }}
          disabled={readOnly || isUploading}
        />

        <div
          tabIndex={readOnly ? -1 : 0}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onPaste={handlePaste}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '10px 14px',
            borderRadius: 3,
            border: isDragOver
              ? '1px dashed #2563eb'
              : '1px solid var(--card-border-color, #d4d8df)',
            backgroundColor: isDragOver
              ? 'rgba(37, 99, 235, 0.05)'
              : 'var(--card-bg-color, #ffffff)',
            boxSizing: 'border-box',
            transition: 'border-color 120ms ease, background-color 120ms ease',
            outline: 'none',
          }}
        >
          <Flex align="center" gap={3} style={{ minWidth: 0, color: 'var(--card-muted-fg-color, #5c6370)' }}>
            {isUploading ? <Spinner muted size={1} /> : <ImageBarIcon />}
            <Text size={1} muted textOverflow="ellipsis">
              {isUploading
                ? `Laster opp ${uploadProgress.done} av ${uploadProgress.total}…`
                : isDragOver
                ? 'Slipp filene her for å legge dem til'
                : 'Dra eller lim inn bilde, SVG eller MP4 her'}
            </Text>
          </Flex>

          <Flex align="center" gap={1} style={{ flexShrink: 0 }}>
            <Button
              type="button"
              mode="bleed"
              padding={2}
              fontSize={1}
              icon={UploadIcon}
              text="Upload"
              disabled={readOnly || isUploading}
              onClick={() => fileInputRef.current?.click()}
              title="Last opp én eller flere filer fra maskinen"
            />
            <Button
              type="button"
              mode="bleed"
              padding={2}
              fontSize={1}
              icon={SearchIcon}
              text="Select"
              disabled={readOnly || isUploading}
              onClick={openLibraryPicker}
              title="Velg én eller flere filer fra mediearkivet"
            />
          </Flex>
        </div>

        {uploadError && (
          <Box paddingTop={2}>
            <Text size={0} style={{ color: 'var(--card-badge-critical-dot-color, #e5484d)' }}>
              {uploadError}
            </Text>
          </Box>
        )}
      </div>
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isDragOver, isUploading, openLibraryPicker, readOnly, uploadError, uploadProgress]
  );

  return (
    <>
      {props.renderDefault({
        ...props,
        arrayFunctions: CustomArrayFunctions as ArrayOfObjectsInputProps['arrayFunctions'],
      })}

      {/* DIALOG: Velg én eller flere filer fra Sanity Mediebibliotek */}
      {isPickerOpen && (
        <Dialog
          header="Velg filer fra mediebiblioteket"
          id="bulk-media-picker"
          onClose={() => setIsPickerOpen(false)}
          width={4}
          footer={
            <Flex justify="space-between" align="center" padding={3}>
              <Text size={1} weight="medium">
                {selectedAssetIds.size} fil{selectedAssetIds.size !== 1 ? 'er' : ''} markert
              </Text>
              <Flex gap={2}>
                {selectedAssetIds.size > 0 && (
                  <Button
                    type="button"
                    text="Fjern markering"
                    mode="bleed"
                    onClick={() => setSelectedAssetIds(new Set())}
                  />
                )}
                <Button
                  type="button"
                  text="Avbryt"
                  mode="ghost"
                  onClick={() => setIsPickerOpen(false)}
                />
                <Button
                  type="button"
                  text={`Legg til valgte (${selectedAssetIds.size})`}
                  tone="primary"
                  onClick={addSelectedAssetsToCarousel}
                  disabled={selectedAssetIds.size === 0}
                />
              </Flex>
            </Flex>
          }
        >
          <Box padding={4}>
            <Stack space={3}>
              <TextInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.currentTarget.value)}
                placeholder="Søk i filnavn..."
              />

              {isLoadingLibrary ? (
                <Flex justify="center" align="center" padding={5}>
                  <Spinner size={3} />
                </Flex>
              ) : filteredLibraryAssets.length === 0 ? (
                <Box padding={4} style={{ textAlign: 'center' }}>
                  <Text size={1} muted>
                    Ingen filer funnet i arkivet.
                  </Text>
                </Box>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gridAutoRows: '220px',
                    gap: '16px',
                    maxHeight: '65vh',
                    overflowY: 'auto',
                    padding: '8px',
                  }}
                >
                  {filteredLibraryAssets.map((asset) => {
                    const isSelected = selectedAssetIds.has(asset._id);
                    const isVideo = isVideoAsset(asset._type, asset.mimeType, asset.originalFilename);

                    let thumb: string | null = null;
                    if (!isVideo) {
                      try {
                        thumb = builder.image(asset._id).width(500).auto('format').url();
                      } catch {
                        thumb = null;
                      }
                    }

                    const dims = asset.metadata?.dimensions;
                    const dimLabel = dims
                      ? `${dims.width} × ${dims.height}`
                      : isVideo
                      ? 'Video (MP4)'
                      : null;

                    return (
                      <div
                        key={asset._id}
                        onClick={() => toggleAssetSelection(asset._id)}
                        style={{
                          height: '220px',
                          border: isSelected ? '2px solid #2563eb' : '1px solid #cbd5e1',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          backgroundColor: '#ffffff',
                          display: 'flex',
                          flexDirection: 'column',
                          overflow: 'hidden',
                          userSelect: 'none',
                          boxShadow: isSelected ? '0 0 0 2px #93c5fd' : '0 1px 3px rgba(0,0,0,0.05)',
                          position: 'relative',
                          boxSizing: 'border-box',
                        }}
                      >
                        <div
                          style={{
                            height: '165px',
                            minHeight: '165px',
                            maxHeight: '165px',
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#f8fafc',
                            padding: '8px',
                            position: 'relative',
                            boxSizing: 'border-box',
                            flexShrink: 0,
                          }}
                        >
                          {isVideo ? (
                            <video
                              src={asset.url}
                              muted
                              playsInline
                              style={{
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain',
                                display: 'block',
                              }}
                            />
                          ) : (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={thumb || asset.url}
                              alt={asset.originalFilename || ''}
                              style={{
                                maxWidth: '100%',
                                maxHeight: '100%',
                                objectFit: 'contain',
                                display: 'block',
                              }}
                            />
                          )}

                          <div
                            style={{
                              position: 'absolute',
                              top: 8,
                              right: 8,
                              width: 24,
                              height: 24,
                              minWidth: 24,
                              minHeight: 24,
                              flexShrink: 0,
                              borderRadius: '50%',
                              backgroundColor: isSelected ? '#2563eb' : 'rgba(255, 255, 255, 0.9)',
                              border: isSelected ? 'none' : '1.5px solid #94a3b8',
                              color: '#ffffff',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: 13,
                              fontWeight: 'bold',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                            }}
                          >
                            {isSelected ? '✓' : ''}
                          </div>
                        </div>

                        <div
                          style={{
                            height: '55px',
                            padding: '6px 10px',
                            borderTop: '1px solid #e2e8f0',
                            backgroundColor: '#ffffff',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'center',
                            boxSizing: 'border-box',
                            flexShrink: 0,
                          }}
                        >
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 500,
                              color: '#0f172a',
                              textOverflow: 'ellipsis',
                              overflow: 'hidden',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {asset.originalFilename || 'Fil'}
                          </div>
                          {dimLabel && (
                            <div style={{ fontSize: 11, color: '#64748b', marginTop: 2 }}>
                              {dimLabel}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </Stack>
          </Box>
        </Dialog>
      )}
    </>
  );
}
