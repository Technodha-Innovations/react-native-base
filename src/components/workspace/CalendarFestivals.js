// created by Lakshit Desai
import React from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StudioText, SectionHeading } from './WorkspaceComponents';
import { PlanningButton } from './PlanningComponents';

export function FestivalBadges({ festivals = [], onOpen, compact = false }) {
  if (!festivals.length) return null;
  return (
    <View style={{ gap: 3, alignSelf: 'stretch' }}>
      {festivals.slice(0, 2).map((festival, index) => (
        <Pressable
          key={`${festival.id || festival.name}:${index}`}
          accessibilityRole="button"
          accessibilityLabel={`${festival.name}, festival details`}
          onPress={event => {
            event.stopPropagation();
            onOpen();
          }}
          style={{
            backgroundColor: '#FFF2CC',
            borderRadius: 5,
            padding: compact ? 2 : 7,
          }}
        >
          <StudioText
            numberOfLines={compact ? 2 : undefined}
            style={{
              color: '#775100',
              fontSize: compact ? 8 : 12,
              lineHeight: compact ? 10 : 17,
            }}
          >
            {festival.name}
          </StudioText>
        </Pressable>
      ))}
      {festivals.length > 2 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Show all ${festivals.length} festivals`}
          onPress={event => {
            event.stopPropagation();
            onOpen();
          }}
          style={{ paddingVertical: 4 }}
        >
          <StudioText style={{ color: '#4D50CC', fontSize: compact ? 9 : 12 }}>
            +{festivals.length - 2} more
          </StudioText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function FestivalSheet({ day, festivals = [], onClose }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible={Boolean(day)}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={{
          flex: 1,
          justifyContent: 'flex-end',
          backgroundColor: 'rgba(17,22,56,0.5)',
        }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close festival details"
          onPress={onClose}
          style={{ flex: 1 }}
        />
        <View
          accessibilityViewIsModal
          style={{
            backgroundColor: 'white',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            padding: 24,
            paddingBottom: 20 + insets.bottom,
            maxHeight: '75%',
            gap: 16,
          }}
        >
          <SectionHeading title="Festivals" description={day} />
          <ScrollView contentContainerStyle={{ gap: 16 }}>
            {festivals.map((festival, index) => (
              <View
                key={`${festival.id || festival.name}:${index}`}
                style={{ gap: 5 }}
              >
                <StudioText weight="600">{festival.name}</StudioText>
                {festival.note ? (
                  <StudioText style={{ fontSize: 12 }}>
                    {festival.note}
                  </StudioText>
                ) : null}
              </View>
            ))}
          </ScrollView>
          <PlanningButton
            title="Close"
            icon="close"
            secondary
            onPress={onClose}
          />
        </View>
      </View>
    </Modal>
  );
}
