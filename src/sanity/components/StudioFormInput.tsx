'use client';

import React from 'react';
import { InputProps, isDocumentSchemaType, isImageSchemaType } from 'sanity';
import RectCropImageInput from './RectCropImageInput';
import DocumentUndoWrapper from './DocumentUndoWrapper';

/**
 * Global Sanity Studio input-wrapper:
 * - Alle dokumenter (rot-nivå) får synlig Angre/Gjør om-linje og gjenopprettingsbanner for Papirkurv.
 * - Alle bildefelt får den rene rektangulære beskjæreren (uten forvirrende hotspot-sirkel).
 */
export default function StudioFormInput(props: InputProps) {
  if (props.path.length === 0 && isDocumentSchemaType(props.schemaType)) {
    return <DocumentUndoWrapper {...props} />;
  }
  if (isImageSchemaType(props.schemaType)) {
    return <RectCropImageInput {...props} />;
  }
  return props.renderDefault(props);
}
