import { StyleSheet } from 'react-native';
export const s = StyleSheet.create({
    page: { flex: 1, alignItems: 'center', backgroundColor: '#080716' }, phone: { flex: 1, width: '100%', maxWidth: 390, overflow:
      'hidden', backgroundColor: '#0B0A1F' }, safe: { flex: 1 }, flex: { flex: 1 }, center: { flex: 1, alignItems: 'center',
      justifyContent: 'center' },
    home: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 22, alignItems: 'center' }, topRow: { width: '100%', flexDirection:
      'row', alignItems: 'center', justifyContent: 'space-between' }, sparkPill: { borderRadius: 18, backgroundColor:
      'rgba(255,209,102,0.12)', paddingHorizontal: 14, paddingVertical: 8 }, gold: { color: '#FFD166', fontSize: 15, fontWeight: '600',
      lineHeight: 23 }, iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, date: { color:
      '#A9A3C9', fontSize: 15, marginTop: 3 }, streak: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 13 },
      streakNumber: { color: '#F4F1FF', fontSize: 56, fontWeight: '800', letterSpacing: -2 }, streakLabel: { color: '#A9A3C9',
      fontSize: 14, marginTop: -4 }, pills: { flexDirection: 'row', gap: 8, justifyContent: 'center', flexWrap: 'wrap', marginTop: 12
      }, pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20,
      backgroundColor: 'rgba(255,255,255,0.07)' }, pillText: { color: '#D5D0E8', fontSize: 13 }, todayStatus: { color: '#FFB75D',
      fontSize: 13, marginTop: 12 },
    box: { width: '100%', padding: 16, borderRadius: 20, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', backgroundColor:
      'rgba(255,255,255,0.06)', marginBottom: 14, gap: 6 }, boxTitle: { color: '#F4F1FF', fontSize: 18, lineHeight: 25, fontWeight:
      '700' }, body: { color: '#F4F1FF', fontSize: 15, lineHeight: 22, flexShrink: 1 }, muted: { color: '#A9A3C9', fontSize: 14,
      lineHeight: 21 }, caption: { color: '#8E88AE', fontSize: 12, lineHeight: 18 }, eyebrow: { color: '#C6A7FF', fontWeight: '700',
      letterSpacing: 1.4, fontSize: 11 },
    buttonOuter: { width: '100%', marginTop: 10 }, button: { minHeight: 60, borderRadius: 18, justifyContent: 'center', alignItems:
      'center', flexDirection: 'row', gap: 10 }, buttonText: { color: '#2A1600', fontSize: 16, fontWeight: '800' }, buttonSecondary: {
      minHeight: 54, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent:
      'center', backgroundColor: 'rgba(255,255,255,0.05)' }, buttonSecondaryText: { color: '#F4F1FF', fontSize: 16, fontWeight: '600'
      }, smallButton: { minHeight: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6 }, link: { color:
      '#C6A7FF', fontSize: 14, fontWeight: '600' },
    tabs: { backgroundColor: 'rgba(11,10,31,0.92)', flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)',
      paddingTop: 6 }, tab: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 3 }, tabLabel: { color:
      '#817BA5', fontSize: 11 }, tabActive: { color: '#FFC94D' }, heading: { flexDirection: 'row', alignItems: 'center',
      justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 5 }, headingText: { color: '#F4F1FF', fontWeight: '700',
      fontSize: 17 },
    recordBody: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 24, paddingTop: 30, paddingBottom: 16 }, question: { color:
      '#CFC8E7', fontSize: 18, textAlign: 'center', minHeight: 55, lineHeight: 26 }, micAura: { marginTop: 35, marginBottom: 40, width:
      176, height: 176, borderRadius: 90, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,174,79,0.05)',
      borderWidth: 1, borderColor: 'rgba(255,174,79,0.09)' }, micRing: { width: 150, height: 150, borderRadius: 80, alignItems:
      'center', justifyContent: 'center', backgroundColor: 'rgba(255,174,79,0.09)' }, mic: { width: 120, height: 120, borderRadius: 60,
      alignItems: 'center', justifyContent: 'center' }, live: { color: '#F4F1FF', fontSize: 18, lineHeight: 28, textAlign: 'center' },
      textArea: { color: '#F4F1FF', fontSize: 18, lineHeight: 28, width: '100%', minHeight: 240, textAlignVertical: 'top',
        padding: 16, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)' },
      footer: {
      paddingHorizontal: 24, paddingBottom: 12, backgroundColor: 'rgba(11,10,31,0.9)' }, writing: { flex: 1, alignItems: 'center',
      justifyContent: 'center', padding: 24, gap: 15 }, title: { color: '#F4F1FF', fontSize: 22, fontWeight: '700', textAlign: 'center'
      }, dots: { color: '#CF9EFF', fontSize: 24, letterSpacing: 7 },
    reportBody: { paddingHorizontal: 24, paddingBottom: 28 }, notice: { padding: 14, borderRadius: 14, backgroundColor:
      'rgba(139,92,246,0.15)', marginTop: 8 }, section: { color: '#F4F1FF', fontSize: 17, fontWeight: '700', marginTop: 25,
      marginBottom: 10 }, headlineInput: { color: '#F4F1FF', fontSize: 20, lineHeight: 28, fontWeight: '600', padding: 0 }, inputRow: {
      flexDirection: 'row', alignItems: 'flex-start', minHeight: 26 }, bullet: { color: '#A99ACF', fontSize: 20, lineHeight: 22,
      marginRight: 10 }, lineInput: { color: '#F4F1FF', fontSize: 15, lineHeight: 22, flex: 1, padding: 0 }, remove: { width: 32,
      height: 26, alignItems: 'center', justifyContent: 'center' }, winWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, win: {
      paddingVertical: 10, paddingHorizontal: 13, borderRadius: 16, backgroundColor: 'rgba(255,209,102,0.15)' }, winSuggestion: {
      paddingVertical: 10, paddingHorizontal: 13, borderRadius: 16, borderWidth: 1, borderColor: 'rgba(255,209,102,0.35)' }, winText: {
      color: '#FFD166', fontSize: 14 }, scores: { flexDirection: 'row', flexWrap: 'nowrap',
      justifyContent: 'space-between' }, score: { width: 30, height: 30,
      borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginVertical: 8 }, scoreSelected: { borderWidth: 2,
      borderColor: 'white', transform: [{ scale: 1.15 }] }, scoreText: { color: '#FFF', fontSize: 12, fontWeight: '700' }, entry: {
      borderLeftWidth: 2, borderLeftColor: '#8B5CF6', paddingLeft: 12, marginBottom: 12, gap: 4 },
    cardBody: { paddingHorizontal: 24, paddingVertical: 25, alignItems: 'center', gap: 10 }, cardStreak: { flexDirection: 'row',
      alignItems: 'center', gap: 5 }, rewardBox: { width: '100%', padding: 16, borderRadius: 20, backgroundColor:
      'rgba(255,255,255,0.06)', marginTop: 8 }, rewardRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3
      }, rewardTotal: { color: '#FFD166', fontSize: 26, fontWeight: '800', textAlign: 'center', marginTop: 12 }, celebration: { color:
      '#FFD166', fontSize: 20, lineHeight: 28, textAlign: 'center', fontWeight: '800', marginTop: 8 }, cardHeadline: { color:
      '#F4F1FF', fontSize: 18, lineHeight: 26, fontWeight: '600', textAlign: 'center', marginTop: 8 },
    onboarding: { padding: 24, alignItems: 'center', gap: 14 }, onboardTitle: { color: '#F4F1FF', fontSize: 28, fontWeight: '800' },
      onboardText: { color: '#A9A3C9', textAlign: 'center', fontSize: 16, lineHeight: 23 }, setupRow: { flexDirection: 'row',
      justifyContent: 'space-between', alignItems: 'center', gap: 8, minHeight: 48 }, overlay: { ...StyleSheet.absoluteFill,
      backgroundColor: 'rgba(0,0,0,0.72)', justifyContent: 'center', padding: 25 }, dialog: { borderRadius: 22, padding: 20,
      backgroundColor: '#211B3D', gap: 12 }, toast: { position: 'absolute', top: 10, alignSelf: 'center', padding: 14, borderRadius:
      16, backgroundColor: '#33265C' },
});
