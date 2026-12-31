'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  FieldSetMember,
  MemberField,
  MemberFieldSet,
  ObjectInputProps,
  PatchEvent,
  set,
  unset,
  useClient,
} from 'sanity';
import {
  Box,
  Button,
  Card,
  Dialog,
  Flex,
  Spinner,
  Stack,
  Text,
  TextInput,
} from '@sanity/ui';
import { createImageUrlBuilder } from '@sanity/image-url';
import { apiVersion, dataset, projectId } from '../env';

const builder = createImageUrlBuilder({ projectId, dataset });

const ACCEPTED_TYPES = 'image/*,.svg,video/mp4,video/*';

interface MediaOverrideValue {
  item?: { _type: 'reference'; _ref: string };
  linkTarget?: { _type: 'reference'; _ref: string };
  disableLink?: boolean;
  overrideImage?: {
    _type: 'image';
    asset?: { _type: 'reference'; _ref: string };
    alt?: string;
    hotspot?: unknown;
    crop?: unknown;
  };
  overrideVideo?: {
    _type: 'file';
    asset?: { _type: 'reference'; _ref: string };
  };
}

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
    };
  };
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

function isVideoAsset(assetType?: string, mimeType?: string, filename?: string): boolean {
  return (
    assetType === 'sanity.fileAsset' ||
    (typeof mimeType === 'string' && mimeType.startsWith('video/')) ||
    Boolean(filename?.match(/\.(mp4|webm|mov)$/i))
  );
}

/**
 * Kombinert opplaster for Landing Page-saker:
 * Slår sammen «Overstyr bilde» og «Overstyr med videosnutt» i én enkel linje
 * med dra-og-slipp, lim inn, «Upload» og «Select» fra mediearkivet.
 */
