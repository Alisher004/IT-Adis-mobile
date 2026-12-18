import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';

import { nameWithExtension } from './validation';
import type { PickedFile } from './types';

/** Бардык файлдарды көрсөтөбүз (Android .py MIME'ин тааныбайт), форматты өзүбүз текшеребиз. */
export async function pickFile(): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (result.canceled) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, name: asset.name, size: asset.size };
}

export async function pickImage(): Promise<PickedFile | null> {
  const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
  if (result.canceled) return null;
  const asset = result.assets[0];
  return { uri: asset.uri, name: nameWithExtension(asset.fileName, asset.mimeType), size: asset.fileSize };
}
