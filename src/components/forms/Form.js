// created by Lakshit Desai
import React from 'react';
import { View } from 'react-native';
import {
  Controller,
  FormProvider,
  useForm,
  useFormContext,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AppTextInput,
  AppText,
  AppButton,
  PasswordInput,
  SectionHeader,
} from '../common/CommonComponents';
export function Form({
  schema,
  defaultValues,
  onSubmit,
  children,
  submitLabel = 'Continue',
}) {
  const form = useForm({
    defaultValues,
    resolver: zodResolver(schema),
    mode: 'onBlur',
  });
  return (
    <FormProvider {...form}>
      <View>
        {children}
        <AppButton
          title={submitLabel}
          loading={form.formState.isSubmitting}
          onPress={form.handleSubmit(async values => {
            form.clearErrors('root');
            try {
              await onSubmit(values, form);
            } catch (error) {
              form.setError('root', {
                message:
                  error.code === 'UNAUTHORIZED'
                    ? 'Credentials were not accepted.'
                    : 'Unable to submit. Please try again.',
              });
            }
          })}
        />
        {form.formState.errors.root ? (
          <FormError>{form.formState.errors.root.message}</FormError>
        ) : null}
      </View>
    </FormProvider>
  );
}
export function FormField({
  name,
  label,
  component: Component = AppTextInput,
  ...props
}) {
  const { control } = useFormContext();
  return (
    <Controller
      name={name}
      control={control}
      render={({
        field: { onChange, onBlur, value, ref },
        fieldState: { error },
      }) => (
        <Component
          {...props}
          ref={ref}
          label={label}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          error={error?.message}
        />
      )}
    />
  );
}
export const FormPassword = props => (
  <FormField component={PasswordInput} {...props} />
);
export const FormError = ({ children }) => (
  <AppText accessibilityRole="alert" color="#C93646">
    {children}
  </AppText>
);
export const FormSection = ({ title, children }) => (
  <View>
    <SectionHeader>{title}</SectionHeader>
    {children}
  </View>
);
