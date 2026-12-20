'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { InputProps, set, unset, useClient } from 'sanity';
import { Box, Button, Dialog, Flex, Spinner, Stack, Text } from '@sanity/ui';
import { apiVersion } from '../env';

interface CropRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface ImageFieldValue {
  _type?: string;
  asset?: { _ref?: string; _id?: string };
  crop?: {
    _type?: string;
    top?: number;
    bottom?: number;
    left?: number;
    right?: number;
  };
  hotspot?: {
    _type?: string;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  };
}

interface AssetMeta {
  url: string;
  dimensions?: {
    width: number;
    height: number;
    aspectRatio: number;
  };
}

type DragHandle = 'move' | 'n' | 's' | 'e' | 'w' | 'nw' | 'ne' | 'sw' | 'se';

const MIN_SIZE = 0.05;
const FULL_CROP: CropRect = { top: 0, bottom: 0, left: 0, right: 0 };

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function normalizeCrop(crop?: ImageFieldValue['crop']): CropRect {
  if (!crop) return { ...FULL_CROP };
  const top = clamp(Number(crop.top) || 0, 0, 1 - MIN_SIZE);
  const bottom = clamp(Number(crop.bottom) || 0, 0, 1 - top - MIN_SIZE);
  const left = clamp(Number(crop.left) || 0, 0, 1 - MIN_SIZE);
  const right = clamp(Number(crop.right) || 0, 0, 1 - left - MIN_SIZE);
  return { top, bottom, left, right };
}

function isCropped(crop: CropRect): boolean {
  return (
    crop.top > 0.002 || crop.bottom > 0.002 || crop.left > 0.002 || crop.right > 0.002
  );
}

/**
 * Rektangulær bildebeskjærer for alle bildefelt i Sanity Studio.
 * Erstatter Sanitys forvirrende hotspot-sirkel med et rent rektangel der man drar
 * kantene eller hjørnene direkte inn til eksakt det utsnittet som skal vises på nettsiden.
 */
