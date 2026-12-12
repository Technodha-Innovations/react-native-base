// created by Lakshit Desai
import React, { useEffect, useState } from 'react';
import { Keyboard, View } from 'react-native';
import AccountSettingsLayout from '../components/workspace/AccountSettingsLayout';
import AccountInformationPanel from '../features/account/AccountInformationPanel';
import PasswordPanel from '../features/account/PasswordPanel';
import SecurityPanel from '../features/account/SecurityPanel';

const sections = {
  Profile: AccountInformationPanel,
  Password: PasswordPanel,
  Sessions: SecurityPanel,
};

export default function AccountSettingsScreen({
  navigation,
  route,
  initialSection = 'Profile',
}) {
  const requested = route?.params?.section;
  const [section, setSection] = useState(
    Object.hasOwn(sections, requested) ? requested : initialSection,
  );
  useEffect(() => {
    if (Object.hasOwn(sections, requested)) {
      Keyboard.dismiss();
      setSection(requested);
    }
  }, [requested]);

  function selectSection(next) {
    Keyboard.dismiss();
    setSection(next);
    navigation.setParams?.({ section: next });
  }

  return (
    <AccountSettingsLayout
      navigation={navigation}
      tab={section}
      onTabChange={selectSection}
    >
      <View testID="account-settings-content">
        {Object.entries(sections).map(([name, Panel]) => {
          const hidden = name !== section;
          return (
            <View
              key={name}
              testID={`account-section-${name}`}
              style={{ display: hidden ? 'none' : 'flex' }}
              accessibilityElementsHidden={hidden}
              importantForAccessibility={
                hidden ? 'no-hide-descendants' : 'auto'
              }
              pointerEvents={hidden ? 'none' : 'auto'}
            >
              <Panel navigation={navigation} />
            </View>
          );
        })}
      </View>
    </AccountSettingsLayout>
  );
}
