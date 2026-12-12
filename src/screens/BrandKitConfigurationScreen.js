// created by Lakshit Desai
import { Alert } from '../components/common/CommonComponents';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import LineIcon from '../components/common/LineIcon';
import { launchImageLibrary } from 'react-native-image-picker';
import { preferences } from '../core/storage/nativeStorage';
import DesignSlider from '../components/workspace/DesignSlider';
import {
  ChoiceGroup,
  DesignAsset,
  HeroCard,
  SectionHeading,
  StudioButton,
  StudioCard,
  StudioText,
  WorkspaceScreen,
  ws,
} from '../components/workspace/WorkspaceComponents';
import { workspaceColors as c } from '../designSystem/tokens/workspaceTokens';
import { xtensoftApi, isXtensoftApiEnabled } from '../services/xtensoftApi';
import {
  useXtensoftQuery,
  refreshWorkspaceData,
} from '../services/useXtensoftQuery';
import { responseData, optionValues } from '../services/xtensoftModels';
import WorkspaceRequestState from '../components/workspace/WorkspaceRequestState';
import BrandKitImage from '../components/workspace/BrandKitImage';
import WorkspaceDropdown from '../components/workspace/WorkspaceDropdown';
const positionKey = value =>
  value === 'Tiled band' ? 'tiled' : value.toLowerCase().replaceAll(' ', '_');
const positionLabel = value =>
  value === 'tiled'
    ? 'Tiled band'
    : String(value)
        .split('_')
        .map((word, index) =>
          index === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word,
        )
        .join(' ');

const defaults = {
  position: 'Top right',
  logoSize: 16,
  border: false,
  background: false,
  duration: '3s',
  outroBackground: 'Solid',
  animation: 'fade',
  watermarkPosition: 'Center',
  opacity: 50,
  labelPosition: 'Bottom right',
  labelSize: 2.8,
};
const sectionKeys = {
  logo: [
    'logo',
    'position',
    'logoSize',
    'border',
    'background',
    'duration',
    'outroBackground',
    'animation',
  ],
  watermark: ['watermark', 'watermarkPosition', 'opacity'],
  design: ['labelPosition', 'labelSize'],
};

function ConfigurationStatus({ configured, note = 'Not set up yet' }) {
  return (
    <View style={ws.between}>
      <View style={ws.badge}>
        <StudioText weight="600" style={ws.badgeText}>
          {configured ? 'Configured' : 'Not configured'}
        </StudioText>
      </View>
      <StudioText style={{ fontSize: 10, lineHeight: 13, color: c.muted }}>
        {configured
          ? isXtensoftApiEnabled()
            ? 'Saved to your workspace'
            : 'Saved on this device'
          : note}
      </StudioText>
    </View>
  );
}
function UploadArea({ label, value, filename, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={styles.upload}
    >
      {value ? (
        <BrandKitImage
          source={value}
          label={label}
          compact
          allowLocal
          style={{ width: 60, height: 40 }}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.uploadIcon}>
          <DesignAsset id="brand-kit-upload" />
        </View>
      )}
      <StudioText weight="600" style={{ color: c.primary, fontSize: 12 }}>
        {label}
      </StudioText>
      {filename ? (
        <StudioText numberOfLines={1} style={{ color: c.muted, fontSize: 11 }}>
          {filename}
        </StudioText>
      ) : null}
      <StudioText style={{ color: c.muted, fontSize: 10, lineHeight: 15 }}>
        PNG, JPG or WEBP
      </StudioText>
    </Pressable>
  );
}
function SettingCheckbox({ title, description, checked, onPress }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={title}
      accessibilityState={{ checked }}
      onPress={onPress}
      style={styles.checkboxRow}
    >
      <View
        style={[styles.checkbox, checked && { backgroundColor: c.primary }]}
      >
        {checked ? (
          <LineIcon name="check" size={11} color="white" strokeWidth={2.8} />
        ) : null}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <StudioText weight="500" style={{ fontSize: 12, lineHeight: 15 }}>
          {title}
        </StudioText>
        <StudioText style={{ color: c.muted, fontSize: 10, lineHeight: 15 }}>
          {description}
        </StudioText>
      </View>
    </Pressable>
  );
}
function PositionChoices({ title, options, value, onChange }) {
  return (
    <View style={{ gap: 8 }}>
      <StudioText weight="600" style={styles.smallLabel}>
        {title}
      </StudioText>
      {options.map((row, index) => (
        <ChoiceGroup
          key={index}
          options={row}
          value={value}
          onChange={onChange}
        />
      ))}
    </View>
  );
}

