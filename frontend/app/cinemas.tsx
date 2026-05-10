import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal, TextInput, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useGame } from '../src/game/state';
import { T } from '../src/ui/theme';
import { TopBar, NeonStat, SectionHeader } from '../src/ui/components';
import { uiAlert } from '../src/ui/ui-alert';
import { CINEMA_CHAINS, CINEMA_REGIONS, cinemaDealRange, monthOf, MONTH_NAMES, WEEKS_PER_YEAR } from '../src/game/data';

type Tab = 'deals' | 'manager' | 'bulk' | 'calendar';

export default function CinemasScreen() {
  const router = useRouter();
  const { state, signCinemaDeal, generateCinemaProposals, approveCinemaProposal, rejectCinemaProposal, bulkSignCinemaDeals, scheduleMovieInCinemas, unscheduleMovieFromCinemas } = useGame();
  const [tab, setTab] = useState<Tab>('deals');
  const [chainId, setChainId] = useState<string | null>(null);
  const [years, setYears] = useState(7);
  const [openShare, setOpenShare] = useState('');
  const [lateShare, setLateShare] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err' | 'counter'; text: string } | null>(null);
  const [chainCounter, setChainCounter] = useState<{ openShare: number; lateShare: number; years: number; reason: string } | null>(null);
  const [round, setRound] = useState(1);

  // Bulk-build state
  const [bulkSelected, setBulkSelected] = useState<Set<string>>(new Set());
  const [bulkYears, setBulkYears] = useState(7);

  // Calendar/scheduling state
  const [scheduleMovieId, setScheduleMovieId] = useState<string | null>(null);
  const [scheduleChains, setScheduleChains] = useState<Set<string>>(new Set());
  const [scheduleWeek, setScheduleWeek] = useState<number>(1);
  const [scheduleYear, setScheduleYear] = useState<number>(0);

  if (!state) return null;
  const playerDeals = (state.cinemaDeals || []).filter(d => d.studioId === state.player.id);
  const proposals = state.cinemaProposals || [];
  const calendar = state.cinemaCalendar || [];
  const playerMovies = state.movies.filter(m => m.studioId === state.player.id);

  const openModal = (id: string) => {
    const chain = CINEMA_CHAINS.find(c => c.id === id);
    if (!chain) return;
    const range = cinemaDealRange(chain.reputation, state.player.rating);
    setChainId(id);
    setYears(7);
    setOpenShare(((range.minOpen + range.maxOpen) / 2).toFixed(2));
    setLateShare(((range.minLate + range.maxLate) / 2).toFixed(2));
    setStatusMsg(null);
    setChainCounter(null);
    setRound(1);
  };

  const submitDeal = () => {
    if (!chainId) return;
    const o = parseFloat(openShare); const l = parseFloat(lateShare);
    if (isNaN(o) || isNaN(l)) { setStatusMsg({ kind: 'err', text: 'Enter both shares as decimals (e.g., 0.65).' }); uiAlert('Invalid', 'Enter both shares as decimals (e.g., 0.65).'); return; }
    const r = signCinemaDeal(chainId, years, o, l);
    if (r.error) { setStatusMsg({ kind: 'err', text: `❌ ${r.error}` }); uiAlert('Negotiation Failed', r.error); return; }
    if (r.counter) {
      setChainCounter(r.counter);
      setRound(round + 1);
      setStatusMsg({ kind: 'counter', text: `🤝 Round ${round}: ${CINEMA_CHAINS.find(c => c.id === chainId)?.name} counters — opening ${(r.counter.openShare * 100).toFixed(0)}% / late ${(r.counter.lateShare * 100).toFixed(0)}% / ${r.counter.years}y (${r.counter.reason}).` });
      return;
    }
    const chainName = CINEMA_CHAINS.find(c => c.id === chainId)?.name || 'this chain';
    setStatusMsg({ kind: 'ok', text: `✅ Deal signed with ${chainName} for ${years} years.` });
    uiAlert('Cinema Deal Signed ✓', `Welcome to the ${chainName} circuit. ${years}-year term locked in.`);
    setTimeout(() => { setChainId(null); setStatusMsg(null); setChainCounter(null); setRound(1); }, 900);
  };

  const acceptCounter = () => {
    if (!chainId || !chainCounter) return;
    const r = signCinemaDeal(chainId, chainCounter.years, chainCounter.openShare, chainCounter.lateShare);
    if (r.error) { setStatusMsg({ kind: 'err', text: `❌ ${r.error}` }); return; }
    if (r.counter) {
      setChainCounter(r.counter);
      setStatusMsg({ kind: 'counter', text: `Round ${round + 1}: counter ${(r.counter.openShare * 100).toFixed(0)}% / ${(r.counter.lateShare * 100).toFixed(0)}% / ${r.counter.years}y` });
      setRound(round + 1); return;
    }
    const chainName = CINEMA_CHAINS.find(c => c.id === chainId)?.name || 'this chain';
    setStatusMsg({ kind: 'ok', text: `✅ Counter accepted — ${chainName} signed for ${chainCounter.years} years.` });
    uiAlert('Cinema Deal Signed ✓', `${chainName} circuit. ${chainCounter.years}-year term.`);
    setTimeout(() => { setChainId(null); setStatusMsg(null); setChainCounter(null); setRound(1); }, 900);
  };

  // Bulk-build handlers
  const toggleBulk = (cid: string) => {
    setBulkSelected(prev => {
      const next = new Set(prev);
      if (next.has(cid)) next.delete(cid); else next.add(cid);
      return next;
    });
  };

  const submitBulk = () => {
    if (bulkSelected.size === 0) { uiAlert('Pick chains', 'Select at least one cinema chain.'); return; }
    const ids = Array.from(bulkSelected);
    const r = bulkSignCinemaDeals(ids, bulkYears);
    if (r.signed > 0) uiAlert('Bulk Build ✓', `${r.signed} deal${r.signed > 1 ? 's' : ''} signed${r.failed.length ? `\n${r.failed.length} failed:\n• ${r.failed.join('\n• ')}` : ''}.`);
    else uiAlert('Bulk Build', `0 signed.\nFailed:\n• ${r.failed.join('\n• ')}`);
    setBulkSelected(new Set());
  };

  // Manager handlers
  const refreshProposals = () => {
    const r = generateCinemaProposals();
    if (r.created > 0) uiAlert('Cinema Manager', `${r.created} new deal proposal${r.created > 1 ? 's' : ''} generated.`);
    else uiAlert('Cinema Manager', 'No new deals to propose right now — all chains have active deals or pending proposals.');
  };

  // Schedule handlers
  const openSchedule = (mid: string) => {
    const m = state.movies.find(mm => mm.id === mid);
    if (!m) return;
    setScheduleMovieId(mid);
    // Default to movie's release date or current week + 4
    const tw = m.targetReleaseWeek || (m.status === 'released' ? m.releaseWeek : Math.min(WEEKS_PER_YEAR, state.week + 4));
    const ty = m.targetReleaseYear || (m.status === 'released' ? m.releaseYear : state.year);
    setScheduleWeek(tw); setScheduleYear(ty);
    // Pre-select chains already in calendar for this movie
    const ex = calendar.find(c => c.movieId === mid);
    setScheduleChains(new Set(ex ? ex.chainIds : []));
  };

  const submitSchedule = () => {
    if (!scheduleMovieId) return;
    if (scheduleChains.size === 0) { uiAlert('Pick chains', 'Select at least one chain for this release.'); return; }
    const r = scheduleMovieInCinemas(scheduleMovieId, Array.from(scheduleChains), scheduleWeek, scheduleYear);
    if (r.error) { uiAlert('Cannot Schedule', r.error); return; }
    setScheduleMovieId(null); setScheduleChains(new Set());
    uiAlert('Scheduled ✓', `Release locked across ${scheduleChains.size} chain${scheduleChains.size > 1 ? 's' : ''}.`);
  };

  return (
    <SafeAreaView style={s.container} edges={['top', 'bottom']}>
      <TopBar title="Cinema Distribution" onBack={() => router.back()} onHome={() => router.replace('/dashboard')} />

      {/* Tab bar */}
      <View style={s.tabbar}>
        {([
          { k: 'deals' as Tab, label: 'Deals', icon: 'handshake' },
          { k: 'manager' as Tab, label: 'Manager', icon: 'robot', badge: proposals.length },
          { k: 'bulk' as Tab, label: 'Bulk', icon: 'package-variant' },
          { k: 'calendar' as Tab, label: 'Calendar', icon: 'calendar-month' },
        ]).map(t => (
          <TouchableOpacity
            key={t.k}
            style={[s.tabBtn, tab === t.k && s.tabBtnActive]}
            onPress={() => setTab(t.k)}
            testID={`tab-${t.k}`}>
            <MaterialCommunityIcons name={t.icon as any} size={16} color={tab === t.k ? T.cardDark : T.textDim} />
            <Text style={[s.tabTxt, tab === t.k && { color: T.cardDark }]}>{t.label}</Text>
            {(t as any).badge ? <View style={s.tabBadge}><Text style={s.tabBadgeTxt}>{(t as any).badge}</Text></View> : null}
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: 12, paddingBottom: 24 }}>
        {tab === 'deals' && (
          <>
            <View style={s.intro}>
              <MaterialCommunityIcons name="theater" size={28} color={T.cyan} />
              <Text style={s.introTxt}>Cinema deals share box office. Opening weeks favour studios; later weeks shift to cinemas.</Text>
            </View>

            {playerDeals.length > 0 ? (
              <>
                <SectionHeader title="Active Deals" />
                {playerDeals.map(d => {
                  const chain = CINEMA_CHAINS.find(c => c.id === d.chainId);
                  return (
                    <View key={d.id} style={s.dealCard} testID={`active-deal-${d.id}`}>
                      <Text style={s.chainName}>{chain?.name || '—'}</Text>
                      <Text style={s.chainSub}>{d.region} · {d.years}-year term · {d.guaranteedTheaters.toLocaleString()} theaters guaranteed</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 6 }}>
                        <NeonStat label="OPENING%" value={`${(d.openingStudioShare * 100).toFixed(0)}%`} color={T.green} />
                        <NeonStat label="LATE%" value={`${(d.lateStudioShare * 100).toFixed(0)}%`} color={T.yellow} />
                        <NeonStat label="EXPIRES" value={`Y${d.expiresYear}`} color={T.orange} />
                      </ScrollView>
                    </View>
                  );
                })}
              </>
            ) : null}

            <SectionHeader title="Available Chains" />
            {CINEMA_REGIONS.map(region => {
              const chains = CINEMA_CHAINS.filter(c => c.region === region);
              const activeInRegion = chains.filter(c => playerDeals.find(d => d.chainId === c.id)).length;
              return (
                <View key={region} style={{ marginTop: 10 }}>
                  <View style={s.regionBar}>
                    <MaterialCommunityIcons name="map-marker-radius" size={16} color={T.cardDark} />
                    <Text style={s.regionLbl}>{region.toUpperCase()}</Text>
                    <Text style={s.regionMeta}>{activeInRegion}/{chains.length} signed</Text>
                  </View>
                  {chains.map(chain => {
                    const existing = playerDeals.find(d => d.chainId === chain.id);
                    return (
                      <TouchableOpacity
                        key={chain.id}
                        style={[s.chainRow, existing && { borderColor: T.green }]}
                        onPress={() => existing ? uiAlert('Already signed', `Active deal with ${chain.name}.`) : openModal(chain.id)}
                        testID={`chain-${chain.id}`}>
                        <MaterialCommunityIcons name="theater" size={22} color={existing ? T.green : T.cyan} />
                        <View style={{ flex: 1, paddingHorizontal: 8 }}>
                          <Text style={s.chainName}>{chain.name}</Text>
                          <Text style={s.chainSub}>{chain.theaters.toLocaleString()} theaters · Reputation {chain.reputation}/100{existing ? ' · ACTIVE' : ''}</Text>
                        </View>
                        <MaterialCommunityIcons name={existing ? 'check-circle' : 'chevron-right'} size={22} color={existing ? T.green : T.textDim} />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })}
          </>
        )}

        {tab === 'manager' && (
          <>
            <View style={[s.intro, { borderColor: T.yellow }]}>
              <MaterialCommunityIcons name="robot" size={28} color={T.yellow} />
              <Text style={s.introTxt}>Cinema Manager negotiates optimal deals (not perfect — fair) and presents them for your approval. You stay in the driver's seat.</Text>
            </View>

            <TouchableOpacity style={s.refreshBtn} onPress={refreshProposals} testID="refresh-proposals-btn">
              <MaterialCommunityIcons name="refresh" size={18} color={T.cardDark} />
              <Text style={s.refreshTxt}>SCAN FOR NEW DEALS</Text>
            </TouchableOpacity>

            {proposals.length === 0 ? (
              <Text style={s.empty}>No proposals waiting. Manager auto-scans every 4 weeks, or tap above.</Text>
            ) : proposals.map(p => {
              const chain = CINEMA_CHAINS.find(c => c.id === p.chainId);
              return (
                <View key={p.id} style={s.proposalCard} testID={`proposal-${p.id}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
                    <MaterialCommunityIcons name="theater" size={22} color={T.yellow} />
                    <Text style={[s.chainName, { marginLeft: 6, flex: 1 }]}>{chain?.name}</Text>
                    <Text style={s.proposalRegion}>{p.region}</Text>
                  </View>
                  <Text style={s.chainSub}>{p.rationale}</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginTop: 8 }}>
                    <NeonStat label="OPENING%" value={`${(p.openShare * 100).toFixed(0)}%`} color={T.green} />
                    <NeonStat label="LATE%" value={`${(p.lateShare * 100).toFixed(0)}%`} color={T.yellow} />
                    <NeonStat label="YEARS" value={`${p.years}y`} color={T.cyan} />
                    <NeonStat label="THEATERS" value={p.guaranteedTheaters.toLocaleString()} color={T.magenta} />
                  </ScrollView>
                  <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                    <TouchableOpacity style={[s.actionBtn, { backgroundColor: T.green }]} onPress={() => { const r = approveCinemaProposal(p.id); if (r.error) uiAlert('Cannot Approve', r.error); else uiAlert('Approved ✓', `${chain?.name} signed.`); }} testID={`approve-${p.id}`}>
                      <MaterialCommunityIcons name="check-bold" size={16} color={T.cardDark} />
                      <Text style={s.actionBtnTxt}>APPROVE</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[s.actionBtn, { backgroundColor: T.red }]} onPress={() => rejectCinemaProposal(p.id)} testID={`reject-${p.id}`}>
                      <MaterialCommunityIcons name="close-thick" size={16} color={T.cardDark} />
                      <Text style={s.actionBtnTxt}>REJECT</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'bulk' && (
          <>
            <View style={[s.intro, { borderColor: T.green }]}>
              <MaterialCommunityIcons name="package-variant" size={28} color={T.green} />
              <Text style={s.introTxt}>Sign multiple cinema deals at once at neutral terms. Selected chains will use mid-range optimal terms — counter-offers auto-accepted.</Text>
            </View>

            <View style={s.bulkBar}>
              <Text style={s.bulkBarTxt}>{bulkSelected.size} chain{bulkSelected.size !== 1 ? 's' : ''} selected</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[5, 7, 10].map(y => (
                  <TouchableOpacity key={y} style={[s.yearChip, bulkYears === y && { backgroundColor: T.cyan }]} onPress={() => setBulkYears(y)} testID={`bulk-years-${y}`}>
                    <Text style={[s.yearTxt, bulkYears === y && { color: T.cardDark }]}>{y}y</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
            <TouchableOpacity style={[s.signBtn, bulkSelected.size === 0 && { opacity: 0.4 }]} onPress={submitBulk} disabled={bulkSelected.size === 0} testID="bulk-sign-btn">
              <MaterialCommunityIcons name="handshake" size={20} color={T.cardDark} />
              <Text style={s.signTxt}>SIGN {bulkSelected.size} CHAIN{bulkSelected.size !== 1 ? 'S' : ''} ({bulkYears}y EACH)</Text>
            </TouchableOpacity>

            {CINEMA_REGIONS.map(region => {
              const chains = CINEMA_CHAINS.filter(c => c.region === region && !playerDeals.find(d => d.chainId === c.id));
              if (!chains.length) return null;
              return (
                <View key={region} style={{ marginTop: 10 }}>
                  <View style={s.regionBar}>
                    <MaterialCommunityIcons name="map-marker-radius" size={16} color={T.cardDark} />
                    <Text style={s.regionLbl}>{region.toUpperCase()}</Text>
                  </View>
                  {chains.map(chain => {
                    const sel = bulkSelected.has(chain.id);
                    return (
                      <TouchableOpacity key={chain.id} style={[s.chainRow, sel && { borderColor: T.green, backgroundColor: '#1a3a25' }]} onPress={() => toggleBulk(chain.id)} testID={`bulk-chain-${chain.id}`}>
                        <MaterialCommunityIcons name={sel ? 'checkbox-marked' : 'checkbox-blank-outline'} size={22} color={sel ? T.green : T.textDim} />
                        <View style={{ flex: 1, paddingHorizontal: 8 }}>
                          <Text style={s.chainName}>{chain.name}</Text>
                          <Text style={s.chainSub}>{chain.theaters.toLocaleString()} theaters · Rep {chain.reputation}/100</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })}
          </>
        )}

        {tab === 'calendar' && (
          <>
            <View style={[s.intro, { borderColor: T.magenta }]}>
              <MaterialCommunityIcons name="calendar-month" size={28} color={T.magenta} />
              <Text style={s.introTxt}>Map your releases to specific cinema chains. The calendar enforces release windows — you cannot schedule a movie before its production completes.</Text>
            </View>

            {playerDeals.length === 0 ? (
              <Text style={s.empty}>Sign cinema deals first — then schedule your movies into them.</Text>
            ) : null}

            <SectionHeader title="My Movies" />
            {playerMovies.length === 0 ? (
              <Text style={s.empty}>No movies yet. Create one from the dashboard.</Text>
            ) : playerMovies.map(m => {
              const sched = calendar.find(c => c.movieId === m.id);
              const isReleased = m.status === 'released';
              const isComingSoon = m.status === 'production';
              const earliestWeek = m.targetReleaseWeek || (isReleased ? m.releaseWeek : null);
              const earliestYear = m.targetReleaseYear || (isReleased ? m.releaseYear : null);
              return (
                <View key={m.id} style={s.calMovieCard} testID={`cal-movie-${m.id}`}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={[s.movieIcon, { backgroundColor: m.iconBg }]}>
                      <MaterialCommunityIcons name={m.iconKey as any} size={18} color="#fff" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.chainName} numberOfLines={1}>{m.title}</Text>
                      <Text style={s.chainSub}>
                        {isReleased ? `Released W${m.releaseWeek} Y${m.releaseYear}` : isComingSoon ? `In production · ${m.weeksToRelease}w left` : 'On hold'}
                        {earliestWeek && earliestYear ? ` · target W${earliestWeek} Y${earliestYear}` : ''}
                      </Text>
                    </View>
                    <TouchableOpacity style={[s.smallBtn, { backgroundColor: sched ? T.yellow : T.cyan }]} onPress={() => openSchedule(m.id)} disabled={playerDeals.length === 0} testID={`schedule-${m.id}`}>
                      <Text style={[s.smallBtnTxt, { color: T.cardDark }]}>{sched ? 'EDIT' : 'SCHEDULE'}</Text>
                    </TouchableOpacity>
                  </View>
                  {sched ? (
                    <View style={s.calSchedRow}>
                      <Text style={s.calSchedTxt}>📅 W{sched.scheduledWeek} Y{sched.scheduledYear} · {sched.chainIds.length} chain{sched.chainIds.length > 1 ? 's' : ''}</Text>
                      <TouchableOpacity onPress={() => unscheduleMovieFromCinemas(m.id)} testID={`unschedule-${m.id}`}>
                        <MaterialCommunityIcons name="close-circle" size={18} color={T.red} />
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              );
            })}

            {/* Pre-licensing window guidance */}
            <View style={s.preLicBox}>
              <Text style={s.preLicTitle}>🔒 Release Window Guard</Text>
              <Text style={s.preLicTxt}>Movies can only be scheduled at or after their production release date.{"\n"}Filming/coming-soon titles cannot be scheduled before they finish production.</Text>
            </View>
          </>
        )}
      </ScrollView>

      {/* Negotiation Modal (existing flow) */}
      <Modal visible={!!chainId} transparent animationType="slide" onRequestClose={() => setChainId(null)}>
        {chainId ? (() => {
          const chain = CINEMA_CHAINS.find(c => c.id === chainId);
          if (!chain) return <View />;
          const range = cinemaDealRange(chain.reputation, state.player.rating);
          return (
            <View style={s.modalBg}>
              <View style={s.modalCard}>
                <Text style={s.modalTitle}>{chain.name}</Text>
                <Text style={s.modalSub}>{chain.region} · {chain.theaters.toLocaleString()} theaters · Rep {chain.reputation}</Text>

                <Text style={s.fieldLbl}>YEARS (5–10)</Text>
                <View style={s.yearsRow}>
                  {[5, 7, 10].map(y => (
                    <TouchableOpacity key={y} style={[s.yearChip, years === y && { backgroundColor: T.cyan }]} onPress={() => setYears(y)} testID={`years-${y}`}>
                      <Text style={[s.yearTxt, years === y && { color: T.cardDark }]}>{y}y</Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={s.fieldLbl}>OPENING WEEK STUDIO % (range {(range.minOpen * 100).toFixed(0)}–{(range.maxOpen * 100).toFixed(0)}%)</Text>
                <TextInput value={openShare} onChangeText={setOpenShare} keyboardType="decimal-pad" style={s.inp} placeholder="e.g. 0.68" placeholderTextColor={T.textMute} testID="open-share-input" />

                <Text style={s.fieldLbl}>LATE WEEK STUDIO % (range {(range.minLate * 100).toFixed(0)}–{(range.maxLate * 100).toFixed(0)}%)</Text>
                <TextInput value={lateShare} onChangeText={setLateShare} keyboardType="decimal-pad" style={s.inp} placeholder="e.g. 0.42" placeholderTextColor={T.textMute} testID="late-share-input" />

                <Text style={s.modalHint}>Higher % = more revenue but harder to sign. Stay near midpoint to be safe.</Text>

                {statusMsg ? (
                  <View style={[s.statusBox, statusMsg.kind === 'ok' ? { borderColor: T.green, backgroundColor: T.green + '22' } : statusMsg.kind === 'counter' ? { borderColor: T.yellow, backgroundColor: T.yellow + '22' } : { borderColor: '#E84545', backgroundColor: '#E8454522' }]} testID="cinema-status">
                    <Text style={[s.statusTxt, statusMsg.kind === 'ok' ? { color: T.green } : statusMsg.kind === 'counter' ? { color: T.yellow } : { color: '#E84545' }]}>{statusMsg.text}</Text>
                  </View>
                ) : null}

                {chainCounter ? (
                  <View style={s.counterBox}>
                    <Text style={s.counterTitle}>CHAIN COUNTER OFFER</Text>
                    <Text style={s.counterTxt}>Opening: {(chainCounter.openShare * 100).toFixed(0)}%  ·  Late: {(chainCounter.lateShare * 100).toFixed(0)}%  ·  {chainCounter.years}y</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                      <TouchableOpacity style={[s.counterBtn, { backgroundColor: T.green }]} onPress={acceptCounter} testID="accept-counter-btn"><Text style={[s.counterBtnTxt, { color: T.cardDark }]}>Accept</Text></TouchableOpacity>
                      <TouchableOpacity style={[s.counterBtn, { backgroundColor: T.cyan }]}
                        onPress={() => { setOpenShare(chainCounter.openShare.toFixed(2)); setLateShare(chainCounter.lateShare.toFixed(2)); setChainCounter(null); }}
                        testID="counter-again-btn"><Text style={[s.counterBtnTxt, { color: T.cardDark }]}>Counter</Text></TouchableOpacity>
                      <TouchableOpacity style={[s.counterBtn, { backgroundColor: T.card }]} onPress={() => setChainId(null)} testID="walk-away-btn"><Text style={[s.counterBtnTxt, { color: T.text }]}>Walk Away</Text></TouchableOpacity>
                    </View>
                  </View>
                ) : null}

                <TouchableOpacity style={s.signBtn} onPress={submitDeal} testID="sign-deal-btn">
                  <MaterialCommunityIcons name="handshake" size={20} color={T.cardDark} />
                  <Text style={s.signTxt}>{round === 1 ? 'NEGOTIATE & SIGN' : `RE-SUBMIT (Round ${round})`}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.cancelBtn} onPress={() => setChainId(null)}><Text style={s.cancelTxt}>Cancel</Text></TouchableOpacity>
              </View>
            </View>
          );
        })() : <View />}
      </Modal>

      {/* Schedule Modal */}
      <Modal visible={!!scheduleMovieId} transparent animationType="slide" onRequestClose={() => setScheduleMovieId(null)}>
        {scheduleMovieId ? (() => {
          const m = state.movies.find(mm => mm.id === scheduleMovieId);
          if (!m) return <View />;
          return (
            <View style={s.modalBg}>
              <View style={s.modalCard}>
                <Text style={s.modalTitle}>Schedule: {m.title}</Text>
                <Text style={s.modalSub}>{m.status === 'production' ? `${m.weeksToRelease}w until production complete` : 'Released'}</Text>

                <Text style={s.fieldLbl}>RELEASE WEEK / YEAR</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput value={String(scheduleWeek)} onChangeText={(t) => setScheduleWeek(Math.max(1, Math.min(WEEKS_PER_YEAR, parseInt(t) || 1)))} keyboardType="numeric" style={[s.inp, { flex: 1 }]} placeholder="Week 1-48" testID="sched-week-input" />
                  <TextInput value={String(scheduleYear)} onChangeText={(t) => setScheduleYear(parseInt(t) || state.year)} keyboardType="numeric" style={[s.inp, { flex: 1 }]} placeholder="Year" testID="sched-year-input" />
                </View>

                <Text style={s.fieldLbl}>CINEMA CHAINS (active deals only)</Text>
                <ScrollView style={{ maxHeight: 220 }}>
                  {playerDeals.map(d => {
                    const chain = CINEMA_CHAINS.find(c => c.id === d.chainId);
                    if (!chain) return null;
                    const sel = scheduleChains.has(chain.id);
                    return (
                      <TouchableOpacity key={chain.id} style={[s.chainRow, sel && { borderColor: T.green, backgroundColor: '#1a3a25' }]} onPress={() => {
                        setScheduleChains(prev => { const next = new Set(prev); if (next.has(chain.id)) next.delete(chain.id); else next.add(chain.id); return next; });
                      }} testID={`sched-chain-${chain.id}`}>
                        <MaterialCommunityIcons name={sel ? 'checkbox-marked' : 'checkbox-blank-outline'} size={20} color={sel ? T.green : T.textDim} />
                        <View style={{ flex: 1, paddingHorizontal: 8 }}>
                          <Text style={s.chainName}>{chain.name}</Text>
                          <Text style={s.chainSub}>{chain.region} · {d.guaranteedTheaters.toLocaleString()} theaters</Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <TouchableOpacity style={s.signBtn} onPress={submitSchedule} testID="confirm-schedule-btn">
                  <MaterialCommunityIcons name="calendar-check" size={20} color={T.cardDark} />
                  <Text style={s.signTxt}>LOCK SCHEDULE</Text>
                </TouchableOpacity>
                <TouchableOpacity style={s.cancelBtn} onPress={() => setScheduleMovieId(null)}><Text style={s.cancelTxt}>Cancel</Text></TouchableOpacity>
              </View>
            </View>
          );
        })() : <View />}
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: T.bg },
  tabbar: { flexDirection: 'row', backgroundColor: T.cardDark, borderBottomWidth: 2, borderColor: T.border },
  tabBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingVertical: 10, position: 'relative' },
  tabBtnActive: { backgroundColor: T.cyan },
  tabTxt: { color: T.textDim, fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },
  tabBadge: { position: 'absolute', top: 4, right: 8, backgroundColor: T.red, borderRadius: 8, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  tabBadgeTxt: { color: '#fff', fontSize: 9, fontWeight: '900' },

  intro: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 12, borderRadius: 10, gap: 10, borderWidth: 2, borderColor: T.cyan },
  introTxt: { color: T.text, fontSize: 12, flex: 1 },
  empty: { color: T.textDim, fontStyle: 'italic', textAlign: 'center', padding: 20 },

  dealCard: { backgroundColor: T.cardDark, padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.green },
  chainRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.cardDark, padding: 10, borderRadius: 8, marginBottom: 6, borderWidth: 2, borderColor: T.border },
  chainName: { color: T.text, fontWeight: '800', fontSize: 14 },
  chainSub: { color: T.textDim, fontSize: 11, marginTop: 2 },
  regionBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: T.yellow, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, marginBottom: 6, borderWidth: 2, borderColor: T.border, gap: 6 },
  regionLbl: { color: T.cardDark, fontWeight: '900', fontSize: 13, letterSpacing: 1.5, flex: 1 },
  regionMeta: { color: T.cardDark, fontWeight: '800', fontSize: 11, opacity: 0.85 },

  refreshBtn: { flexDirection: 'row', backgroundColor: T.yellow, paddingVertical: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', gap: 8, marginVertical: 12, borderWidth: 2, borderColor: T.border },
  refreshTxt: { color: T.cardDark, fontWeight: '900', letterSpacing: 1 },
  proposalCard: { backgroundColor: T.cardDark, padding: 12, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.yellow },
  proposalRegion: { color: T.cyan, fontWeight: '700', fontSize: 11 },
  actionBtn: { flex: 1, flexDirection: 'row', paddingVertical: 10, borderRadius: 8, alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 2, borderColor: T.border },
  actionBtnTxt: { color: T.cardDark, fontWeight: '900', fontSize: 12, letterSpacing: 0.5 },

  bulkBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: T.cardDark, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, marginVertical: 10, borderWidth: 2, borderColor: T.green },
  bulkBarTxt: { color: T.green, fontWeight: '900', fontSize: 13 },

  calMovieCard: { backgroundColor: T.cardDark, padding: 10, borderRadius: 10, marginBottom: 8, borderWidth: 2, borderColor: T.border },
  movieIcon: { width: 36, height: 36, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  smallBtn: { paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6, borderWidth: 1, borderColor: T.border },
  smallBtnTxt: { fontWeight: '900', fontSize: 11 },
  calSchedRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderColor: T.border },
  calSchedTxt: { color: T.magenta, fontWeight: '700', fontSize: 12 },
  preLicBox: { backgroundColor: T.cardDark, padding: 12, borderRadius: 10, marginTop: 14, borderWidth: 2, borderColor: T.orange },
  preLicTitle: { color: T.orange, fontWeight: '900', fontSize: 13, marginBottom: 4 },
  preLicTxt: { color: T.textDim, fontSize: 11, lineHeight: 16 },

  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modalCard: { backgroundColor: '#4d5058', padding: 18, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderWidth: 3, borderColor: T.border },
  modalTitle: { color: T.text, fontSize: 22, fontWeight: '900' },
  modalSub: { color: T.cyan, fontSize: 13, fontWeight: '700', marginTop: 4 },
  fieldLbl: { color: T.yellow, marginTop: 12, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  yearsRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  yearChip: { backgroundColor: T.cardDark, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, borderWidth: 2, borderColor: T.border },
  yearTxt: { color: T.text, fontWeight: '900' },
  inp: { backgroundColor: T.cardDark, color: T.text, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, borderWidth: 2, borderColor: T.border, marginTop: 6, fontSize: 16, fontWeight: '800' },
  modalHint: { color: T.textDim, fontSize: 11, marginTop: 6, fontStyle: 'italic' },
  statusBox: { padding: 10, borderRadius: 8, marginTop: 10, borderWidth: 2 },
  statusTxt: { fontWeight: '900', fontSize: 13, textAlign: 'center' },
  counterBox: { backgroundColor: T.cardDark, padding: 12, borderRadius: 10, marginTop: 10, borderWidth: 2, borderColor: T.yellow },
  counterTitle: { color: T.yellow, fontWeight: '900', fontSize: 12, letterSpacing: 1 },
  counterTxt: { color: T.text, fontWeight: '700', fontSize: 13, marginTop: 4 },
  counterBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center', borderWidth: 2, borderColor: T.border },
  counterBtnTxt: { fontWeight: '900', fontSize: 12 },
  signBtn: { flexDirection: 'row', backgroundColor: T.green, paddingVertical: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginTop: 16, gap: 6, borderWidth: 2, borderColor: T.border },
  signTxt: { color: T.cardDark, fontWeight: '900' },
  cancelBtn: { paddingVertical: 12, alignItems: 'center' },
  cancelTxt: { color: T.textDim, fontWeight: '700' },
});
