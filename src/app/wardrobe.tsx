import { Redirect } from "expo-router";

// Keep existing wardrobe deep links working.
export default function Wardrobe() {
  return <Redirect href="/closet" />;
}
