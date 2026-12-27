/// <reference types="expo/types/metro-require" />
// expo-file-system as the app uses it: the trail maps, already "downloaded".
import { Asset } from 'expo-asset';

const maps = require.context('../supabase/maps', false, /\.png$/);

export class File {
  exists = true;
  uri: string;
  constructor(...parts: string[]) { this.uri = Asset.fromModule(maps(`./${parts.at(-1)}`)).uri; }
}
export class Directory {}
export const Paths = {};
