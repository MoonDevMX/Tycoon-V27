import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../../src/game/state';
import { T } from '../../src/ui/theme';
import { TopBar } from '../../src/ui/components';
import { uiAlert } from '../../src/ui/ui-alert';

export default function CinemaDetail() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const { state, setCinemaPrices, programOwnedCinemaMovies, signRivalMovieDeal } = useGame();
  const [tab, setTab] = useState<'program' | 'pricing' | 'deals'>('program');
  const [tickerTicket, setTickerTicket] = useState('');
  const [tickerPop, setTickerPop] = useState('');
  const [tickerDrink, setTickerDrink] = useState('');
  const [dealMovieId, setDealMovieId] = useState<string | null>(null);
  const [dealWeeks, setDealWeeks] = useState('4');

  if (!state) return null;
  const cinema = (state.ownedCinemas || []).find(c => c.id === params.id);
  if (!cinema) return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Cinema" onBack={() => router.back()} />
      <View style={s.empty}><Text style={s.emptyT}>Cinema not found</Text></View>
    </SafeAreaView>
  );

  const ownReleased = state.movies.filter(m => m.studioId === state.player.id && m.status === 'released');
  const rivalReleased = state.movies.filter(m => m.studioId !== state.player.id && m.status === 'released');
  const dealedRivalIds = new Set((cinema.activeRivalDeals || []).map(d => d.movieId));
  const programmable = [...ownReleased, ...rivalReleased.filter(m => dealedRivalIds.has(m.id))];

  const toggleSchedule = (movieId: string) => {
    let ids = [...cinema.scheduledMovieIds];
    if (ids.includes(movieId)) ids = ids.filter(id => id !== movieId);
    else if (ids.length < cinema.screens) ids.push(movieId);
    else { uiAlert('Screens full', `Max ${cinema.screens} films at once. Remove one first.`); return; }
    const r = programOwnedCinemaMovies(cinema.id, ids);
    if (r.error) uiAlert('Failed', r.error);
  };

  const applyPrices = () => {
    const ticket = tickerTicket ? parseFloat(tickerTicket) : undefined;
    const pop = tickerPop ? parseFloat(tickerPop) : undefined;
    const drink = tickerDrink ? parseFloat(tickerDrink) : undefined;
    const r = setCinemaPrices(cinema.id, { ticketPrice: ticket, popcornPrice: pop, drinkPrice: drink });
    if (r.error) uiAlert('Failed', r.error);
    else { uiAlert('Prices updated ✓', 'New rates apply from next week.'); setTickerTicket(''); setTickerPop(''); setTickerDrink(''); }
  };

  const submitDeal = () => {
    if (!dealMovieId) return;
    const w = parseInt(dealWeeks, 10) || 0;
    if (w < 1 || w > 26) { uiAlert('Invalid', 'Weeks must be 1–26.'); return; }
    const r = signRivalMovieDeal({ cinemaId: cinema.id, movieId: dealMovieId, weeks: w });
    if (r.error) { uiAlert('Failed', r.error); return; }
    setDealMovieId(null);
    setDealWeeks('4');
    uiAlert('Deal signed ✓', `Paid $${(r.feeM || 0).toFixed(2)}M total. Schedule it on a screen now.`);
  };

  const tierColor = cinema.tier === 'IMAX' ? T.magenta : cinema.tier === 'Multiplex' ? T.cyan : T.yellow;

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title={cinema.name} onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />

      {/* Header card */}
      <View style={[s.headerCard, { borderLeftColor: tierColor }]}>
        <Text style={s.heading}>{cinema.tier} · {cinema.region}</Text>
        <View style={s.headerStats}>
          <Text style={s.headerStat}>{cinema.screens} screens × {cinema.seatsPerScreen} seats</Text>
          <Text style={s.headerStat}>Reputation {cinema.reputation.toFixed(0)}/100</Text>
        </View>
        <View style={s.headerStats}>
          <Text style={s.headerStat}>🎟 ${cinema.weeklyRevenueM.toFixed(2)}M last wk</Text>
          <Text style={s.headerStat}>👥 {(cinema.weeklyAttendance / 1000).toFixed(1)}K attendance</Text>
        </View>
        <Text style={s.headerLifetime}>Lifetime: ${cinema.totalRevenueM.toFixed(2)}M · upkeep ${cinema.upkeepCostPerWeekM.toFixed(2)}M/wk</Text>
      </View>

      {/* Tabs */}
      <View style={s.tabsRow}>
        {(['program', 'pricing', 'deals'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[s.tab, tab === t && { backgroundColor: tierColor }]}
            onPress={() => setTab(t)}
            testID={`tab-${t}`}
          >
            <Text style={[s.tabTxt, tab === t && { color: T.cardDark }]}>
              {t === 'program' ? 'PROGRAM' : t === 'pricing' ? 'PRICING' : 'RIVAL DEALS'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 100 }}>
        {tab === 'program' && (
          <>
            <Text style={s.section}>Now Showing ({cinema.scheduledMovieIds.length}/{cinema.screens})</Text>
            <Text style={s.subInfo}>Tap a film to add/remove from this cinema. Owned films are free; rival films need a deal first.</Text>
            {programmable.length === 0 ? (
              <View style={s.emptyBlock}>
                <Text style={s.emptyT}>No programmable films yet</Text>
                <Text style={s.emptyS}>Release one of your own movies, or sign a rival deal in the DEALS tab.</Text>
              </View>
            ) : programmable.map(m => {
              const isOwn = m.studioId === state.player.id;
              const scheduled = cinema.scheduledMovieIds.includes(m.id);
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[s.row, scheduled && { borderColor: T.green, backgroundColor: 'rgba(134,183,46,0.10)' }]}
                  onPress={() => toggleSchedule(m.id)}
                  testID={`program-${m.id}`}
                >
                  <MaterialCommunityIcons name={scheduled ? 'checkbox-marked' : 'checkbox-blank-outline'} size={18} color={scheduled ? T.green : T.textMute} />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={s.rowTitle} numberOfLines={1}>{m.title}</Text>
                    <Text style={s.rowSub}>
                      {isOwn ? '⭐ OWN' : '🤝 LICENSED'} · Y{m.releaseYear} · {m.criticScore}/100 · ${m.boxOffice.toFixed(2)}B BO
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </>
        )}

        {tab === 'pricing' && (
          <>
            <Text style={s.section}>Current Rates</Text>
            <View style={s.priceRow}>
              <Text style={s.priceL}>🎟 Ticket</Text>
              <Text style={s.priceR}>${cinema.ticketPrice.toFixed(2)}</Text>
            </View>
            <View style={s.priceRow}>
              <Text style={s.priceL}>🍿 Popcorn</Text>
              <Text style={s.priceR}>${cinema.popcornPrice.toFixed(2)}</Text>
            </View>
            <View style={s.priceRow}>
              <Text style={s.priceL}>🥤 Drink</Text>
              <Text style={s.priceR}>${cinema.drinkPrice.toFixed(2)}</Text>
            </View>

            <Text style={s.section}>Update Prices (leave blank to keep)</Text>
            <View style={s.inputRow}>
              <Text style={s.priceL}>Ticket $</Text>
              <TextInput value={tickerTicket} onChangeText={setTickerTicket} keyboardType="decimal-pad" style={s.priceInp} placeholder={cinema.ticketPrice.toFixed(2)} placeholderTextColor={T.textMute} testID="set-ticket" />
            </View>
            <View style={s.inputRow}>
              <Text style={s.priceL}>Popcorn $</Text>
              <TextInput value={tickerPop} onChangeText={setTickerPop} keyboardType="decimal-pad" style={s.priceInp} placeholder={cinema.popcornPrice.toFixed(2)} placeholderTextColor={T.textMute} testID="set-popcorn" />
            </View>
            <View style={s.inputRow}>
              <Text style={s.priceL}>Drink $</Text>
              <TextInput value={tickerDrink} onChangeText={setTickerDrink} keyboardType="decimal-pad" style={s.priceInp} placeholder={cinema.drinkPrice.toFixed(2)} placeholderTextColor={T.textMute} testID="set-drink" />
            </View>
            <TouchableOpacity style={s.applyBtn} onPress={applyPrices} testID="apply-prices">
              <Text style={s.applyBtnT}>APPLY PRICES</Text>
            </TouchableOpacity>
            <Text style={s.tip}>💡 Higher ticket = fewer attendees but better margin. Region price-sensitivity varies (LATAM/AFRICA more sensitive).</Text>
          </>
        )}

        {tab === 'deals' && (
          <>
            <Text style={s.section}>Active Rival Deals ({(cinema.activeRivalDeals || []).length})</Text>
            {(cinema.activeRivalDeals || []).length === 0 ? (
              <Text style={s.subInfo}>No active rival film deals.</Text>
            ) : (cinema.activeRivalDeals || []).map(d => {
              const m = state.movies.find(mm => mm.id === d.movieId);
              const wkLeft = (d.expiresYear * 48 + d.expiresWeek) - (state.year * 48 + state.week);
              return (
                <View key={d.movieId} style={s.dealCard}>
                  <Text style={s.rowTitle} numberOfLines={1}>{m?.title || 'Film'}</Text>
                  <Text style={s.rowSub}>${d.flatFeePerWeekM.toFixed(2)}M/wk · {wkLeft}w left</Text>
                </View>
              );
            })}

            <Text style={s.section}>License a Rival Film</Text>
            <Text style={s.subInfo}>Sign a flat per-week fee to play a rival's released film. Pricing scales with their box office.</Text>
            {rivalReleased.length === 0 ? (
              <Text style={s.subInfo}>No rival films available yet.</Text>
            ) : rivalReleased.slice(0, 30).map(m => {
              const already = dealedRivalIds.has(m.id);
              return (
                <TouchableOpacity
                  key={m.id}
                  style={[s.row, already && { opacity: 0.4 }]}
                  disabled={already}
                  onPress={() => { setDealMovieId(m.id); setDealWeeks('4'); }}
                  testID={`pick-rival-${m.id}`}
                >
                  <MaterialCommunityIcons name="movie-open" size={18} color={T.cyan} />
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={s.rowTitle} numberOfLines={1}>{m.title}</Text>
                    <Text style={s.rowSub}>{state.rivals.find(r => r.id === m.studioId)?.name || 'Studio'} · ${m.boxOffice.toFixed(2)}B BO · {m.criticScore}/100</Text>
                  </View>
                  {already && <Text style={s.smallTag}>SIGNED</Text>}
                </TouchableOpacity>
              );
            })}
          </>
        )}
      </ScrollView>

      {/* Deal modal */}
      <Modal visible={!!dealMovieId} transparent animationType="slide" onRequestClose={() => setDealMovieId(null)}>
        {dealMovieId ? (() => {
          const m = state.movies.find(mm => mm.id === dealMovieId);
          if (!m) return <View />;
          const w = parseInt(dealWeeks, 10) || 0;
          const baseFee = 0.05 + Math.min(0.6, (m.boxOffice || 0) * 0.08);
          const perWeek = baseFee * (1 + (cinema.reputation - 60) * 0.005);
          const total = perWeek * w;
          return (
            <View style={s.modalBg}>
              <SafeAreaView edges={['top']} style={{ width: '100%' }}>
                <View style={s.modalCard}>
                  <Text style={s.modalT}>License "{m.title}"</Text>
                  <Text style={s.modalSub}>Per-week flat fee scales with box office and your cinema reputation.</Text>
                  <Text style={s.modalLbl}>WEEKS (1–26)</Text>
                  <TextInput value={dealWeeks} onChangeText={(v) => setDealWeeks(v.replace(/[^0-9]/g, ''))} keyboardType="numeric" style={s.modalInp} testID="deal-weeks" />
                  <View style={s.quoteBox}>
                    <Text style={s.quoteLbl}>WEEKLY FEE</Text>
                    <Text style={s.quoteVal}>${perWeek.toFixed(2)}M/wk</Text>
                    <Text style={s.quoteSub}>Total upfront: ${total.toFixed(2)}M · Cash ${(state.player.cash * 1000).toFixed(0)}M</Text>
                  </View>
                  <TouchableOpacity style={s.signBtn} onPress={submitDeal} testID="sign-deal">
                    <MaterialCommunityIcons name="handshake" size={20} color={T.cardDark} />
                    <Text style={s.signTxt}>SIGN DEAL</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setDealMovieId(null)} style={s.cancelBtn}>
                    <Text style={s.cancelTxt}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              </SafeAreaView>
            </View>
          );
        })() : <View />}
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  headerCard: { margin: 12, padding: 12, backgroundColor: T.cardDark, borderRadius: 10, borderLeftWidth: 5, borderLeftColor: T.cyan },
  heading: { color: T.text, fontWeight: '900', fontSize: 14, letterSpacing: 1 },
  headerStats: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  headerStat: { color: T.textDim, fontSize: 12, fontWeight: '700' },
  headerLifetime: { color: T.textMute, fontSize: 11, marginTop: 6 },
  tabsRow: { flexDirection: 'row', paddingHorizontal: 12, gap: 6 },
  tab: { flex: 1, paddingVertical: 10, backgroundColor: T.cardDark, borderRadius: 8, alignItems: 'center', borderWidth: 1, borderColor: T.border },
  tabTxt: { color: T.textDim, fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  section: { color: T.textMute, fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 14, marginBottom: 6 },
  subInfo: { color: T.textDim, fontSize: 11, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 8, marginBottom: 6, borderWidth: 1, borderColor: T.border },
  rowTitle: { color: T.text, fontWeight: '800', fontSize: 13 },
  rowSub: { color: T.textDim, fontSize: 11, marginTop: 2 },
  emptyBlock: { padding: 20, alignItems: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyT: { color: T.text, fontWeight: '900', fontSize: 16 },
  emptyS: { color: T.textDim, fontSize: 12, textAlign: 'center', marginTop: 6 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: T.cardDark, padding: 10, borderRadius: 8, marginBottom: 6 },
  priceL: { color: T.text, fontWeight: '700', fontSize: 13 },
  priceR: { color: T.green, fontWeight: '900', fontSize: 16 },
  inputRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  priceInp: { flex: 1, backgroundColor: T.cardDark, color: T.text, padding: 8, borderRadius: 6, borderWidth: 1, borderColor: T.border },
  applyBtn: { backgroundColor: T.cyan, paddingVertical: 12, borderRadius: 10, alignItems: 'center', marginTop: 8 },
  applyBtnT: { color: T.cardDark, fontWeight: '900', letterSpacing: 1 },
  tip: { color: T.textMute, fontSize: 10, marginTop: 8 },
  dealCard: { backgroundColor: T.cardDark, padding: 10, borderRadius: 8, marginBottom: 6, borderLeftWidth: 3, borderLeftColor: T.yellow },
  smallTag: { color: T.green, fontWeight: '900', fontSize: 9, letterSpacing: 1 },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: T.panel, padding: 16, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  modalT: { color: T.text, fontWeight: '900', fontSize: 18 },
  modalSub: { color: T.textDim, fontSize: 12, marginTop: 4 },
  modalLbl: { color: T.textMute, fontSize: 11, fontWeight: '900', letterSpacing: 1, marginTop: 12, marginBottom: 6 },
  modalInp: { backgroundColor: T.cardDark, color: T.text, padding: 12, borderRadius: 8, borderWidth: 1, borderColor: T.border },
  quoteBox: { marginTop: 12, padding: 12, backgroundColor: T.cardDark, borderRadius: 10, borderWidth: 1, borderColor: T.border },
  quoteLbl: { color: T.textMute, fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  quoteVal: { color: T.green, fontWeight: '900', fontSize: 22, marginTop: 2 },
  quoteSub: { color: T.textDim, fontSize: 11, marginTop: 2 },
  signBtn: { backgroundColor: T.green, paddingVertical: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 12 },
  signTxt: { color: T.cardDark, fontWeight: '900', letterSpacing: 1 },
  cancelBtn: { paddingVertical: 12, alignItems: 'center', marginTop: 6 },
  cancelTxt: { color: T.textDim, fontWeight: '700' },
});
