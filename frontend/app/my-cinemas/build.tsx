import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar } from '../../src/ui/components';
import { uiAlert } from '../../src/ui/ui-alert';
import { CINEMA_TIER_CONFIGS, CINEMA_REGIONS } from '../../src/game/data';
import type { CinemaTier, CinemaRegion } from '../../src/game/types';

export default function BuildCinema() {
  const router = useRouter();
  const { state, buildOwnedCinema } = useGame();
  const [name, setName] = useState('');
  const [tier, setTier] = useState<CinemaTier>('Multiplex');
  const [region, setRegion] = useState<CinemaRegion>('North America');

  if (!state) return null;
  const cfg = CINEMA_TIER_CONFIGS[tier];
  const canAfford = state.player.cash * 1000 >= cfg.buildCostM;

  const submit = () => {
    if (!name.trim()) { uiAlert('Name required', 'Give your cinema a name.'); return; }
    const r = buildOwnedCinema({ name: name.trim(), region, tier });
    if (r.error) { uiAlert('Build failed', r.error); return; }
    uiAlert('Cinema built ✓', `${name.trim()} now open in ${region}.`);
    router.replace((`/my-cinemas/${r.cinemaId}`) as any);
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Build a Cinema" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 100 }}>
        <Text style={s.section}>Cinema Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g., Moon Plaza Cinemas"
          placeholderTextColor={T.textMute}
          style={s.input}
          maxLength={36}
          testID="cinema-name-input"
        />

        <Text style={s.section}>Tier</Text>
        <View style={s.tierGrid}>
          {(['Boutique', 'Multiplex', 'IMAX'] as CinemaTier[]).map(t => {
            const tcfg = CINEMA_TIER_CONFIGS[t];
            const active = tier === t;
            const tierColor = t === 'IMAX' ? T.magenta : t === 'Multiplex' ? T.cyan : T.yellow;
            return (
              <TouchableOpacity
                key={t}
                style={[s.tierCard, active && { borderColor: tierColor, borderWidth: 3 }]}
                onPress={() => setTier(t)}
                testID={`tier-${t}`}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <MaterialCommunityIcons
                    name={t === 'IMAX' ? 'movie-open-star' : t === 'Multiplex' ? 'theater' : 'movie-roll'}
                    size={20}
                    color={tierColor}
                  />
                  <Text style={[s.tierName, { color: tierColor }]}>{t}</Text>
                </View>
                <Text style={s.tierDesc}>{tcfg.description}</Text>
                <View style={s.tierMeta}>
                  <Text style={s.tierMetaT}>${tcfg.buildCostM}M build</Text>
                  <Text style={s.tierMetaT}>{tcfg.screens}× screens</Text>
                  <Text style={s.tierMetaT}>{tcfg.seatsPerScreen} seats</Text>
                </View>
                <Text style={s.tierUpkeep}>Upkeep ${tcfg.upkeepCostPerWeekM.toFixed(2)}M/wk · default ticket ${tcfg.defaultTicketPrice}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={s.section}>Region</Text>
        <View style={s.regionGrid}>
          {CINEMA_REGIONS.map(r => {
            const active = region === r;
            return (
              <TouchableOpacity
                key={r}
                style={[s.regionChip, active && { backgroundColor: T.cyan, borderColor: T.cyan }]}
                onPress={() => setRegion(r)}
                testID={`region-${r}`}
              >
                <Text style={[s.regionTxt, active && { color: T.cardDark }]}>{r}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={s.summary}>
          <Text style={s.summaryT}>Total Build Cost: ${cfg.buildCostM}M</Text>
          <Text style={s.summarySub}>Your cash: ${(state.player.cash * 1000).toFixed(0)}M</Text>
          {!canAfford && <Text style={s.warn}>⚠ Insufficient cash</Text>}
        </View>

        <TouchableOpacity
          style={[s.cta, !canAfford && { opacity: 0.5 }]}
          disabled={!canAfford}
          onPress={submit}
          testID="build-submit"
        >
          <MaterialCommunityIcons name="hammer" size={20} color={T.cardDark} />
          <Text style={s.ctaTxt}>BUILD CINEMA</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  section: { color: T.textMute, fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  input: { backgroundColor: T.cardDark, color: T.text, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: T.border },
  tierGrid: { gap: 10 },
  tierCard: { backgroundColor: T.cardDark, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: T.border },
  tierName: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  tierDesc: { color: T.textDim, fontSize: 11, marginTop: 6 },
  tierMeta: { flexDirection: 'row', gap: 12, marginTop: 8 },
  tierMetaT: { color: T.text, fontSize: 11, fontWeight: '700' },
  tierUpkeep: { color: T.textMute, fontSize: 10, marginTop: 4 },
  regionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  regionChip: { paddingHorizontal: 12, paddingVertical: 8, backgroundColor: T.cardDark, borderRadius: 8, borderWidth: 1, borderColor: T.border },
  regionTxt: { color: T.text, fontWeight: '700', fontSize: 12 },
  summary: { marginTop: 18, padding: 12, backgroundColor: T.cardDark, borderRadius: 10, borderWidth: 1, borderColor: T.border },
  summaryT: { color: T.text, fontWeight: '900', fontSize: 16 },
  summarySub: { color: T.textDim, fontSize: 12, marginTop: 4 },
  warn: { color: T.orange, fontSize: 12, marginTop: 6, fontWeight: '700' },
  cta: { backgroundColor: T.green, paddingVertical: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 14 },
  ctaTxt: { color: T.cardDark, fontWeight: '900', fontSize: 14, letterSpacing: 1 },
});
