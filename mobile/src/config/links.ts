import { Alert, Linking } from 'react-native';

/** Public privacy policy (served by the API at GET /privacy, outside /api/v1). */
export const PRIVACY_POLICY_URL = 'https://family-habit-api.onrender.com/privacy';

/** Opens the privacy policy in the system browser (expo-web-browser is not installed). */
export async function openPrivacyPolicy(): Promise<void> {
  try {
    await Linking.openURL(PRIVACY_POLICY_URL);
  } catch {
    Alert.alert('Нууцлалын бодлого', `Хөтөч нээж чадсангүй. Хаяг: ${PRIVACY_POLICY_URL}`);
  }
}
