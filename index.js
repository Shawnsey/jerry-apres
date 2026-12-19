// The background location tasks must be defined before anything renders, also when
// Android or iOS wakes the app with no screen (ADR-0002).
import './src/lib/location';
import 'expo-router/entry';