export default function RectCropImageInput(props: InputProps) {
  const { value, onChange, readOnly, renderDefault } = props;
  const client = useClient({ apiVersion });

  const imageVal = (value || {}) as ImageFieldValue;
  const assetId = imageVal.asset?._ref || imageVal.asset?._id;
  const savedCrop = normalizeCrop(imageVal.crop);

  const [isOpen, setIsOpen] = useState(false);
  const [assetMeta, setAssetMeta] = useState<AssetMeta | null>(null);
  const [loadingAsset, setLoadingAsset] = useState(false);
  const [draftCrop, setDraftCrop] = useState<CropRect>(savedCrop);
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    handle: DragHandle;
    startX: number;
    startY: number;
    startCrop: CropRect;
    stageWidth: number;
    stageHeight: number;
  } | null>(null);

  const openCropDialog = useCallback(() => {
    if (!assetId || readOnly) return;
    setDraftCrop(normalizeCrop(imageVal.crop));
    setIsOpen(true);
    setLoadingAsset(true);

    client
      .fetch<AssetMeta | null>(
        `*[_id == $id][0] { url, "dimensions": metadata.dimensions }`,
        { id: assetId }
      )
      .then((res) => {
        setAssetMeta(res);
      })
      .catch((err) => {
        console.error('Kunne ikke laste bilde for beskjæring:', err);
      })
      .finally(() => {
        setLoadingAsset(false);
      });
  }, [assetId, client, imageVal.crop, readOnly]);

  const handleInterceptCropClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (readOnly || !assetId) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-testid="options-menu-edit-details"]')) {
        e.preventDefault();
        e.stopPropagation();
        openCropDialog();
      }
    },
    [assetId, openCropDialog, readOnly]
  );

  const handleApplyCrop = useCallback(() => {
    if (readOnly) return;
    if (!isCropped(draftCrop)) {
      onChange([unset(['crop']), unset(['hotspot'])]);
    } else {
      const width = 1 - draftCrop.left - draftCrop.right;
      const height = 1 - draftCrop.top - draftCrop.bottom;
      onChange([
        set(
          {
            _type: 'sanity.imageCrop',
            top: Number(draftCrop.top.toFixed(5)),
            bottom: Number(draftCrop.bottom.toFixed(5)),
            left: Number(draftCrop.left.toFixed(5)),
            right: Number(draftCrop.right.toFixed(5)),
          },
          ['crop']
        ),
        set(
          {
            _type: 'sanity.imageHotspot',
            x: Number((draftCrop.left + width / 2).toFixed(5)),
            y: Number((draftCrop.top + height / 2).toFixed(5)),
            width: Number(width.toFixed(5)),
            height: Number(height.toFixed(5)),
          },
          ['hotspot']
        ),
      ]);
    }
    setIsOpen(false);
  }, [draftCrop, onChange, readOnly]);

  const startDrag = useCallback(
    (handle: DragHandle, e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      dragStateRef.current = {
        handle,
        startX: e.clientX,
        startY: e.clientY,
        startCrop: { ...draftCrop },
        stageWidth: rect.width,
        stageHeight: rect.height,
      };
      setIsDragging(true);
    },
    [draftCrop]
  );

  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragStateRef.current;
      if (!drag) return;

      const dx = (e.clientX - drag.startX) / drag.stageWidth;
      const dy = (e.clientY - drag.startY) / drag.stageHeight;
      const s = drag.startCrop;
      let { top, bottom, left, right } = s;

      if (drag.handle === 'move') {
        const boxW = 1 - s.left - s.right;
        const boxH = 1 - s.top - s.bottom;
        const nextLeft = clamp(s.left + dx, 0, 1 - boxW);
        const nextTop = clamp(s.top + dy, 0, 1 - boxH);
        left = nextLeft;
        right = 1 - nextLeft - boxW;
        top = nextTop;
        bottom = 1 - nextTop - boxH;
      } else {
        if (drag.handle.includes('n')) {
          top = clamp(s.top + dy, 0, 1 - s.bottom - MIN_SIZE);
        }
        if (drag.handle.includes('s')) {
          bottom = clamp(s.bottom - dy, 0, 1 - s.top - MIN_SIZE);
        }
        if (drag.handle.includes('w')) {
          left = clamp(s.left + dx, 0, 1 - s.right - MIN_SIZE);
        }
        if (drag.handle.includes('e')) {
          right = clamp(s.right - dx, 0, 1 - s.left - MIN_SIZE);
        }
      }

      setDraftCrop({ top, bottom, left, right });
    };

    const handlePointerUp = () => {
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isDragging]);

  const origW = assetMeta?.dimensions?.width;
  const origH = assetMeta?.dimensions?.height;
  const cropW = origW ? Math.max(1, Math.round((1 - draftCrop.left - draftCrop.right) * origW)) : null;
  const cropH = origH ? Math.max(1, Math.round((1 - draftCrop.top - draftCrop.bottom) * origH)) : null;
  const cropRatio = cropW && cropH ? (cropW / cropH).toFixed(2) : null;

  const topPct = `${draftCrop.top * 100}%`;
  const bottomPct = `${draftCrop.bottom * 100}%`;
  const leftPct = `${draftCrop.left * 100}%`;
  const rightPct = `${draftCrop.right * 100}%`;

  return (
    <div onClickCapture={handleInterceptCropClick}>
      {renderDefault(props)}

      {isOpen && (
        <Dialog
          id={`rect-crop-dialog-${props.id}`}
          header="Beskjær bilde"
          onClose={() => setIsOpen(false)}
          width={2}
          footer={
            <Flex align="center" justify="space-between" padding={3} gap={3} wrap="wrap">
              <Text size={1} muted>
                {cropW && cropH
                  ? `${cropW} × ${cropH} px (${cropRatio} : 1)`
                  : 'Dra kantene eller hjørnene for å velge utsnitt'}
              </Text>
              <Flex gap={2}>
                <Button
                  type="button"
                  mode="bleed"
                  text="Tilbakestill"
                  disabled={!isCropped(draftCrop)}
                  onClick={() => setDraftCrop({ ...FULL_CROP })}
                />
                <Button
                  type="button"
                  mode="ghost"
                  text="Avbryt"
                  onClick={() => setIsOpen(false)}
                />
                <Button
                  type="button"
                  tone="primary"
                  text="Bruk beskjæring"
                  onClick={handleApplyCrop}
                />
              </Flex>
            </Flex>
          }
        >
          <Box padding={4}>
            <Stack space={3}>
              <Text size={1} muted>
                Dra kantene eller hjørnene på rektangelet til eksakt det utsnittet du vil vise på
                nettsiden. Du kan også dra midt i rektangelet for å flytte det.
              </Text>

              {loadingAsset ? (
                <Flex justify="center" align="center" padding={6}>
                  <Spinner size={3} />
                </Flex>
              ) : assetMeta?.url ? (
                <Flex
                  justify="center"
                  align="center"
                  style={{
                    background:
                      'repeating-conic-gradient(#f1f5f9 0% 25%, #ffffff 0% 50%) 50% / 16px 16px',
                    borderRadius: '4px',
                    padding: '16px',
                    border: '1px solid var(--card-border-color, #e2e8f0)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    ref={stageRef}
                    style={{
                      position: 'relative',
                      display: 'inline-block',
                      lineHeight: 0,
                      userSelect: 'none',
                      touchAction: 'none',
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`${assetMeta.url}?w=1400&auto=format`}
                      alt="Beskjæring"
                      draggable={false}
                      style={{
                        display: 'block',
                        maxWidth: '100%',
                        maxHeight: '58vh',
                        width: 'auto',
                        height: 'auto',
                        pointerEvents: 'none',
                        userSelect: 'none',
                      }}
                    />

                    {/* Dimmet maske utenfor beskjæringsrektangelet */}
                    <div
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: topPct,
                        backgroundColor: 'rgba(0, 0, 0, 0.48)',
                        pointerEvents: 'none',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        height: bottomPct,
                        backgroundColor: 'rgba(0, 0, 0, 0.48)',
                        pointerEvents: 'none',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: topPct,
                        bottom: bottomPct,
                        left: 0,
                        width: leftPct,
                        backgroundColor: 'rgba(0, 0, 0, 0.48)',
                        pointerEvents: 'none',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: topPct,
                        bottom: bottomPct,
                        right: 0,
                        width: rightPct,
                        backgroundColor: 'rgba(0, 0, 0, 0.48)',
                        pointerEvents: 'none',
                      }}
                    />

                    {/* Selve beskjæringsrektangelet */}
                    <div
                      onPointerDown={(e) => startDrag('move', e)}
                      style={{
                        position: 'absolute',
                        top: topPct,
                        bottom: bottomPct,
                        left: leftPct,
                        right: rightPct,
                        border: '1.5px solid #ffffff',
                        boxShadow:
                          '0 0 0 1px rgba(0, 0, 0, 0.55), inset 0 0 0 1px rgba(0, 0, 0, 0.25)',
                        cursor: 'move',
                        boxSizing: 'border-box',
                      }}
                    >
                      {/* Diskrete tredjedelslinjer mens man drar */}
                      {isDragging && (
                        <>
                          <span
                            style={{
                              position: 'absolute',
                              top: '33.33%',
                              left: 0,
                              right: 0,
                              height: '1px',
                              backgroundColor: 'rgba(255, 255, 255, 0.45)',
                              pointerEvents: 'none',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              top: '66.66%',
                              left: 0,
                              right: 0,
                              height: '1px',
                              backgroundColor: 'rgba(255, 255, 255, 0.45)',
                              pointerEvents: 'none',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              left: '33.33%',
                              top: 0,
                              bottom: 0,
                              width: '1px',
                              backgroundColor: 'rgba(255, 255, 255, 0.45)',
                              pointerEvents: 'none',
                            }}
                          />
                          <span
                            style={{
                              position: 'absolute',
                              left: '66.66%',
                              top: 0,
                              bottom: 0,
                              width: '1px',
                              backgroundColor: 'rgba(255, 255, 255, 0.45)',
                              pointerEvents: 'none',
                            }}
                          />
                        </>
                      )}

                      {/* 4 kanthåndtak (N, S, W, E) */}
                      <div
                        onPointerDown={(e) => startDrag('n', e)}
                        style={{
                          position: 'absolute',
                          top: '-8px',
                          left: '12px',
                          right: '12px',
                          height: '16px',
                          cursor: 'ns-resize',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span
                          style={{
                            width: '28px',
                            height: '4px',
                            borderRadius: '2px',
                            backgroundColor: '#ffffff',
                            border: '1px solid rgba(0,0,0,0.6)',
                          }}
                        />
                      </div>
                      <div
                        onPointerDown={(e) => startDrag('s', e)}
                        style={{
                          position: 'absolute',
                          bottom: '-8px',
                          left: '12px',
                          right: '12px',
                          height: '16px',
                          cursor: 'ns-resize',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span
                          style={{
                            width: '28px',
                            height: '4px',
                            borderRadius: '2px',
                            backgroundColor: '#ffffff',
                            border: '1px solid rgba(0,0,0,0.6)',
                          }}
                        />
                      </div>
                      <div
                        onPointerDown={(e) => startDrag('w', e)}
                        style={{
                          position: 'absolute',
                          left: '-8px',
                          top: '12px',
                          bottom: '12px',
                          width: '16px',
                          cursor: 'ew-resize',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span
                          style={{
                            width: '4px',
                            height: '28px',
                            borderRadius: '2px',
                            backgroundColor: '#ffffff',
                            border: '1px solid rgba(0,0,0,0.6)',
                          }}
                        />
                      </div>
                      <div
                        onPointerDown={(e) => startDrag('e', e)}
                        style={{
                          position: 'absolute',
                          right: '-8px',
                          top: '12px',
                          bottom: '12px',
                          width: '16px',
                          cursor: 'ew-resize',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <span
                          style={{
                            width: '4px',
                            height: '28px',
                            borderRadius: '2px',
                            backgroundColor: '#ffffff',
                            border: '1px solid rgba(0,0,0,0.6)',
                          }}
                        />
                      </div>

                      {/* 4 hjørnehåndtak (NW, NE, SW, SE) */}
                      {(
                        [
                          { handle: 'nw', top: '-9px', left: '-9px', cursor: 'nwse-resize' },
                          { handle: 'ne', top: '-9px', right: '-9px', cursor: 'nesw-resize' },
                          { handle: 'sw', bottom: '-9px', left: '-9px', cursor: 'nesw-resize' },
                          { handle: 'se', bottom: '-9px', right: '-9px', cursor: 'nwse-resize' },
                        ] as const
                      ).map((corner) => (
                        <div
                          key={corner.handle}
                          onPointerDown={(e) => startDrag(corner.handle, e)}
                          style={{
                            position: 'absolute',
                            ...('top' in corner ? { top: corner.top } : { bottom: corner.bottom }),
                            ...('left' in corner ? { left: corner.left } : { right: corner.right }),
                            width: '18px',
                            height: '18px',
                            cursor: corner.cursor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <span
                            style={{
                              width: '10px',
                              height: '10px',
                              borderRadius: '2px',
                              backgroundColor: '#ffffff',
                              border: '1.5px solid rgba(0,0,0,0.7)',
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </Flex>
              ) : (
                <Text size={1} muted>
                  Fant ikke bildefilen.
                </Text>
              )}
            </Stack>
          </Box>
        </Dialog>
      )}
    </div>
  );
}
