// created by Lakshit Desai
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { xtensoftApi } from '../../services/xtensoftApi';
import { responseData, optionValues } from '../../services/xtensoftModels';
import { dropdownOptions } from '../../utils/dropdownOptions';

// Keep documented enum values available when this backend's taxonomy does not
// expose Calendar-specific enums; never substitute Studio segment IDs for them.
const documented = {
  model_gender: [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
  ],
  model_age_group: [{ value: 'adult', label: 'Adult' }],
  model_framing: [{ value: 'full_body', label: 'Full outfit' }],
  model_scene: [{ value: 'lifestyle', label: 'Lifestyle setting' }],
  detail_level: [{ value: 'normal', label: 'Normal detail' }],
};
export function usePlanningOptions(enabled = true) {
  const query = useXtensoftQuery(
    ['calendar-form-options'],
    async signal => responseData(await xtensoftApi.taxonomySummary(signal)),
    { enabled, staleTime: 300000 },
  );
  const options = (field, selected, supplied) => {
    const sources = [
      supplied,
      query.data?.calendar,
      query.data?.calendar_options,
      query.data?.options,
      query.data,
    ];
    const remote =
      sources
        .map(data =>
          optionValues(
            data?.[field] || data?.[`${field}_options`] || data?.[`${field}s`],
            true,
          ),
        )
        .find(values => values.length) || [];
    const choices = remote.length
      ? remote.map(option =>
          typeof option === 'string'
            ? { value: option, label: option.replaceAll('_', ' ') }
            : option,
        )
      : documented[field] || [];
    return dropdownOptions([
      ...choices,
      ...(selected !== undefined && selected !== null && selected !== ''
        ? [{ value: selected, label: String(selected).replaceAll('_', ' ') }]
        : []),
    ]);
  };
  return { query, options };
}