export default function BrandKitConfigurationScreen({ navigation }) {
  const [settings, setSettings] = useState(defaults);
  const [saved, setSaved] = useState({});
  const [saving, setSaving] = useState(null);
  const [photo, setPhoto] = useState(null);
  const dirty = useRef(false);
  const animations = useXtensoftQuery(['outro-animations'], signal =>
    xtensoftApi.outroAnimations(signal),
  );
  const query = useXtensoftQuery(['brand-kit'], async signal => {
    const [logo, watermark, design, preview] = await Promise.all([
      xtensoftApi.brandKit(signal),
      xtensoftApi.watermark(signal),
      xtensoftApi.designNumber(signal),
      xtensoftApi
        .request('15_brand_kit_settings.get_preview_image_meta', { signal })
        .catch(failure => {
          if (failure.status === 404) return null;
          throw failure;
        }),
    ]);
    return {
      logo: responseData(logo),
      watermark: responseData(watermark),
      design: responseData(design),
      preview: responseData(preview),
    };
  });
  const logoMetadata = query.data?.logo?.settings || query.data?.logo;
  const savedWatermarkTiled =
    (query.data?.watermark?.settings || query.data?.watermark)?.position ===
    'tiled';
  useEffect(() => {
    if (!query.data || dirty.current) return;
    const logo = query.data.logo?.settings || query.data.logo || {};
    const watermark =
      query.data.watermark?.settings || query.data.watermark || {};
    const design = query.data.design?.settings || query.data.design || {};
    setSettings(current => ({
      ...current,
      position: logo.logo_position
        ? positionLabel(logo.logo_position)
        : current.position,
      logoSize:
        logo.logo_size_ratio !== undefined
          ? logo.logo_size_ratio * 100
          : current.logoSize,
      border: Boolean(logo.logo_border?.enabled),
      background: Boolean(logo.logo_background?.enabled),
      duration:
        logo.outro_duration_seconds || logo.logo_outro?.duration_seconds
          ? `${logo.outro_duration_seconds || logo.logo_outro.duration_seconds}s`
          : current.duration,
      outroBackground:
        logo.outro_background || logo.logo_outro?.background
          ? positionLabel(logo.outro_background || logo.logo_outro.background)
          : current.outroBackground,
      animation:
        logo.outro_animation || logo.logo_outro?.animation
          ? logo.outro_animation || logo.logo_outro.animation
          : current.animation,
      logo:
        logo.logo_asset?.data_url ||
        logo.logo_url ||
        (logo.configured || logo.has_logo
          ? `/api/settings/brand-kit/logo${logo.updated_at ? `?v=${encodeURIComponent(logo.updated_at)}` : ''}`
          : null),
      watermark:
        watermark.watermark_asset?.data_url ||
        watermark.image_url ||
        (watermark.configured || watermark.has_watermark
          ? '/api/settings/watermark/image'
          : null),
      // A watermark is stamped once. The retired repeating "tiled" layout
      // covered the product, so it is shown as Center until saved again.
      watermarkPosition:
        watermark.position && watermark.position !== 'tiled'
          ? positionLabel(watermark.position)
          : watermark.position === 'tiled'
            ? 'Center'
            : current.watermarkPosition,
      opacity:
        watermark.opacity !== undefined
          ? watermark.opacity * 100
          : current.opacity,
      labelPosition: design.position
        ? positionLabel(design.position)
        : current.labelPosition,
      labelSize:
        design.size_ratio !== undefined
          ? design.size_ratio * 100
          : current.labelSize,
    }));
    setSaved({
      logo: Boolean(
        logo.configured || logo.has_logo || logo.logo_asset || logo.logo_url,
      ),
      watermark: Boolean(
        watermark.configured ||
        watermark.has_watermark ||
        watermark.watermark_asset ||
        watermark.image_url,
      ),
      design: Boolean(design.configured),
    });
    if (
      query.data.preview?.custom ||
      query.data.preview?.exists ||
      query.data.preview?.has_image
    )
      setPhoto('/api/settings/brand-kit/preview-image');
  }, [query.data]);
  useEffect(() => {
    if (isXtensoftApiEnabled()) return;
    let mounted = true;
    preferences
      .read('xtensoft.brandKit')
      .then(value => {
        if (mounted && value && !dirty.current) {
          setSettings(current => ({ ...current, ...value }));
          setSaved(value.saved || {});
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);
  function change(key, value) {
    dirty.current = true;
    setSettings(current => ({ ...current, [key]: value }));
  }
  async function chooseImage(target) {
    try {
      const result = await launchImageLibrary({
        mediaType: 'photo',
        selectionLimit: 1,
        includeBase64: true,
        maxWidth: 1200,
        maxHeight: 1200,
        quality: 0.85,
      });
      if (result.didCancel) return;
      if (result.errorCode) throw new Error(result.errorCode);
      const selected = result.assets?.[0];
      if (!selected) return;
      if (query.live && !selected.base64)
        throw new Error('The image could not be read. Please select it again.');
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(selected.type))
        return Alert.alert(
          'Unsupported image',
          'Choose a PNG, JPG or WEBP image.',
        );
      const uri = selected.base64
        ? `data:${selected.type};base64,${selected.base64}`
        : selected.uri;
      if (target === 'photo') {
        if (query.live)
          await xtensoftApi.savePreviewImage({
            asset: {
              data_url: uri,
              filename: selected.fileName || 'preview.jpg',
            },
          });
        setPhoto(uri);
      } else change(target, uri);
    } catch (failure) {
      Alert.alert(
        'Unable to select image',
        failure.message || 'Please try again.',
      );
    }
  }
  async function save(section) {
    if (saving) return;
    if (query.live && section === 'logo' && !saved.logo && !settings.logo) {
      Alert.alert(
        'Add your logo',
        'Upload a logo before saving these settings.',
      );
      return;
    }
    if (
      query.live &&
      section === 'watermark' &&
      !saved.watermark &&
      !settings.watermark
    ) {
      Alert.alert(
        'Add your watermark',
        'Upload a watermark before saving these settings.',
      );
      return;
    }
    setSaving(section);
    try {
      if (query.live) {
        if (section === 'logo')
          await xtensoftApi.saveBrandKit({
            logo_position: positionKey(settings.position),
            logo_size_ratio: settings.logoSize / 100,
            logo_border: {
              enabled: settings.border,
              color: '#FFFFFF',
              width_ratio: 0.03,
            },
            logo_background: { enabled: settings.background, color: '#FFFFFF' },
            logo_outro: {
              duration_seconds: Number(settings.duration.replace('s', '')),
              background: settings.outroBackground.toLowerCase(),
              animation: settings.animation.toLowerCase(),
            },
            ...(settings.logo?.startsWith('data:')
              ? {
                  logo_asset: { data_url: settings.logo, filename: 'logo.png' },
                }
              : {}),
          });
        if (section === 'watermark')
          await xtensoftApi.saveWatermark({
            position: positionKey(settings.watermarkPosition),
            opacity: settings.opacity / 100,
            ...(settings.watermark?.startsWith('data:')
              ? {
                  watermark_asset: {
                    data_url: settings.watermark,
                    filename: 'watermark.png',
                  },
                }
              : {}),
          });
        if (section === 'design')
          await xtensoftApi.saveDesignNumber({
            position: positionKey(settings.labelPosition),
            size_ratio: settings.labelSize / 100,
          });
        setSaved(current => ({ ...current, [section]: true }));
        await refreshWorkspaceData();
        Alert.alert(
          'Brand settings saved',
          'These settings will apply to your next photoshoot.',
        );
        return;
      }
      const values = Object.fromEntries(
        sectionKeys[section].map(key => [key, settings[key] ?? null]),
      );
      await preferences.update('xtensoft.brandKit', current => ({
        ...current,
        ...values,
        saved: { ...current?.saved, [section]: true },
      }));
      setSaved(current => ({ ...current, [section]: true }));
    } catch (failure) {
      Alert.alert(
        'Unable to save settings',
        failure.message || 'Please try again.',
      );
    } finally {
      setSaving(null);
    }
  }
  const corner = settings.position.startsWith('Bottom')
    ? { bottom: 10 }
    : { top: 10 };
  const horizontal = settings.position.endsWith('left')
    ? { left: 10 }
    : { right: 10 };
  const designHorizontal = settings.labelPosition.endsWith('left')
    ? { left: 10 }
    : settings.labelPosition.endsWith('center')
      ? { alignSelf: 'center' }
      : { right: 10 };
  const watermarkPosition =
    settings.watermarkPosition === 'Top center'
      ? { top: 20 }
      : settings.watermarkPosition === 'Bottom center'
        ? { bottom: 20 }
        : { top: 87.67 };
  return (
    <WorkspaceScreen
      navigation={navigation}
      active="Account"
      backTo="Account"
      pageTitle="Brand Kit"
    >
      <HeroCard
        eyebrow="Workspace identity"
        style={{ minHeight: 157, paddingBottom: 15 }}
        title="Brand Kit Configuration"
        description="Define your brand’s visual signature. These settings apply automatically to generated content in the Product Studio."
      />
      <WorkspaceRequestState query={query}>
        <StudioCard>
          <View style={ws.between}>
            <View style={ws.row}>
              <DesignAsset id="brand-kit-logo" />
              <StudioText weight="600" style={{ fontSize: 16, lineHeight: 20 }}>
                Live Preview
              </StudioText>
            </View>
            <View style={ws.badge}>
              <StudioText style={ws.badgeText}>Auto-sync</StudioText>
            </View>
          </View>
          <View style={styles.sample}>
            {photo ? (
              <BrandKitImage
                source={photo}
                label="Brand preview photo"
                allowLocal
                style={styles.photo}
              />
            ) : (
              <DesignAsset id="brand-kit-preview-photo" style={styles.photo} />
            )}
            <View
              style={[
                styles.cornerLogo,
                corner,
                horizontal,
                settings.border && {
                  borderWidth: 1,
                  borderColor: logoMetadata?.logo_border?.color || '#FFFFFF',
                },
                settings.background && {
                  backgroundColor:
                    logoMetadata?.logo_background?.color || '#FFFFFF',
                },
              ]}
            >
              {settings.logo ? (
                <BrandKitImage
                  source={settings.logo}
                  label="Brand logo"
                  compact
                  allowLocal
                  style={{
                    width: settings.logoSize * 2,
                    height: settings.logoSize * 1.2,
                  }}
                  resizeMode="contain"
                />
              ) : !query.live ? (
                <>
                  <DesignAsset id="brand-kit-save" />
                  <StudioText
                    weight="600"
                    style={{
                      fontSize: (9 * settings.logoSize) / 16,
                      lineHeight: (12 * settings.logoSize) / 16,
                    }}
                  >
                    AURORA
                  </StudioText>
                </>
              ) : null}
            </View>
            <View
              pointerEvents="box-none"
              style={[
                styles.watermark,
                watermarkPosition,
                { opacity: (settings.opacity / 100) * 0.8 },
              ]}
            >
              {settings.watermark ? (
                <BrandKitImage
                  source={settings.watermark}
                  label="Brand watermark"
                  compact
                  allowLocal
                  style={{ width: 220, height: 70 }}
                  resizeMode="contain"
                />
              ) : !query.live ? (
                <StudioText weight="500" style={styles.watermarkText}>
                  AURORA STUDIOS
                </StudioText>
              ) : null}
            </View>
            <View style={[styles.designNumber, designHorizontal]}>
              <StudioText
                weight="500"
                style={{
                  color: 'white',
                  fontSize: (9 * settings.labelSize) / 2.8,
                  lineHeight: (12 * settings.labelSize) / 2.8,
                }}
              >
                D-104
              </StudioText>
            </View>
          </View>
          <View style={ws.row}>
            <Pressable
              accessibilityRole="button"
              onPress={() => chooseImage('photo')}
              style={styles.ownPhoto}
            >
              <DesignAsset id="brand-kit-watermark" />
              <StudioText
                weight="500"
                style={{ color: c.primary, fontSize: 11 }}
              >
                Use my own photo
              </StudioText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset preview photo"
              onPress={() => setPhoto(null)}
              style={styles.reset}
            >
              <DesignAsset id="brand-kit-reset-preview" />
            </Pressable>
          </View>
          <StudioText
            style={{
              textAlign: 'center',
              fontSize: 9,
              lineHeight: 13.5,
              color: c.muted,
            }}
          >
            Updates automatically as you change any setting.
          </StudioText>
        </StudioCard>
        <StudioCard>
          <SectionHeading
            title="Logo"
            description="Used for the photo corner logo and the video outro."
          />
          <ConfigurationStatus configured={saved.logo} />
          <UploadArea
            label="Upload logo"
            value={settings.logo}
            filename={
              settings.logo?.startsWith('data:')
                ? undefined
                : logoMetadata?.original_filename
            }
            onPress={() => chooseImage('logo')}
          />
          <PositionChoices
            title="PHOTO POSITION"
            options={[
              ['Top left', 'Top right'],
              ['Bottom left', 'Bottom right'],
            ]}
            value={settings.position}
            onChange={value => change('position', value)}
          />
          <DesignSlider
            label="Logo size"
            value={settings.logoSize}
            min={4}
            max={40}
            step={0.5}
            display={`${settings.logoSize.toFixed(1)}%`}
            onChange={value => change('logoSize', value)}
            description="How large the logo appears on the photo, as a share of image width."
          />
          <SettingCheckbox
            title="Add border"
            description="Outline the logo so it stands out on the photo."
            checked={settings.border}
            onPress={() => change('border', !settings.border)}
          />
          <SettingCheckbox
            title="Add background"
            description="Fill a solid color behind the logo."
            checked={settings.background}
            onPress={() => change('background', !settings.background)}
          />
          <View style={styles.outro}>
            <StudioText weight="600" style={{ fontSize: 10, lineHeight: 12 }}>
              VIDEO OUTRO
            </StudioText>
            <StudioText style={styles.outroLabel}>Duration</StudioText>
            <ChoiceGroup
              options={['2s', '3s', '4s', '5s']}
              value={settings.duration}
              onChange={value => change('duration', value)}
            />
            <StudioText style={styles.outroLabel}>Background</StudioText>
            <ChoiceGroup
              options={['Solid', 'Blurred']}
              value={settings.outroBackground}
              onChange={value => change('outroBackground', value)}
            />
            <View style={{ gap: 7 }}>
              <StudioText weight="600" style={{ fontSize: 11, lineHeight: 13 }}>
                Animation
              </StudioText>
              <WorkspaceRequestState query={animations}>
                <WorkspaceDropdown
                  label="Outro animation"
                  triggerLabel="Outro animation"
                  value={settings.animation.toLowerCase()}
                  options={
                    animations.live
                      ? optionValues(animations.data, true)
                      : [
                          { value: 'fade', label: 'Fade' },
                          { value: 'slide', label: 'Slide' },
                        ]
                  }
                  onChange={value => change('animation', value)}
                  triggerStyle={styles.select}
                />
              </WorkspaceRequestState>
            </View>
          </View>
          <StudioButton
            title="Save logo"
            onPress={() => save('logo')}
            loading={saving === 'logo'}
            disabled={!!saving}
          />
        </StudioCard>
        <StudioCard>
          <SectionHeading
            title="Watermark"
            description="A separate image stamped once on Product Studio photos."
          />
          <ConfigurationStatus configured={saved.watermark} />
          {savedWatermarkTiled ? (
            <StudioText
              accessibilityRole="alert"
              style={{ color: c.error, fontSize: 11, lineHeight: 16 }}
            >
              Your saved watermark repeats across the photo. Choose a position
              and save to stamp it only once.
            </StudioText>
          ) : null}
          <UploadArea
            label="Upload watermark"
            value={settings.watermark}
            onPress={() => chooseImage('watermark')}
          />
          <PositionChoices
            title="POSITION"
            options={[['Center', 'Top center'], ['Bottom center']]}
            value={settings.watermarkPosition}
            onChange={value => change('watermarkPosition', value)}
          />
          <DesignSlider
            label="Opacity"
            value={settings.opacity}
            onChange={value => change('opacity', value)}
            description="How strongly the watermark shows on your photos. Lower is more subtle."
          />
          <StudioButton
            title="Save watermark"
            onPress={() => save('watermark')}
            loading={saving === 'watermark'}
            disabled={!!saving}
          />
        </StudioCard>
        <StudioCard>
          <SectionHeading
            title="Design number"
            description="Position and size of the design number label stamped on Product Studio photos."
          />
          <ConfigurationStatus
            configured={saved.design}
            note="Using default position and size"
          />
          <PositionChoices
            title="LABEL POSITION"
            options={[['Bottom left', 'Bottom center', 'Bottom right']]}
            value={settings.labelPosition}
            onChange={value => change('labelPosition', value)}
          />
          <DesignSlider
            label="Label size"
            min={1}
            max={7}
            step={0.1}
            value={settings.labelSize}
            display={`${settings.labelSize.toFixed(1)}%`}
            onChange={value => change('labelSize', value)}
            description="How large the design number label appears on the photo, as a share of image height."
          />
          <StudioButton
            title="Save design number"
            onPress={() => save('design')}
            loading={saving === 'design'}
            disabled={!!saving}
          />
        </StudioCard>
      </WorkspaceRequestState>
    </WorkspaceScreen>
  );
}
const styles = StyleSheet.create({
  sample: { height: 392.5, overflow: 'hidden', borderRadius: 10 },
  photo: { width: '100%', height: 392.5 },
  cornerLogo: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'transparent',
  },
  watermark: {
    position: 'absolute',
    left: 24,
    right: 24,
    height: 141,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-25deg' }],
  },
  watermarkText: { color: 'white', fontSize: 21, lineHeight: 26, width: 280 },
  designNumber: {
    position: 'absolute',
    bottom: 10,
    backgroundColor: 'rgba(25,34,52,0.85)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 4,
  },
  ownPhoto: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderRadius: 8,
    backgroundColor: c.pale,
  },
  reset: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: c.background,
    borderRadius: 8,
  },
  upload: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: c.paleBorder,
    borderRadius: 10,
    backgroundColor: c.background,
    paddingHorizontal: 18,
    paddingVertical: 24,
    alignItems: 'center',
    gap: 8,
  },
  uploadIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.pale,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallLabel: { color: c.muted, fontSize: 10, lineHeight: 12 },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 10,
    gap: 8,
    borderRadius: 8,
    backgroundColor: c.background,
  },
  checkbox: {
    width: 14,
    height: 14,
    borderWidth: 1,
    borderColor: c.paleBorder,
    backgroundColor: 'white',
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outro: {
    padding: 14,
    gap: 14,
    backgroundColor: c.background,
    borderRadius: 10,
  },
  outroLabel: { fontSize: 11, lineHeight: 13, color: c.muted },
  select: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
});
