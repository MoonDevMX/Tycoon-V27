import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar } from '../../src/ui/components';

export default function MyCinemasIndex() {
  const router = useRouter();
  const { state } = useGame();
  if (!state) return null;
  const myCinemas = (state.ownedCinemas || []).filter(c => c.studioId === state.player.id);
  const totalRev = myCinemas.reduce((a, c) => a + c.totalRevenueM, 0);
  const lastWeekRev = myCinemas.reduce((a, c) => a + c.weeklyRevenueM, 0);

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="My Cinemas" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />
      <View style={s.summaryRow}>
        <View style={s.statCard}>
          <Text style={s.statLbl}>CINEMAS</Text>
          <Text style={s.statVal}>{myCinemas.length}</Text>
        </View>
        <View style={s.statCard}>
          <Text style={s.statLbl}>LAST WEEK</Text>
          <Text style={[s.statVal, { color: T.green }]}>${lastWeekRev.toFixed(2)}M</Text>
        </View>
        <View style={s.statCard}>
          <Text style={s.statLbl}>LIFETIME</Text>
          <Text style={[s.statVal, { color: T.cyan }]}>${totalRev.toFixed(1)}M</Text>
        </View>
      </View>

      <FlatList
        data={myCinemas}
        keyExtractor={c => c.id}
        contentContainerStyle={{ padding: 12, paddingBottom: 100 }}
        ListEmptyComponent={
          <View style={s.empty}>
            <MaterialCommunityIcons name="theater" size={56} color={T.textMute} />
            <Text style={s.emptyT}>No cinemas yet</Text>
            <Text style={s.emptyS}>Build your first cinema to compete with rival chains. Earn ticket + concession revenue weekly.</Text>
          </View>
        }
        renderItem={({ item: c }) => {
          const tierColor = c.tier === 'IMAX' ? T.magenta : c.tier === 'Multiplex' ? T.cyan : T.yellow;
          return (
            <TouchableOpacity
              style={[s.card, { borderLeftColor: tierColor }]}
              onPress={() => router.push((`/my-cinemas/${c.id}`) as any)}
              testID={`my-cinema-${c.id}`}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={s.title} numberOfLines={1}>{c.name}</Text>
                  <Text style={s.sub}>{c.tier} · {c.region} · {c.screens} screens · rep {c.reputation.toFixed(0)}</Text>
                </View>
                <View style={[s.tierBadge, { backgroundColor: tierColor }]}>
                  <Text style={s.tierBadgeT}>{c.tier.toUpperCase()}</Text>
                </View>
              </View>
              <View style={s.statsRow}>
                <Text style={s.statTxt}>🎟 ${c.weeklyRevenueM.toFixed(2)}M/wk</Text>
                <Text style={s.statTxt}>👥 {(c.weeklyAttendance / 1000).toFixed(1)}K</Text>
                <Text style={s.statTxt}>📽 {c.scheduledMovieIds.length}/{c.screens} programmed</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      <TouchableOpacity style={s.fab} onPress={() => router.push('/my-cinemas/build' as any)} testID="build-cinema-btn">
        <MaterialCommunityIcons name="plus-circle" size={22} color={T.cardDark} />
        <Text style={s.fabTxt}>BUILD NEW CINEMA</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  summaryRow: { flexDirection: 'row', padding: 12, gap: 8 },
  statCard: { flex: 1, backgroundColor: T.cardDark, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: T.border, alignItems: 'center' },
  statLbl: { color: T.textMute, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  statVal: { color: T.text, fontSize: 18, fontWeight: '900', marginTop: 2 },
  card: { backgroundColor: T.cardDark, padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 1, borderColor: T.border, borderLeftWidth: 5 },
  title: { color: T.text, fontWeight: '900', fontSize: 16 },
  sub: { color: T.textDim, fontSize: 11, marginTop: 2 },
  tierBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  tierBadgeT: { color: T.cardDark, fontWeight: '900', fontSize: 10, letterSpacing: 1 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: T.border },
  statTxt: { color: T.textDim, fontSize: 11, fontWeight: '700' },
  empty: { alignItems: 'center', padding: 30, gap: 8 },
  emptyT: { color: T.text, fontWeight: '900', fontSize: 18, marginTop: 8 },
  emptyS: { color: T.textDim, fontSize: 12, textAlign: 'center' },
  fab: { position: 'absolute', bottom: 20, left: 20, right: 20, backgroundColor: T.green, paddingVertical: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  fabTxt: { color: T.cardDark, fontWeight: '900', fontSize: 14, letterSpacing: 1 },
});
;
