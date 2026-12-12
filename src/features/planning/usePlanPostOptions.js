// created by Lakshit Desai
import { useXtensoftQuery } from '../../services/useXtensoftQuery';
import { xtensoftApi } from '../../services/xtensoftApi';
import { responseData, optionValues } from '../../services/xtensoftModels';
import {
  creativeDirections,
  directionSuggestions,
  planPostCategories,
  preferredBackgrounds,
} from './planPostModel';

export function usePlanPostOptions(gender, enabled) {
  const segment =
    gender === 'male' ? 'men' : gender === 'female' ? 'women' : undefined;
  const query = useXtensoftQuery(
    ['calendar-model-options', segment],
    async signal =>
      responseData(await xtensoftApi.studioOptions(segment, signal)),
    { enabled, staleTime: 300000 },
  );
  const data = query.data?.options || query.data || {};
  const options = (field, selected) => {
    const config = {
      model_scene_detail: [
        data.backgrounds,
        ['Clean studio', 'Lifestyle setting'],
        false,
      ],
      model_look: [data.ethnicity, [], true],
      model_hair: [data.hair, [], true],
      model_pose: [data.poses, [], true],
      creative_direction: [
        data.creative_directions,
        data.creative_directions?.length ? [] : creativeDirections,
        true,
      ],
      preferred_background: [
        data.backgrounds,
        data.backgrounds?.length ? [] : preferredBackgrounds,
        true,
      ],
    }[field];
    return config ? directionSuggestions(...config, selected) : [];
  };
  const categories = optionValues(data.product_categories, true);
  return {
    query,
    options,
    categories: categories.length ? categories : planPostCategories,
  };
}
