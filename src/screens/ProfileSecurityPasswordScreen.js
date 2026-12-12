// created by Lakshit Desai
import React from 'react';
import AccountSettingsScreen from './AccountSettingsScreen';

export default function ProfileSecurityPasswordScreen(props) {
  return <AccountSettingsScreen {...props} initialSection="Password" />;
}
