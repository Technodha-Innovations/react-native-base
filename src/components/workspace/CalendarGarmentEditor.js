// created by Lakshit Desai
import React, { useState } from 'react';
import { View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { StudioCard, SectionHeading, StudioText } from './WorkspaceComponents';
import {
  PlanningButton,
  PlanningInput,
  PlanningSelect,
  PlanningCheck,
  PlanningNote,
  usePlanningAction,
  planningStyles as s,
} from './PlanningComponents';
import BackendImage from './BackendImage';
import WorkspaceRequestState from './WorkspaceRequestState';
import { usePlanningOptions } from '../../features/planning/usePlanningOptions';
import {
  garmentFields,
  garmentPayload,
  garmentTextFields,
  garmentModelFields,
  rateKeys,
} from '../../features/planning/garmentFields';
import { planningApi } from '../../services/planningApi';

const garmentPlaceholders = {
  sku: 'Example: KRT-104',
  garment_name: 'Example: Printed cotton kurti',
  fabric: 'Example: Cotton',
  color: 'Example: Sky blue',
  price_inr: 'Example: 499',
  min_order_qty: 'Example: 10',
};
export default function CalendarGarmentEditor({
  slot,
  id,
  editable,
  photoQuery,
  onSaved,
}) {
  const [changes, setChanges] = useState({});
  const [photo, setPhoto] = useState(null);
  const [saved, setSaved] = useState(false);
  const [conflict, setConflict] = useState(false);
  const fields = { ...garmentFields(slot), ...changes };
  const choices = usePlanningOptions(Boolean(id));
  const action = usePlanningAction({
    onConflict: async () => {
      setConflict(true);
      await onSaved();
    },
  });
  const change = (field, value) => {
    setSaved(false);
    setChanges(current => ({ ...current, [field]: value }));
  };
  async function pickPhoto() {
    await action.run(async () => {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
      });
      if (result.didCancel) return;
      if (result.errorCode)
        throw new Error(result.errorMessage || 'Unable to choose photo.');
      const asset = result.assets?.[0];
      if (!asset?.uri) return;
      if (
        !['image/jpeg', 'image/png'].includes(asset.type) ||
        asset.fileSize > 25 * 1024 * 1024
      )
        throw new Error('Choose a JPEG or PNG up to 25 MB.');
      setPhoto(asset);
      setSaved(false);
      setChanges(current => ({
        ...current,
        garment_visible: false,
        rights_confirmed: false,
      }));
    });
  }
  async function save() {
    await action.run(async () => {
      const keys = Object.keys(changes);
      const version = Number(slot.version);
      if (!Number.isInteger(version) || version < 1)
        throw new Error('Refresh this post before saving.');
      if (photo) {
        if (!fields.rights_confirmed || !fields.garment_visible)
          throw new Error('Confirm the photo rights and garment visibility.');
        if (garmentModelFields.some(([field]) => !fields[field]))
          throw new Error('Choose all model directions before uploading.');
        await planningApi.uploadSlotPhoto(id, photo, {
          version,
          ...garmentPayload(slot, fields),
          audio_enabled: Boolean(slot.audio_enabled),
        });
      } else {
        await planningApi.updateSlot(id, {
          version,
          ...garmentPayload(slot, fields, keys),
        });
      }
      const fresh = await onSaved();
      const expected = garmentPayload(slot, fields, keys);
      for (const [field, value] of Object.entries(expected)) {
        if (['rights_confirmed', 'garment_visible'].includes(field)) continue;
        const received = fresh?.[field];
        if (field === 'rate_slabs') {
          const rates = rows =>
            (Array.isArray(rows) ? rows : []).map(row => {
              const mapping = rateKeys(row);
              return [Number(row[mapping.quantity]), Number(row[mapping.rate])];
            });
          if (JSON.stringify(rates(received)) !== JSON.stringify(rates(value)))
            throw new Error(
              'The server did not retain the wholesale rates. Check the refreshed post before trying again.',
            );
        } else if (
          typeof value === 'number'
            ? received == null || Number(received) !== value
            : String(received ?? '') !== String(value ?? '')
        )
          throw new Error(
            `The server did not retain ${field.replaceAll('_', ' ')}. Check the refreshed post before trying again.`,
          );
      }
      setPhoto(null);
      setChanges({});
      setConflict(false);
      setSaved(true);
    });
  }
  return (
    <StudioCard style={s.card}>
      <SectionHeading
        title="Garment photo"
        description="Choose a new file only if you want to replace the photo."
      />
      {photo ? (
        <BackendImage
          source={photo.uri}
          allowLocal
          label="Replacement garment photo"
          style={{ width: '100%', height: 220 }}
          resizeMode="contain"
        />
      ) : (
        <WorkspaceRequestState query={photoQuery}>
          <BackendImage
            source={photoQuery.data}
            label="Current garment photo"
            style={{ width: '100%', height: 220 }}
            resizeMode="contain"
          />
        </WorkspaceRequestState>
      )}
      <StudioText style={s.muted}>JPEG or PNG · Maximum 25 MB</StudioText>
      <PlanningButton
        secondary
        title={photo ? 'Change selected photo' : 'Choose replacement photo'}
        icon="upload"
        disabled={!editable || action.busy}
        onPress={pickPhoto}
      />
      <SectionHeading
        title="Garment details"
        description="These details help preserve the garment while placing it on a model."
      />
      {choices.query.isError ? (
        <View style={{ gap: 8 }}>
          <PlanningNote title="Workspace options unavailable">
            {choices.query.error.message}
          </PlanningNote>
          <PlanningButton
            secondary
            title="Retry workspace options"
            icon="refresh"
            onPress={() => choices.query.refetch()}
          />
        </View>
      ) : null}
      {garmentTextFields.map(([field, label]) => (
        <PlanningInput
          key={field}
          label={label}
          placeholder={garmentPlaceholders[field]}
          value={fields[field]}
          onChangeText={value => change(field, value)}
          editable={editable && !action.busy}
          keyboardType={
            field === 'price_inr'
              ? 'decimal-pad'
              : field === 'min_order_qty'
                ? 'number-pad'
                : 'default'
          }
          maxLength={field === 'garment_name' ? 200 : 120}
        />
      ))}
      {garmentModelFields.map(([field, label]) => (
        <PlanningSelect
          key={field}
          label={label}
          value={fields[field]}
          options={choices.options(
            field,
            fields[field],
            slot.options || slot.model_options,
          )}
          disabled={!editable || action.busy}
          onChange={value => change(field, value)}
        />
      ))}
      <SectionHeading
        title="Wholesale rate slabs"
        description="Optional quantity-based rates in INR."
      />
      {fields.rate_slabs.map((row, index) => {
        const mapping = rateKeys(row);
        const update = (key, value) =>
          change(
            'rate_slabs',
            fields.rate_slabs.map((item, position) =>
              position === index ? { ...item, [key]: value } : item,
            ),
          );
        return (
          <View key={index} style={s.note}>
            <PlanningInput
              label={`Minimum quantity ${index + 1}`}
              placeholder="Example: 50"
              keyboardType="number-pad"
              value={String(row[mapping.quantity] ?? '')}
              editable={editable && !action.busy}
              onChangeText={value => update(mapping.quantity, value)}
            />
            <PlanningInput
              label={`Rate (INR) ${index + 1}`}
              placeholder="Example: 450"
              keyboardType="decimal-pad"
              value={String(row[mapping.rate] ?? '')}
              editable={editable && !action.busy}
              onChangeText={value => update(mapping.rate, value)}
            />
            <PlanningButton
              secondary
              title="Remove rate"
              icon="trash"
              disabled={!editable || action.busy}
              onPress={() =>
                change(
                  'rate_slabs',
                  fields.rate_slabs.filter((_, position) => position !== index),
                )
              }
            />
          </View>
        );
      })}
      <PlanningButton
        secondary
        title="Add another rate"
        icon="plus"
        disabled={!editable || action.busy}
        onPress={() => {
          const mapping = rateKeys(fields.rate_slabs[0] || {});
          change('rate_slabs', [
            ...fields.rate_slabs,
            { [mapping.quantity]: '', [mapping.rate]: '' },
          ]);
        }}
      />
      <View
        pointerEvents={editable && !action.busy ? 'auto' : 'none'}
        style={{ gap: 12 }}
      >
        <PlanningCheck
          label="Include wholesale rates in the caption"
          checked={fields.show_rate_in_caption}
          onChange={value => change('show_rate_in_caption', value)}
        />
        <PlanningCheck
          label="Garment is clearly visible"
          checked={fields.garment_visible}
          onChange={value => change('garment_visible', value)}
        />
        <PlanningCheck
          label="I have the right to use this photo, including any person shown"
          checked={fields.rights_confirmed}
          onChange={value => change('rights_confirmed', value)}
        />
      </View>
      {conflict ? (
        <PlanningNote title="Post updated">
          The latest post has been loaded. Review your changes before saving
          again.
        </PlanningNote>
      ) : null}
      {saved ? (
        <PlanningNote title="Saved">Garment details updated.</PlanningNote>
      ) : null}
      <PlanningButton
        title="Save changes"
        icon="check"
        loading={action.busy}
        disabled={!editable || (!photo && !Object.keys(changes).length)}
        onPress={save}
      />
      <PlanningButton
        secondary
        title="Cancel changes"
        icon="close"
        disabled={action.busy || (!photo && !Object.keys(changes).length)}
        onPress={() => {
          setPhoto(null);
          setChanges({});
          setConflict(false);
          setSaved(false);
        }}
      />
    </StudioCard>
  );
}
