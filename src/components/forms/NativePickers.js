// created by Lakshit Desai
import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import NativeSlider from '@react-native-community/slider';
import {
  pick,
  types,
  isErrorWithCode,
  errorCodes,
} from '@react-native-documents/picker';
import { launchImageLibrary } from 'react-native-image-picker';
import { AppButton, AppText, BottomSheet } from '../common/CommonComponents';
import { useTheme } from '../../designSystem/ThemeProvider';
export function DatePicker({
  value = new Date(),
  onChange,
  label = 'Date',
  mode = 'date',
  minimumDate,
  maximumDate,
}) {
  const [visible, setVisible] = useState(false);
  const picker = (
    <DateTimePicker
      value={value}
      mode={mode}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      onChange={(event, date) => {
        if (Platform.OS === 'android') setVisible(false);
        if (event.type !== 'dismissed' && date) onChange(date);
      }}
    />
  );
  return (
    <View>
      <AppButton
        title={`${label}: ${mode === 'time' ? value.toLocaleTimeString() : value.toLocaleDateString()}`}
        variant="outline"
        onPress={() => setVisible(true)}
      />
      {visible ? (
        Platform.OS === 'ios' ? (
          <BottomSheet visible onClose={() => setVisible(false)} title={label}>
            {picker}
          </BottomSheet>
        ) : (
          picker
        )
      ) : null}
    </View>
  );
}
export const TimePicker = props => (
  <DatePicker label="Time" mode="time" {...props} />
);
export function DateTimePickerField({ value, onChange }) {
  return (
    <View>
      <DatePicker
        value={value}
        onChange={date => {
          const result = new Date(value);
          result.setFullYear(
            date.getFullYear(),
            date.getMonth(),
            date.getDate(),
          );
          onChange(result);
        }}
      />
      <TimePicker
        value={value}
        onChange={date => {
          const result = new Date(value);
          result.setHours(date.getHours(), date.getMinutes());
          onChange(result);
        }}
      />
    </View>
  );
}
export { DateTimePickerField as DateTimePicker };
export function Slider({
  label,
  value,
  onValueChange,
  minimumValue = 0,
  maximumValue = 100,
  ...props
}) {
  const t = useTheme();
  return (
    <View>
      <AppText>
        {label}: {value}
      </AppText>
      <NativeSlider
        accessibilityLabel={label}
        minimumTrackTintColor={t.primary}
        value={value}
        onValueChange={onValueChange}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        {...props}
      />
    </View>
  );
}
export function FilePicker({
  onPick,
  onError,
  allowMultiSelection = false,
  label = 'Choose file',
}) {
  return (
    <AppButton
      variant="outline"
      title={label}
      onPress={async () => {
        try {
          onPick(await pick({ type: [types.allFiles], allowMultiSelection }));
        } catch (error) {
          if (
            !isErrorWithCode(error) ||
            error.code !== errorCodes.OPERATION_CANCELED
          )
            onError?.(error);
        }
      }}
    />
  );
}
export function ImagePicker({ onPick, onError, label = 'Choose image' }) {
  return (
    <AppButton
      variant="outline"
      title={label}
      onPress={async () => {
        try {
          const result = await launchImageLibrary({
            mediaType: 'photo',
            selectionLimit: 1,
          });
          if (result.errorCode)
            throw new Error(result.errorMessage || result.errorCode);
          if (!result.didCancel) onPick(result.assets || []);
        } catch (error) {
          onError?.(error);
        }
      }}
    />
  );
}
