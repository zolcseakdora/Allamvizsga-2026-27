/**
 * Kártyarács: a kártyák balról töltik a sorokat, egyforma közzel.
 * (A korábbi `justifyContent: 'space-between'` a hiányos utolsó sorban a kártyákat a
 * két szélre tolta, középen hézaggal – pl. 5 FebruTális-galériamappánál.)
 */
export function cardGridItemStyle(index: number, columns: number) {
  const width = 100 / columns - 1.5;
  const gap = columns > 1 ? (100 - columns * width) / (columns - 1) : 0;
  return {
    width: `${width}%` as `${number}%`,
    marginRight: (index % columns === columns - 1 ? 0 : `${gap}%`) as number | `${number}%`,
  };
}