export default function LandingMediaOverrideInput(props: ObjectInputProps<MediaOverrideValue>) {
  const { value, onChange, readOnly, members, renderInput, renderItem, renderPreview, renderField } = props;
  const client = useClient({ apiVersion });
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [previewVideoUrl, setPreviewVideoUrl] = useState<string | null>(null);

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [libraryAssets, setLibraryAssets] = useState<SanityAssetItem[]>([]);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const imageRef = value?.overrideImage?.asset?._ref;
  const videoRef = value?.overrideVideo?.asset?._ref;
  const itemRef = value?.item?._ref;
  const linkTargetRef = value?.linkTarget?._ref;
  const disableLink = Boolean(value?.disableLink);
  const prevItemRef = useRef<string | undefined>(itemRef);

  // Sett «Lenk til» automatisk til samme sak (prosjekt → prosjekt, nyhet → nyhet)
  // som standard, så brukeren tydelig ser hvor saken lenker og selv kan endre den.
  useEffect(() => {
    if (readOnly) return;
    const prevRef = prevItemRef.current;
    prevItemRef.current = itemRef;

    if (!itemRef || disableLink) return;

    const shouldSyncDefault = !linkTargetRef || (prevRef && prevRef !== itemRef && linkTargetRef === prevRef);
    if (shouldSyncDefault && linkTargetRef !== itemRef) {
      onChange(set({ _type: 'reference', _ref: itemRef }, ['linkTarget']));
    }
  }, [disableLink, itemRef, linkTargetRef, onChange, readOnly]);

  useEffect(() => {
    if (!videoRef) {
      Promise.resolve().then(() => setPreviewVideoUrl(null));
      return;
    }
    let cancelled = false;
    client
      .fetch<string | null>(`*[_id == $id][0].url`, { id: videoRef })
      .then((url) => {
        if (!cancelled) setPreviewVideoUrl(url || null);
      })
      .catch(() => {
        if (!cancelled) setPreviewVideoUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [client, videoRef]);

  const applyAsset = useCallback(
    (asset: { _id: string; _type?: string; mimeType?: string; originalFilename?: string }) => {
      if (isVideoAsset(asset._type, asset.mimeType, asset.originalFilename)) {
        onChange(
          PatchEvent.from([
            set(
              {
                _type: 'file',
                asset: { _type: 'reference', _ref: asset._id },
              },
              ['overrideVideo']
            ),
            unset(['overrideImage']),
          ])
        );
      } else {
        onChange(
          PatchEvent.from([
            set(
              {
                _type: 'image',
                asset: { _type: 'reference', _ref: asset._id },
              },
              ['overrideImage']
            ),
            unset(['overrideVideo']),
          ])
        );
      }
    },
    [onChange]
  );

  const uploadFile = useCallback(
    async (file: File) => {
      if (readOnly) return;
      const mime = (file.type || '').toLowerCase();
      const name = (file.name || '').toLowerCase();
      const isVideo =
        mime.startsWith('video/') || Boolean(name.match(/\.(mp4|webm|mov)$/i));
      const isImage =
        mime.startsWith('image/') ||
        Boolean(name.match(/\.(jpe?g|png|webp|avif|gif|svg)$/i));

      if (!isVideo && !isImage) {
        setUploadError('Støttede formater: bilde, SVG og MP4.');
        return;
      }

      setUploadError(null);
      setIsUploading(true);
      try {
        const uploaded = await client.assets.upload(
          isVideo ? 'file' : 'image',
          file,
          { filename: file.name }
        );
        applyAsset({
          _id: uploaded._id,
          _type: uploaded._type,
          mimeType: uploaded.mimeType || file.type,
          originalFilename: uploaded.originalFilename || file.name,
        });
      } catch (err) {
        console.error('Kunne ikke laste opp overstyrt media:', err);
        setUploadError('Kunne ikke laste opp filen.');
      } finally {
        setIsUploading(false);
      }
    },
    [applyAsset, client, readOnly]
  );

  const openLibraryPicker = useCallback(async () => {
    setIsPickerOpen(true);
    setIsLoadingLibrary(true);
    setSearchQuery('');
    try {
      const assets = await client.fetch<SanityAssetItem[]>(
        `*[_type in ["sanity.imageAsset", "sanity.fileAsset"] && (!defined(mimeType) || mimeType match "image/*" || mimeType match "video/*")] | order(_createdAt desc)[0...200] {
          _id,
          _type,
          mimeType,
          url,
          originalFilename,
          metadata { dimensions { width, height } }
        }`
      );
      setLibraryAssets(assets || []);
    } catch (err) {
      console.error('Kunne ikke hente mediearkiv:', err);
    } finally {
      setIsLoadingLibrary(false);
    }
  }, [client]);

  const handleClearOverride = () => {
    if (readOnly) return;
    onChange(PatchEvent.from([unset(['overrideImage']), unset(['overrideVideo'])]));
  };

  let imageThumbUrl: string | null = null;
  if (imageRef) {
    try {
      imageThumbUrl = builder.image(imageRef).width(800).auto('format').url();
    } catch {
      imageThumbUrl = null;
    }
  }

  const filteredAssets = libraryAssets.filter((a) => {
    if (!searchQuery) return true;
    return (a.originalFilename || '').toLowerCase().includes(searchQuery.toLowerCase());
  });

  // Render alle vanlige felt unntatt overrideImage/overrideVideo (som erstattes av den samlede opplasteren under)
  const standardMembers = members.filter(
    (m) =>
      (m.kind === 'field' && m.name !== 'overrideImage' && m.name !== 'overrideVideo') ||
      m.kind === 'fieldSet'
  );

  return (
    <Stack space={4}>
      {standardMembers.map((member) => {
        if (member.kind === 'field') {
          return (
            <MemberField
              key={member.key}
              member={member}
              renderInput={renderInput}
              renderField={renderField}
              renderItem={renderItem}
              renderPreview={renderPreview}
            />
          );
        }
        if (member.kind === 'fieldSet') {
          return (
            <MemberFieldSet
              key={member.key}
              member={member as FieldSetMember}
              renderInput={renderInput}
              renderField={renderField}
              renderItem={renderItem}
              renderPreview={renderPreview}
            />
          );
        }
        return null;
      })}

      {/* Kombinert bilde-/video-overstyring */}
      <Stack space={2}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              lineHeight: 1.3,
              color: 'var(--card-fg-color, #111827)',
            }}
          >
            Overstyr bilde eller video på forsiden (Valgfritt)
          </span>
          <span
            style={{
              fontSize: 13,
              lineHeight: 1.4,
              color: 'var(--card-muted-fg-color, #6b7280)',
            }}
          >
            La stå tomt for å bruke sakens eget bilde. Video (MP4) spilles av i loop uten lyd.
          </span>
        </div>

        {/* Aktiv forhåndsvisning */}
        {(imageThumbUrl || videoRef) && (
          <Card padding={2} radius={2} border>
            <Stack space={3}>
              <Flex justify="center" align="center" style={{ backgroundColor: '#f8fafc', borderRadius: 3, overflow: 'hidden', maxHeight: 220 }}>
                {videoRef ? (
                  previewVideoUrl ? (
                    <video
                      src={previewVideoUrl}
                      autoPlay
                      muted
                      loop
                      playsInline
                      style={{ maxHeight: 220, maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                    />
                  ) : (
                    <Box padding={4}>
                      <Spinner muted />
                    </Box>
                  )
                ) : (
                  imageThumbUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={imageThumbUrl}
                      alt={value?.overrideImage?.alt || ''}
                      style={{ maxHeight: 220, maxWidth: '100%', objectFit: 'contain', display: 'block' }}
                    />
                  )
                )}
              </Flex>

              {imageRef && (
                <TextInput
                  placeholder="Alternativ tekst (SEO og tilgjengelighet)"
                  value={value?.overrideImage?.alt || ''}
                  readOnly={readOnly}
                  onChange={(e) => {
                    const nextAlt = e.currentTarget.value;
                    onChange(set(nextAlt, ['overrideImage', 'alt']));
                  }}
                />
              )}

              {!readOnly && (
                <Flex justify="flex-end">
                  <Button
                    type="button"
                    mode="bleed"
                    tone="critical"
                    fontSize={1}
                    text="Fjern overstyring"
                    onClick={handleClearOverride}
                  />
                </Flex>
              )}
            </Stack>
          </Card>
        )}

        {/* Samlet dra-og-slipp-linje */}
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_TYPES}
          style={{ display: 'none' }}
          disabled={readOnly || isUploading}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (file) void uploadFile(file);
          }}
        />

        <div
          tabIndex={readOnly ? -1 : 0}
          onDragOver={(e) => {
            if (readOnly) return;
            e.preventDefault();
            e.stopPropagation();
            if (!isDragOver) setIsDragOver(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
              setIsDragOver(false);
            }
          }}
          onDrop={(e) => {
            if (readOnly) return;
            e.preventDefault();
            e.stopPropagation();
            setIsDragOver(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void uploadFile(file);
          }}
          onPaste={(e) => {
            if (readOnly) return;
            const file = e.clipboardData?.files?.[0];
            if (file) {
              e.preventDefault();
              void uploadFile(file);
            }
          }}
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
                ? 'Laster opp…'
                : isDragOver
                ? 'Slipp filen her'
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
            />
          </Flex>
        </div>

        {uploadError && (
          <Text size={0} style={{ color: 'var(--card-badge-critical-dot-color, #e5484d)' }}>
            {uploadError}
          </Text>
        )}
      </Stack>

      {/* Arkivvelger */}
      {isPickerOpen && (
        <Dialog
          header="Velg bilde eller video fra arkivet"
          id="landing-media-override-picker"
          onClose={() => setIsPickerOpen(false)}
          width={3}
        >
          <Box padding={4}>
            <Stack space={3}>
              <TextInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.currentTarget.value)}
                placeholder="Søk i filnavn…"
              />

              {isLoadingLibrary ? (
                <Flex justify="center" padding={5}>
                  <Spinner size={3} />
                </Flex>
              ) : filteredAssets.length === 0 ? (
                <Box padding={4}>
                  <Text size={1} muted align="center">
                    Ingen filer funnet.
                  </Text>
                </Box>
              ) : (
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))',
                    gap: 12,
                    maxHeight: '60vh',
                    overflowY: 'auto',
                  }}
                >
                  {filteredAssets.map((asset) => {
                    const isVideo = isVideoAsset(asset._type, asset.mimeType, asset.originalFilename);
                    let thumb: string | null = null;
                    if (!isVideo) {
                      try {
                        thumb = builder.image(asset._id).width(360).auto('format').url();
                      } catch {
                        thumb = null;
                      }
                    }
                    return (
                      <div
                        key={asset._id}
                        onClick={() => {
                          applyAsset(asset);
                          setIsPickerOpen(false);
                        }}
                        style={{
                          border: '1px solid #cbd5e1',
                          borderRadius: 6,
                          overflow: 'hidden',
                          cursor: 'pointer',
                          backgroundColor: '#fff',
                        }}
                      >
                        <div
                          style={{
                            height: 130,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            backgroundColor: '#f8fafc',
                            padding: 6,
                          }}
                        >
                          {isVideo ? (
                            <video
                              src={asset.url}
                              muted
                              playsInline
                              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                            />
                          ) : (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb || asset.url}
                              alt={asset.originalFilename || ''}
                              style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
                            />
                          )}
                        </div>
                        <div style={{ padding: '6px 8px', borderTop: '1px solid #e2e8f0' }}>
                          <div
                            style={{
                              fontSize: 11,
                              fontWeight: 500,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {asset.originalFilename || 'Fil'}
                          </div>
                          {isVideo && (
                            <div style={{ fontSize: 10, color: '#64748b' }}>Video (MP4)</div>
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
    </Stack>
  );
}
